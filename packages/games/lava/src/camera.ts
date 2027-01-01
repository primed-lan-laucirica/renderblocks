import type { LavaConfig } from './config'
import type { Block, Sim } from './sim'

/** The platform top sits at this share of the screen height (spec 7). */
export const HORIZON = 0.6

type Mode = 'auto' | 'fit' | 'manual' | 'action' | 'frozen' | 'winner'

/** Never zoom in closer than this share of a moving block's normal close-up. */
const ACTION_CLOSEST = 0.8
/** A block falling off the edge is framed with the lava only while it stays at least this tall. */
const DROP_MIN_PX = 28

/** Half extents of a block's rotated bounding box. */
function extents(b: Block): [number, number] {
  const c = Math.abs(Math.cos(b.cur.a))
  const s = Math.abs(Math.sin(b.cur.a))
  return [0.5 * (b.shape.w * c + b.shape.h * s), 0.5 * (b.shape.w * s + b.shape.h * c)]
}

/**
 * Horizontal scroll + zoom over the platform. Zoom is px per world unit.
 * Vertically the platform top sits at HORIZON unless the action needs the
 * view to move: `y` is the world height drawn at HORIZON.
 *
 * While blocks are in motion anywhere (thrown, knocked, tumbling, falling
 * to the lava) the camera makes a best effort to keep them in view: it
 * pans and pulls back as needed, but never further out than the whole
 * platform — a far-flung block may leave the screen. It never zooms in
 * closer than it was when the action began, and never zooms in at all
 * while a moving block is off screen; the close-up comes back only once
 * everything has settled. Touches don't interrupt this: he paws the
 * screen constantly, so pans, pinches and double taps wait until then.
 * (A grab still freezes the view, so the held block stays under the finger.)
 */
export class Camera {
  x = 0
  y = 0
  zoom = 40
  vw = 1
  vh = 1
  mode: Mode = 'auto'
  /** What the view settles back to after the action: close-ups in a battle, the whole arena in a level. */
  rest: 'auto' | 'fit' = 'auto'
  /** Pan momentum, world units / s. */
  vx = 0
  /** Blocks in motion, supplied each frame by the battle loop. */
  private moving: Block[] = []
  /** Zoom when the action began: the action never zooms in past it. */
  private actionZoom = Infinity
  private winnerBlock: Block | null = null
  private manualUntil = 0
  /** Where the view was before the action; restored if it ends somewhere empty. */
  private homeX: number | null = null
  private returning = false

  resize(vw: number, vh: number): void {
    this.vw = vw
    this.vh = vh
  }

  toScreen(wx: number, wy: number): [number, number] {
    return [(wx - this.x) * this.zoom + this.vw / 2, this.vh * HORIZON - (wy - this.y) * this.zoom]
  }

  toWorld(sx: number, sy: number): [number, number] {
    return [(sx - this.vw / 2) / this.zoom + this.x, (this.vh * HORIZON - sy) / this.zoom + this.y]
  }

  /** Is any part of this block on screen? */
  onScreen(b: Block): boolean {
    const [ex, ey] = extents(b)
    const [l, t] = this.toScreen(b.cur.x - ex, b.cur.y + ey)
    const [r, bot] = this.toScreen(b.cur.x + ex, b.cur.y - ey)
    return r > 0 && l < this.vw && bot > 0 && t < this.vh
  }

  /** Zoom that fits the whole platform and its tallest block. */
  fitZoom(sim: Sim): number {
    const tallest = Math.max(1, sim.viewTop, ...sim.alive().map((b) => b.shape.h))
    return Math.min(
      (0.96 * this.vw) / (sim.platform.x1 - sim.platform.x0),
      (0.5 * this.vh) / tallest,
      // Show the lava too.
      ((1 - HORIZON) * this.vh * 0.85) / -sim.lavaBase,
    )
  }

  private zoomLimits(sim: Sim): [number, number] {
    const smallest = Math.min(...sim.blocks.map((b) => b.shape.h))
    // In the action the camera may pull out further, to keep a long throw in view.
    const out = this.mode === 'action' ? 0.25 : 0.8
    return [this.fitZoom(sim) * out, (0.6 * this.vh) / smallest]
  }

  /** Target zoom for one block: its height fills cameraFill of the screen, its width stays on screen. */
  private blockZoom(b: Block, cfg: LavaConfig): number {
    return Math.min((cfg.cameraFill * this.vh) / b.shape.h, (0.8 * this.vw) / b.shape.w)
  }

  /** Blend of the two blocks either side of the screen centre, in log space (spec 7). */
  private autoZoom(sim: Sim, cfg: LavaConfig): number {
    let A: Block | undefined
    let B: Block | undefined
    for (const b of sim.blocks) {
      if (b.outAt !== null) continue
      if (b.cur.x <= this.x) {
        if (!A || b.cur.x > A.cur.x) A = b
      } else if (!B || b.cur.x < B.cur.x) B = b
    }
    if (!A) return B ? this.blockZoom(B, cfg) : this.zoom
    if (!B) return this.blockZoom(A, cfg)
    const t = (this.x - A.cur.x) / (B.cur.x - A.cur.x)
    return Math.exp((1 - t) * Math.log(this.blockZoom(A, cfg)) + t * Math.log(this.blockZoom(B, cfg)))
  }

  /** The sequence control selects a camera target, never a new battle. */
  seek(b: Block, cfg: LavaConfig) {
    this.mode = 'auto'
    this.homeX = null
    this.returning = false
    this.vx = 0
    this.x = b.cur.x
    this.y = 0
    this.zoom = this.blockZoom(b, cfg)
  }

  /** Hold still under a grab so the block stays under the finger. */
  freeze(): void {
    this.mode = 'frozen'
    this.homeX = this.x
    this.vx = 0
  }

  /** The grab ended: the thrown block (and anything it hits) takes over from here. */
  release(): void {
    if (this.mode === 'frozen') this.mode = this.rest
  }

  /** The blocks currently in motion that the camera should keep in view. */
  setMoving(blocks: Block[]): void {
    this.moving = blocks
  }

  /** True while blocks are moving: touches may not move the view. */
  busy(): boolean {
    return this.mode === 'action'
  }

  panBy(dxScreen: number): void {
    // A level's arena is all on screen: nothing to pan to.
    if (this.busy() || this.rest === 'fit') return
    this.returning = false
    this.x -= dxScreen / this.zoom
    if (this.mode === 'fit') this.mode = 'auto'
  }

  fit(): void {
    if (this.busy()) return
    this.mode = 'fit'
    this.vx = 0
  }

  showWinner(b: Block): void {
    this.mode = 'winner'
    this.winnerBlock = b
  }

  /** Pinch: scale about a screen x, keeping the world point under it fixed. */
  pinch(factor: number, aboutX: number, sim: Sim, now: number): void {
    if (this.busy()) return
    const [wx] = this.toWorld(aboutX, 0)
    const [lo, hi] = this.zoomLimits(sim)
    this.zoom = Math.min(hi, Math.max(lo, this.zoom * factor))
    this.x = wx - (aboutX - this.vw / 2) / this.zoom
    this.mode = 'manual'
    this.manualUntil = now + 4
  }

  holdManual(now: number): void {
    this.manualUntil = now + 4
  }

  /**
   * Zoom, centre and height that keep every block in `blocks` on screen.
   * Blocks going over the edge are framed together with the lava below
   * while they stay big enough to see — the whole drop in one view.
   */
  private frame(blocks: Block[], sim: Sim, cfg: LavaConfig): { zoom: number; x: number; y: (zoom: number) => number } {
    let minX = Infinity
    let maxX = -Infinity
    let minY = Infinity
    let maxY = -Infinity
    for (const b of blocks) {
      const [ex, ey] = extents(b)
      minX = Math.min(minX, b.cur.x - ex)
      maxX = Math.max(maxX, b.cur.x + ex)
      minY = Math.min(minY, b.cur.y - ey)
      maxY = Math.max(maxY, b.cur.y + ey)
    }
    const closest = Math.min(...blocks.map((b) => this.blockZoom(b, cfg))) * ACTION_CLOSEST
    const fitW = (0.85 * this.vw) / Math.max(1e-3, maxX - minX)
    const fitH = (lo: number, hi: number) => (0.8 * this.vh) / Math.max(1e-3, hi - lo)
    let zoom = Math.min(closest, fitW, fitH(minY, maxY))

    const falling = blocks.filter((b) => b.outAt === null && (b.cur.x < sim.platform.x0 || b.cur.x > sim.platform.x1))
    if (falling.length) {
      const withLava = Math.min(closest, fitW, fitH(Math.min(minY, sim.lavaY), maxY))
      if (withLava * Math.min(...falling.map((b) => b.shape.h)) >= DROP_MIN_PX) {
        zoom = withLava
        minY = Math.min(minY, sim.lavaY)
      }
    }

    // Vertically, for whatever zoom is finally used: keep the platform where
    // it usually sits if everything fits that way; otherwise centre the
    // action — but never look far below the lava.
    const y = (z: number) => {
      const above = ((HORIZON - 0.06) * this.vh) / z
      const below = ((1 - HORIZON - 0.06) * this.vh) / z
      const centred = maxY <= above && minY >= -below ? 0 : (minY + maxY) / 2 - ((HORIZON - 0.5) * this.vh) / z
      return Math.max(centred, sim.lavaBase + ((0.92 - HORIZON) * this.vh) / z)
    }
    return { zoom, x: (minX + maxX) / 2, y }
  }

  update(dt: number, sim: Sim, cfg: LavaConfig, now: number): void {
    const ease = 1 - Math.exp(-dt / cfg.cameraTau)
    // Pulling back to catch fast action is quicker than settling in, so a
    // hard throw can't outrun the smoothing.
    const catchUp = 1 - Math.exp(-dt / (cfg.cameraTau * 0.4))
    let target: number | null = null
    let targetY = 0
    let margin = 3

    const moving = this.moving.filter((b) => !b.removed)
    // Any motion takes over the view — from the close-up, a fit-all or a pinch —
    // except in a level, whose whole arena is already on screen.
    if ((this.mode === 'auto' || this.mode === 'fit' || this.mode === 'manual') && moving.length > 0 && this.rest === 'auto') {
      if (!this.returning) this.homeX ??= this.x
      this.returning = false
      this.vx = 0
      this.actionZoom = this.zoom
      this.mode = 'action'
    }

    switch (this.mode) {
      case 'frozen':
        break
      case 'manual':
        if (now > this.manualUntil) this.mode = this.rest
        break
      case 'fit':
        target = this.fitZoom(sim)
        this.x += ((sim.platform.x0 + sim.platform.x1) / 2 - this.x) * ease
        break
      case 'action': {
        if (moving.length === 0) {
          // Everything has settled. If the view ended up over empty lava
          // (the last mover went in), go back to where the battle was.
          this.mode = this.rest
          this.returning = this.rest === 'auto' && this.homeX !== null && !sim.alive().some((b) => this.onScreen(b))
          if (!this.returning) this.homeX = null
          break
        }
        const f = this.frame(moving, sim, cfg)
        // Pull back as far as the moving blocks need, but no further than the
        // whole platform; never tighter than when the action began.
        let z = Math.min(this.actionZoom, Math.max(this.fitZoom(sim), f.zoom))
        // No zooming in while any of the action is off screen.
        if (z > this.zoom && moving.some((b) => !this.onScreen(b))) z = this.zoom
        target = z
        targetY = f.y(z)
        this.x += (f.x - this.x) * catchUp
        // Follow the action, but keep the platform on screen.
        margin = (0.45 * this.vw) / this.zoom
        break
      }
      case 'winner': {
        const b = this.winnerBlock
        // A winner that went into the lava: hold the view where it sank.
        if (!b || b.removed) {
          targetY = this.y
          break
        }
        const f = this.frame([b], sim, cfg)
        target = f.zoom
        targetY = f.y(f.zoom)
        this.x += (f.x - this.x) * ease
        margin = Infinity
        break
      }
      case 'auto':
        if (this.returning && this.homeX !== null) {
          this.x += (this.homeX - this.x) * ease
          if (Math.abs(this.homeX - this.x) * this.zoom < 2) {
            this.returning = false
            this.homeX = null
          }
        }
        this.x += this.vx * dt
        this.vx *= Math.exp(-dt * 3)
        target = this.autoZoom(sim, cfg)
        break
    }

    if (target !== null) {
      const k = this.mode === 'action' && target < this.zoom ? catchUp : ease
      this.zoom = Math.exp(Math.log(this.zoom) + (Math.log(target) - Math.log(this.zoom)) * k)
    }
    const [lo, hi] = this.zoomLimits(sim)
    this.zoom = Math.min(hi, Math.max(lo, this.zoom))
    if (this.mode !== 'frozen') this.y += (targetY - this.y) * (this.mode === 'action' ? catchUp : ease)
    this.x = Math.min(sim.platform.x1 + margin, Math.max(sim.platform.x0 - margin, this.x))
  }
}
