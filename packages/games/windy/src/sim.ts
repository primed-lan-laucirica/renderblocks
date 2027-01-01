import RAPIER from '@dimforge/rapier2d-compat'
import { body, mass, type Character } from './characters'
import { chunk, CHUNK, START, startRoof, type Piece, type Zone } from './course'
import { areaOf, type Point } from './projection'
import { GUST, gustNow, push, windAt } from './wind'

let ready: Promise<void> | null = null
/** Load the physics engine (once). */
export const initPhysics = () => (ready ??= RAPIER.init())

export const STEP = 1 / 60
export const GRAVITY = 20
const FRICTION = 0.6

export interface Pose {
  x: number
  y: number
  a: number
}

export interface Rider {
  index: number
  active: boolean
  c: Character
  geo: ReturnType<typeof body>
  rb: RAPIER.RigidBody
  outline: Point[]
  /** Where he started (x), and the farthest he has been. */
  start: number
  best: number
  prev: Pose
  cur: Pose
  lastThud: number
  /** Its colliders. */
  cols: RAPIER.Collider[]
  /** Carried up a wall by its updraft (so the air over the roof edge holds him till he's across). */
  lifted: boolean
}

/** Wind and number labels see the same silhouette as the physics engine. */
export function riderBounds(r: Rider, p: Pose) {
  const cos = Math.cos(p.a), sin = Math.sin(p.a)
  let lo = Infinity, hi = -Infinity, left = Infinity, right = -Infinity
  for (const v of r.outline) {
    const x = p.x + v.x * cos - v.y * sin
    const y = p.y + v.x * sin + v.y * cos
    lo = Math.min(lo, y)
    hi = Math.max(hi, y)
    left = Math.min(left, x)
    right = Math.max(right, x)
  }
  return { lo, hi, left, right }
}

/** Overlap tests check against everything. */
const ALL = 0xffffffff
/** Pulled toward the finger but not following it for this long (s): wedged, so it pops free. */
const WEDGED_S = 0.65

interface Built {
  pieces: Piece[]
  zones: Zone[]
  fixed: RAPIER.RigidBody
  seesaws: { piece: Extract<Piece, { kind: 'seesaw' }>; plank: RAPIER.RigidBody }[]
}

interface Grab {
  rider: Rider
  local: { x: number; y: number }
  target: { x: number; y: number }
  /** How long it has been pulled toward the finger without following (s). */
  stuck: number
}

/**
 * The town and everyone in it: a Rapier world. Chunks of town are built
 * ahead of the characters and removed far behind them; the wind pushes on
 * each character by how much it shows to the wind; a finger can grab any
 * character and fling it.
 */
/** How far out from a building's windward wall its updraft reaches (blocks). */
const UPDRAFT_REACH = 6

export class Town {
  readonly world: RAPIER.World
  readonly riders: Rider[] = []
  /** The whole cast keeps its place in the same town. Only the neighbourhood
   * around the camera needs to catch wind and resolve collisions every tick. */
  active: Rider[] = []
  private center = 0
  readonly long: boolean
  readonly built = new Map<number, Built>()
  private readonly byCollider = new Map<number, Rider>()
  private readonly events = new RAPIER.EventQueue(true)
  private grab: Grab | null = null
  time = 0
  gustAt = -1e9
  /** The wind can be turned off, so they move only when flung. */
  windOn = true
  /** Gravity (blocks/s²), from the slider. */
  gravity = GRAVITY
  /**
   * How much wider the start rooftop is than usual, to fit everyone in the
   * lineup (no limit on how many); the rest of the town moves along by this.
   */
  readonly offset: number

  constructor(cast: Character[]) {
    this.long = cast.length > 200
    this.world = new RAPIER.World({ x: 0, y: -GRAVITY })
    this.world.timestep = STEP
    // The lineup decides how long the start rooftop is.
    const geos = cast.map((c) => body(c))
    const widths = geos.map((g) => (g.x1 - g.x0) * g.scale)
    const needed = widths.reduce((a, w) => a + w + Math.max(0.8, 0.2 * w), 0) + 4
    this.offset = Math.max(0, needed - START.w)
    // Behind the start and under the whole rooftop: a street, and a wall, so nobody is lost off the left.
    const behind = this.world.createRigidBody(RAPIER.RigidBodyDesc.fixed())
    this.world.createCollider(RAPIER.ColliderDesc.cuboid((200 + this.offset) / 2, 0.5).setTranslation((this.offset - 200) / 2, -0.5).setFriction(FRICTION), behind)
    this.world.createCollider(RAPIER.ColliderDesc.cuboid(0.5, 60).setTranslation(-40, 60), behind)
    this.ensure(0)

    // The lineup: side by side on the start rooftop, in the order chosen.
    const roof = startRoof()
    let x = roof.x0
    cast.forEach((c, ci) => {
      const geo = geos[ci]
      const s = geo.scale
      const w = (geo.x1 - geo.x0) * s
      const ox = x - geo.x0 * s
      const oy = roof.y - geo.y0 * s + 0.01
      const active = !this.long || ox <= 160
      const rb = this.world.createRigidBody(RAPIER.RigidBodyDesc.dynamic().setEnabled(active).setTranslation(ox, oy).setCcdEnabled(true).setLinearDamping(0.05).setAngularDamping(0.15))
      // Cubes and tall staircases supply their outline directly. Density
      // always follows the number of blocks, even for a scaled-down body.
      const area = geo.hull ? areaOf(geo.hull, s) : geo.rects.reduce((a, r) => a + r.w * s * (r.h * s), 0)
      const boxes = geo.rects.length > 24 ? [{ x: geo.x0, y: geo.y0, w: geo.x1 - geo.x0, h: geo.y1 - geo.y0 }] : geo.rects
      const outline = (geo.hull ?? boxes.flatMap(({ x, y, w, h }) => [{ x, y }, { x: x + w, y }, { x, y: y + h }, { x: x + w, y: y + h }]))
        .map(({ x, y }) => ({ x: x * s, y: y * s }))
      const density = mass(c.n) / Math.max(0.01, area)
      const descs = geo.hull
        ? [RAPIER.ColliderDesc.convexHull(new Float32Array(outline.flatMap(({ x, y }) => [x, y])))!]
        : geo.rects.length > 24
          ? [RAPIER.ColliderDesc.convexHull(new Float32Array(geo.rects.flatMap((r) => [r.x, r.y, r.x + r.w, r.y, r.x + r.w, r.y + r.h, r.x, r.y + r.h]).map((v) => v * s)))!]
          : geo.rects.map((r) => RAPIER.ColliderDesc.cuboid((r.w * s) / 2, (r.h * s) / 2).setTranslation((r.x + r.w / 2) * s, (r.y + r.h / 2) * s))
      const pose = { x: ox, y: oy, a: 0 }
      const rider: Rider = { index: ci, active, c, geo, outline, rb, start: ox, best: 0, prev: pose, cur: pose, lastThud: -1, cols: [], lifted: false }
      for (const d of descs) {
        const col = this.world.createCollider(d.setDensity(density).setFriction(FRICTION).setRestitution(0.15).setActiveEvents(RAPIER.ActiveEvents.COLLISION_EVENTS), rb)
        this.byCollider.set(col.handle, rider)
        rider.cols.push(col)
      }
      this.riders.push(rider)
      if (active) this.active.push(rider)
      x += w + Math.max(0.8, 0.2 * w)
    })
  }

  /** Pause distant bodies in place, keeping each pose, velocity and score.
   * The buffer is wider than the viewport and is refreshed before its edge
   * is reachable. A far seek wakes the new neighbourhood before drawing. */
  lookAt(x: number) {
    if (!this.long || Math.abs(x - this.center) < 35) return
    this.center = x
    this.active = this.riders.filter(r => {
      const active = this.grab?.rider === r || Math.abs(r.cur.x - x) <= 160
      if (active !== r.active) {
        r.active = active
        r.rb.setEnabled(active)
        if (active) r.rb.wakeUp()
        r.prev = r.cur
      }
      return active
    })
    this.ensure(x)
  }

  /** Release the WASM allocations when returning to the lineup. */
  dispose() {
    this.events.free()
    this.world.free()
  }

  /** The starting building grows to the right without moving its left edge.
   * All of it, including the area before offset, belongs to chunk zero. */
  chunkAt(x: number): number {
    return Math.max(0, Math.floor((x - this.offset) / CHUNK))
  }

  /** Every windy stretch built so far. */
  zones(): Zone[] {
    return [...this.built.values()].flatMap((b) => b.zones)
  }

  /** Build the town out to well ahead of x, and drop what's far behind everyone. */
  ensure(x: number): void {
    const behind = Math.min(x, ...this.active.map((r) => r.cur.x)) - 160
    const ahead = Math.max(x, ...this.active.map((r) => r.cur.x)) + 140
    for (let i = this.chunkAt(behind); i <= this.chunkAt(ahead); i++) if (!this.built.has(i)) this.build(i)
    for (const [i, b] of this.built) {
      if ((i + 1) * CHUNK + this.offset >= behind) continue
      for (const s of b.seesaws) this.world.removeRigidBody(s.plank)
      this.world.removeRigidBody(b.fixed)
      this.built.delete(i)
    }
  }

  private build(i: number): void {
    // The town moves along by the offset; the start rooftop (and its windy stretch) grows instead.
    const raw = chunk(i)
    const o = this.offset
    const pieces: Piece[] = raw.pieces.map((p) => (i === 0 && p.kind === 'building' && p.x === START.x ? { ...p, w: p.w + o } : { ...p, x: p.x + o }))
    const zones: Zone[] = raw.zones.map((z) => (i === 0 && z.x0 === START.x - 4 ? { ...z, x1: z.x1 + o } : { ...z, x0: z.x0 + o, x1: z.x1 + o }))
    const fixed = this.world.createRigidBody(RAPIER.RigidBodyDesc.fixed())
    const add = (d: RAPIER.ColliderDesc) => this.world.createCollider(d.setFriction(FRICTION), fixed)
    // The street.
    add(RAPIER.ColliderDesc.cuboid(CHUNK / 2 + 0.5, 0.5).setTranslation(i * CHUNK + CHUNK / 2 + o, -0.5))
    const seesaws: Built['seesaws'] = []
    for (const p of pieces) {
      if (p.kind === 'building') add(RAPIER.ColliderDesc.cuboid(p.w / 2, p.h / 2).setTranslation(p.x + p.w / 2, p.h / 2))
      else if (p.kind === 'ramp') add(RAPIER.ColliderDesc.convexHull(new Float32Array([p.x, 0, p.x + p.w, 0, p.x + p.w, p.h]))!)
      else if (p.kind === 'pad')
        add(RAPIER.ColliderDesc.cuboid(p.w / 2, 0.15).setTranslation(p.x + p.w / 2, p.y + 0.15).setRestitution(0.9).setRestitutionCombineRule(RAPIER.CoefficientCombineRule.Max))
      else if (p.kind === 'seesaw') {
        add(RAPIER.ColliderDesc.convexHull(new Float32Array([p.x - 0.9, 0, p.x + 0.9, 0, p.x, p.y]))!)
        const plank = this.world.createRigidBody(RAPIER.RigidBodyDesc.dynamic().setTranslation(p.x, p.y + 0.2).setAngularDamping(0.3))
        this.world.createCollider(RAPIER.ColliderDesc.cuboid(p.len / 2, 0.2).setDensity(2).setFriction(FRICTION), plank)
        this.world.createImpulseJoint(RAPIER.JointData.revolute({ x: 0, y: 0 }, { x: p.x, y: p.y + 0.2 }), plank, fixed, true)
        seesaws.push({ piece: p, plank })
      }
    }
    this.built.set(i, { pieces, zones, fixed, seesaws })
  }

  /** Buildings in the chunks around x. */
  private buildingsNear(x: number): Extract<Piece, { kind: 'building' }>[] {
    const i = this.chunkAt(x)
    const out: Extract<Piece, { kind: 'building' }>[] = []
    for (const k of [i - 1, i, i + 1]) for (const p of this.built.get(k)?.pieces ?? []) if (p.kind === 'building') out.push(p)
    return out
  }

  /** The gravity slider: changes how heavy everything falls, right away. */
  setGravity(g: number): void {
    this.gravity = g
    this.world.gravity = { x: 0, y: -g }
    for (const r of this.active) r.rb.wakeUp()
  }

  setWind(on: boolean): void {
    this.windOn = on
    for (const r of this.active) r.rb.wakeUp()
  }

  /** A big gust from the 🌬️ button. */
  gust(): void {
    this.gustAt = this.time
    for (const r of this.active) {
      r.rb.wakeUp()
      // A giant's visible height is capped, but its weight keeps growing.
      // Give the leading edge of a gust enough impulse to break static
      // friction. Repeated taps cannot stack speed and heavier giants lag.
      if (!this.windOn || this.grab?.rider === r || r.c.n <= 1000n) continue
      const m = r.rb.mass()
      const speed = GUST * 0.55 * (1000 / m) ** 0.16
      const vx = r.rb.linvel().x
      if (vx < speed) r.rb.applyImpulse({ x: m * Math.min(speed, speed - vx), y: 0 }, true)
    }
  }

  /** The wind where x is, right now (none when it's turned off). */
  windAt(x: number): number {
    return this.windOn ? windAt(x, this.time, this.zones(), gustNow(this.time - this.gustAt)) : 0
  }

  /** Which character is at a world point (the one drawn on top: the last). */
  riderAt(x: number, y: number): Rider | null {
    let hit: Rider | null = null
    this.world.intersectionsWithPoint({ x, y }, (col) => {
      const r = this.byCollider.get(col.handle)
      if (r) hit = r
      return true
    })
    if (hit) return hit
    // Generous for small ones: within a block of one counts.
    let best: Rider | null = null
    let bestD = 1.2
    for (const r of this.active) {
      const c = r.rb.worldCom()
      const d = Math.hypot(c.x - x, c.y - y) - Math.max(r.geo.x1 - r.geo.x0, r.geo.y1 - r.geo.y0) * r.geo.scale * 0.5
      if (d < bestD) {
        bestD = d
        best = r
      }
    }
    return best
  }

  startGrab(r: Rider, x: number, y: number): void {
    const t = r.rb.translation()
    const a = r.rb.rotation()
    const dx = x - t.x
    const dy = y - t.y
    this.grab = { rider: r, local: { x: dx * Math.cos(-a) - dy * Math.sin(-a), y: dx * Math.sin(-a) + dy * Math.cos(-a) }, target: { x, y }, stuck: 0 }
    r.rb.wakeUp()
  }

  /** Would this character overlap anything (a building, a ramp, someone) if moved by (dx, dy)? */
  private overlapping(r: Rider, dx: number, dy: number): boolean {
    let hit = false
    for (const col of r.cols) {
      const t = col.translation()
      this.world.intersectionsWithShape({ x: t.x + dx, y: t.y + dy }, col.rotation(), col.shape, () => {
        hit = true
        return false
      }, undefined, ALL, undefined, r.rb)
      if (hit) return true
    }
    return false
  }

  /**
   * Wedged (pulled toward the finger, not moving): pop straight up, just high
   * enough that the way toward the finger is clear — over the building or ramp
   * that has it stuck.
   */
  private unwedge(r: Rider, toward: number): void {
    const dir = Math.sign(toward) || 1
    for (let dy = 0.5; dy <= 40; dy += 0.5) {
      if (this.overlapping(r, 0, dy) || this.overlapping(r, dir, dy)) continue
      const t = r.rb.translation()
      r.rb.setTranslation({ x: t.x, y: t.y + dy }, true)
      r.rb.setLinvel({ x: 0, y: 0 }, true)
      r.rb.setAngvel(0, true)
      this.popped++
      return
    }
  }

  /** How many times a wedged character has popped free (for the screen's sound, and tests). */
  popped = 0

  moveGrab(x: number, y: number): void {
    if (this.grab) this.grab.target = { x, y }
  }

  /** Let go: flung with its speed (capped, so nobody leaves the screen in one throw). */
  endGrab(): Rider | null {
    const g = this.grab
    this.grab = null
    if (!g) return null
    const rb = g.rider.rb
    rb.resetForces(true)
    rb.resetTorques(true)
    const v = rb.linvel()
    const sp = Math.hypot(v.x, v.y)
    const max = 38
    if (sp > max) rb.setLinvel({ x: (v.x * max) / sp, y: (v.y * max) / sp }, true)
    rb.setAngvel(Math.max(-12, Math.min(12, rb.angvel())), true)
    return g.rider
  }

  grabbed(): Rider | null {
    return this.grab?.rider ?? null
  }

  /** One step: wind, the finger's pull, physics. Returns how hard anyone landed (for thuds). */
  step(): number[] {
    for (const r of this.active) r.prev = r.cur
    const zones = this.zones()
    const boost = gustNow(this.time - this.gustAt)
    for (const r of this.active) {
      if (this.grab?.rider === r) continue
      // Clear last step's push AND twist: a push off-centre also twists, and an
      // uncleared twist piles up step after step (wild spinning that never stops).
      r.rb.resetForces(true)
      r.rb.resetTorques(true)
      if (!this.windOn) continue
      // What it shows the wind: the height of its tilted outline, pushed at the middle of it.
      const { lo, hi, left, right } = riderBounds(r, { ...r.rb.translation(), a: r.rb.rotation() })
      const com = r.rb.worldCom()
      const wind = windAt(com.x, this.time, zones, boost)
      // Before a building's windward wall the wind turns upward: an updraft that carries anyone
      // there up — strongest at the wall, reaching a few blocks out (to those queued behind), and
      // always enough to lift him whatever he weighs, so a building never traps anyone. Just over
      // the roof edge it curls over: holding him up while the wind carries him across onto the roof.
      let up = 0
      let over = 0
      for (const b of this.buildingsNear(com.x)) {
        const gap = b.x - right
        if (left > b.x || gap > UPDRAFT_REACH || lo > b.h + 3) continue
        const k = Math.min(1, (UPDRAFT_REACH - gap) / (UPDRAFT_REACH - 2))
        if (lo < b.h + 0.5) up = Math.max(up, k)
        else over = Math.max(over, k)
      }
      const f = push(wind, r.rb.linvel().x, hi - lo)
      // Right at the wall the wind goes up instead of pressing him into it (pressed in, he'd stick).
      if (f > 0) r.rb.addForceAtPoint({ x: f * (1 - 0.8 * up), y: 0 }, { x: com.x, y: (lo + hi) / 2 }, true)
      const m = r.rb.mass()
      if (up > 0) r.rb.addForce({ x: 0, y: up * (push(wind, 0, hi - lo) + 1.3 * m * this.gravity) }, true)
      if (up === 0 && over === 0) r.lifted = false
      else if (up > 0) r.lifted = true
      else if (r.lifted) {
        // Carried along with the air, heavy or light: up held steady, and across at the wind's speed (a lull still drifts him over).
        const v = r.rb.linvel()
        r.rb.addForce({ x: over * m * 2 * (Math.max(4, wind) - v.x), y: over * m * (this.gravity - 2 * v.y) }, true)
      }
    }
    if (this.grab) this.pull(this.grab)
    this.world.step(this.events)
    this.time += STEP
    const thuds: number[] = []
    this.events.drainCollisionEvents((h1, h2, started) => {
      if (!started) return
      for (const h of [h1, h2]) {
        const r = this.byCollider.get(h)
        if (!r || this.time - r.lastThud < 0.12) continue
        const v = r.rb.linvel()
        const strength = Math.min(1, Math.hypot(v.x, v.y) / 20)
        if (strength < 0.12) continue
        r.lastThud = this.time
        thuds.push(strength)
      }
    })
    for (const r of this.active) {
      const t = r.rb.translation()
      r.cur = { x: t.x, y: t.y, a: r.rb.rotation() }
      r.best = Math.max(r.best, t.x - r.start)
    }
    this.ensure(this.active[0]?.cur.x ?? this.center)
    return thuds
  }

  /** The finger's pull: a damped spring at the grab point, scaled by mass so even giants follow. */
  private pull(g: Grab): void {
    const rb = g.rider.rb
    const t = rb.translation()
    const a = rb.rotation()
    const p = { x: t.x + g.local.x * Math.cos(a) - g.local.y * Math.sin(a), y: t.y + g.local.x * Math.sin(a) + g.local.y * Math.cos(a) }
    const v = rb.velocityAtPoint(p)
    // Wedged? Far from the finger, hardly moving, for a moment: pop it free.
    const far = Math.hypot(g.target.x - p.x, g.target.y - p.y) > 2.5
    const still = Math.hypot(rb.linvel().x, rb.linvel().y) < 1.5
    g.stuck = far && still ? g.stuck + STEP : 0
    if (g.stuck > WEDGED_S) {
      g.stuck = 0
      this.unwedge(g.rider, g.target.x - p.x)
    }
    const w = 14
    const z = 0.8
    let ax = w * w * (g.target.x - p.x) - 2 * z * w * v.x
    let ay = w * w * (g.target.y - p.y) - 2 * z * w * v.y + this.gravity
    const mag = Math.hypot(ax, ay)
    if (mag > 400) {
      ax *= 400 / mag
      ay *= 400 / mag
    }
    const m = rb.mass()
    rb.resetForces(true)
    rb.resetTorques(true)
    rb.addForceAtPoint({ x: m * ax, y: m * ay }, p, true)
  }
}
