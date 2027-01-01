import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import type { GameProps } from '@renderblocks/kernel'
import { featureUnit } from '@renderblocks/designer/draw'
import { drawCharacter, drawPortrait } from './draw'
import { fmt } from '@renderblocks/designer/shapes'
import { fromKey, fromShared, standard, type Character } from './characters'
import { ALL_SETS, defaultRange, lineupFor, rangeLabel, RANGES, type NumberRange, type SetId } from './sets'
import { GRAVITY, initPhysics, riderBounds, STEP, Town, type Rider } from './sim'
import { blowLeaves, drawLeaves, drawSkyline, drawTown, type Leaf } from './scene'
import { Icon } from './Icons'
import './windy.css'
import { blowing, silence, thud, wake, whoosh } from './sound'

/** A character drawn to fit a box (lineup cards). */
function Portrait({ c }: { c: Character }) {
  const ref = useRef<HTMLCanvasElement>(null)
  useLayoutEffect(() => {
    const el = ref.current
    const g = el?.getContext('2d')
    if (!el || !g) return
    const paint = () => {
      const dpr = Math.min(2, window.devicePixelRatio || 1)
      const w = el.clientWidth, h = el.clientHeight
      if (!w || !h) return
      el.width = Math.round(w * dpr)
      el.height = Math.round(h * dpr)
      drawPortrait(g, c, w, h, dpr)
    }
    const watch = new ResizeObserver(paint)
    watch.observe(el)
    return () => watch.disconnect()
  }, [c])
  return <canvas ref={ref} aria-hidden="true" data-shape={c.shape.kind} data-depth={String(c.shape.kind === 'cube' ? c.shape.deep ?? c.shape.cols : 1n)} className="w-full h-full" />
}

/**
 * Windy (Lan, Oct 4: like Axel Domino's videos): line up characters, then
 * the town takes over — wind, buildings, ramps, awnings, seesaws — and a
 * finger can grab and fling anyone. Nobody is steered.
 */
function App({ services }: GameProps) {
  const mine = useMemo(() => fromShared(services.shared.get('designs')), [services])
  // The lineup: keys in order, repeats allowed, no limit ("n-7" any number, "mine-14" his design).
  const [cast, setCast] = useState<string[]>(() => {
    try {
      // A first visit starts with a few; a cleared lineup stays cleared.
      const raw = services.storage.get('lineup')
      if (raw === null) return ['n-1', 'n-4', 'n-7', 'n-9', 'n-10']
      const saved: unknown = JSON.parse(raw)
      if (Array.isArray(saved)) {
        return saved.filter((k): k is string => typeof k === 'string')
          .map(k => k.replace(/^std-/, 'n-'))
          .filter(k => /^n-[1-9]\d*$/.test(k) || mine.some(c => c.key === k))
      }
      return []
    } catch {
      return ['n-1', 'n-4', 'n-7', 'n-9', 'n-10']
    }
  })
  const [playing, setPlaying] = useState(false)
  const [keypad, setKeypad] = useState(false)
  // The wheels: which set and how far. The cards show exactly that.
  const [set, setSet] = useState<SetId>('integers')
  const [range, setRange] = useState<NumberRange>({ from: 1, to: 25 })
  const members = useMemo(() => lineupFor(set, range), [set, range])
  useEffect(() => services.storage.set('lineup', JSON.stringify(cast)), [services, cast])

  const chosen = useMemo(() => cast.map((k) => fromKey(k, mine)).filter((c): c is Character => !!c), [cast, mine])
  // A card for every number the wheels have picked (e.g. Odds 1–100: all fifty).
  const cards = useMemo(() => members.map((n) => standard(BigInt(n))), [members])
  const setName = ALL_SETS.find((x) => x.id === set)?.name ?? ''

  const counts = useMemo(() => {
    const result = new Map<string, number>()
    for (const key of cast) result.set(key, (result.get(key) ?? 0) + 1)
    return result
  }, [cast])
  const line = useRef<HTMLDivElement>(null)
  const adding = useRef(false)
  useLayoutEffect(() => {
    if (adding.current && line.current) line.current.scrollLeft = line.current.scrollWidth
    adding.current = false
  }, [cast])
  useEffect(() => services.onBack(() => {
    if (keypad) setKeypad(false)
    else if (playing) setPlaying(false)
    else return false
    return true
  }), [services, keypad, playing])

  if (playing) return <Play cast={chosen} storage={services.storage} onLineup={() => setPlaying(false)} onHome={services.exitToHome} />

  const add = (...keys: string[]) => {
    adding.current = true
    setCast((c) => [...c, ...keys])
  }
  const card = (c: Character) => {
    const total = counts.get(c.key) ?? 0
    const value = fmt(c.n)
    const cube = c.shape.kind === 'cube'
    const power = cube && value.length <= 7 ? '= ' + fmt(c.shape.cols) + '³' : ''
    // Leave room for the exponent and commas, even on the narrowest cards.
    const width = value.length + power.length * 0.68
    return (
      <button key={c.key} type="button" onClick={() => add(c.key)}
        aria-label={`Add ${c.mine ? 'my ' : ''}${value}`} data-key={c.key} data-selected={!!total} className="wy-card">
        <div className="wy-portrait"><Portrait c={c} /></div>
        <span className="wy-number" style={{ fontSize: `min(var(--label-size), ${156 / width}cqw)` }}>
          <b>{value}</b>
          {power && <small>{power}</small>}
        </span>
        {total > 0 && <span className="wy-badge">{total}</span>}
      </button>
    )
  }
  return (
    <main className="wy wy-chooser">
      <header className="wy-head">
        <button type="button" className="wy-icon" onClick={services.exitToHome} aria-label="Home"><Icon name="back" /></button>
        <h1>Windy</h1>
        <button type="button" className="wy-any" onClick={() => setKeypad(true)} aria-label="Add any number"><Icon name="plus" /> 123</button>
        <button type="button" className="wy-go" disabled={!chosen.length} onClick={() => {wake(); setPlaying(true)}}>
          Go! <Icon name="wind" />
        </button>
      </header>
      <section className="wy-line" aria-label="Lineup">
        <span className="wy-total"><Icon name="people" />{cast.length}</span>
        <div className="wy-list" ref={line}>
          {cast.length === 0 && <span>Tap a character to add it</span>}
          {cast.map((k, i) => (
            <button key={`${k}-${i}`} type="button" data-mine={k.startsWith('mine')}
              aria-label={`Remove ${k.startsWith('mine') ? 'my ' : ''}${fmt(BigInt(k.split('-')[1]))}`}
              onClick={() => setCast((c) => c.filter((_, j) => j !== i))}>
              {fmt(BigInt(k.split('-')[1]))} <Icon name="cross" />
            </button>
          ))}
        </div>
        <button type="button" className="wy-clear" onClick={() => setCast([])} disabled={!cast.length}>Clear</button>
      </section>
      <div className="wy-scroll">
        <SetPicker set={set} range={range} numbers={members} onSet={setSet} onRange={setRange} onAdd={(ns) => add(...ns.map((n) => `n-${n}`))} />
        {mine.length > 0 && (
          <section className="wy-mine">
            <h2>Mine <small>from Designer</small></h2>
            <div className="wy-grid">{mine.map(card)}</div>
          </section>
        )}
        <section>
          <h2>{setName} <small>{rangeLabel(range)}</small></h2>
          <div className="wy-grid" data-wide={range.to >= 1_000_000_000}>{cards.map(card)}</div>
        </section>
      </div>
      {keypad && (
        <Keypad onDone={(n) => {
          setKeypad(false)
          if (n) add(`n-${n}`)
        }} />
      )}
    </main>
  )
}

/**
 * LavaBlocks' sets in two sliding wheels — which set, and how far — and one
 * button to add them all. Compact: one row each, swiped sideways.
 */
function SetPicker({ set, range, numbers, onSet, onRange, onAdd }: { set: SetId; range: NumberRange; numbers: number[]; onSet: (s: SetId) => void; onRange: (r: NumberRange) => void; onAdd: (ns: number[]) => void }) {
  const pick = useRef<HTMLElement>(null)
  useLayoutEffect(() => {
    // Retain the selected family and range on returning from town or rotating.
    const rails = pick.current?.querySelectorAll<HTMLElement>('.wy-rail')
    if (!rails) return
    const reveal = () => rails.forEach(rail => {
      const active = rail.querySelector<HTMLElement>('[aria-pressed=true]')
      if (!active) return
      const box = rail.getBoundingClientRect()
      const choice = active.getBoundingClientRect()
      if (choice.left < box.left || choice.right > box.right) rail.scrollLeft += choice.left - box.left
    })
    const watch = new ResizeObserver(reveal)
    rails.forEach(rail => watch.observe(rail))
    reveal()
    return () => watch.disconnect()
  }, [range, set])
  const preview = numbers.length <= 4 ? numbers.join(' ') : `${numbers.slice(0, 3).join(' ')} … ${numbers[numbers.length - 1].toLocaleString('en-US')}`
  return (
    <section className="wy-pick" ref={pick}>
      <div className="wy-rail" aria-label="Number sets">
        {ALL_SETS.map((s) => (
          <button key={s.id} type="button" aria-pressed={s.id === set} aria-label={s.name}
            onClick={() => {
              onSet(s.id)
              const d = defaultRange(s.id)
              if (d) onRange({ from: Math.max(1, d.from), to: d.to })
            }}>
            <b>{s.sample}</b>
            <small>{s.name}</small>
          </button>
        ))}
      </div>
      <div className="wy-ranges">
        <div className="wy-rail" aria-label="Number ranges">
          {RANGES.map((r) => (
            <button key={`${r.from}-${r.to}`} type="button" onClick={() => onRange(r)} aria-pressed={r.from === range.from && r.to === range.to}>
              {rangeLabel(r)}
            </button>
          ))}
        </div>
        <button type="button" className="wy-all" disabled={!numbers.length} title={preview}
          aria-label={`Add all ${numbers.length} numbers`} onClick={() => onAdd(numbers)}>
          <Icon name="plus"/> All <b>{numbers.length}</b>
        </button>
      </div>
    </section>
  )
}

/** Type any number at all. */
function Keypad({ onDone }: { onDone: (n: string | null) => void }) {
  const [typed, setTyped] = useState('')
  return (
    <div className="wy-shade" onClick={() => onDone(null)}>
      <section className="wy-pad" role="dialog" aria-label="Any number" aria-modal="true" onClick={(e) => e.stopPropagation()}>
        <output>{typed ? fmt(BigInt(typed)) : '0'}</output>
        <button aria-label="Cancel" onClick={() => onDone(null)}><Icon name="cross" /></button>
        {[1, 2, 3, 4, 5, 6, 7, 8, 9].map(n => <button key={n} onClick={() => setTyped((t) => t + n)}>{n}</button>)}
        <button aria-label="Backspace" disabled={!typed} onClick={() => setTyped((t) => t.slice(0, -1))}><Icon name="erase" /></button>
        <button disabled={!typed} onClick={() => setTyped((t) => t + '0')}>0</button>
        <button className="wy-go" aria-label="Add to lineup" disabled={!typed} onClick={() => onDone(typed)}><Icon name="tick" /></button>
      </section>
    </div>
  )
}

/** The town: everyone blown along, the camera following, a finger to fling with. */
function Play({ cast, storage, onLineup, onHome }: { cast: Character[]; storage: GameProps['services']['storage']; onLineup: () => void; onHome: () => void }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const townRef = useRef<Town | null>(null)
  // Wind on or off (off: they move only when flung), and gravity from a slider; both remembered.
  const [windOn, setWindOn] = useState(() => storage.get('wind') !== 'off')
  const [gravity, setGravity] = useState(() => {
    const g = Number(storage.get('gravity'))
    return Number.isFinite(g) && storage.get('gravity') !== null ? Math.max(0, Math.min(40, g)) : GRAVITY
  })
  useEffect(() => {
    storage.set('wind', windOn ? 'on' : 'off')
    townRef.current?.setWind(windOn)
  }, [storage, windOn])
  useEffect(() => {
    storage.set('gravity', String(gravity))
    townRef.current?.setGravity(gravity)
  }, [storage, gravity])
  // The town reads the settings when it starts (kept in a ref for the start-up code).
  const settings = useRef({ windOn, gravity })
  useEffect(() => {
    settings.current = { windOn, gravity }
  }, [windOn, gravity])
  const [board, setBoard] = useState<{ n: string; best: number; rank: number }[]>([])

  useEffect(() => {
    const el = canvas.current
    const g = el?.getContext('2d')
    if (!el || !g) return
    let raf = 0
    let alive = true
    let town: Town | null = null
    let acc = 0
    let last = performance.now()
    let view = { scale: 10, ox: 0, oy: 0 }
    let cam = { x: 0, w: 40, top: 22 }
    const leaves: Leaf[] = []
    let lastBoard = 0
    let holder = -1
    // The camera follows the last character touched (until then, the pack); the edge arrows can be tapped to switch.
    let focus: Rider | null = null
    let popped = 0
    let arrows: { x0: number; y0: number; x1: number; y1: number; r: Rider }[] = []

    const toWorld = (e: PointerEvent) => {
      const r = el.getBoundingClientRect()
      return { x: (e.clientX - r.left - view.ox) / view.scale, y: (view.oy - (e.clientY - r.top)) / view.scale }
    }
    const down = (e: PointerEvent) => {
      wake()
      if (!town || holder !== -1) return
      const box = el.getBoundingClientRect()
      const sx = e.clientX - box.left
      const sy = e.clientY - box.top
      const arrow = arrows.find((a) => sx >= a.x0 && sx <= a.x1 && sy >= a.y0 && sy <= a.y1)
      if (arrow) {
        focus = arrow.r
        return
      }
      const p = toWorld(e)
      const r = town.riderAt(p.x, p.y)
      if (r) {
        focus = r
        town.startGrab(r, p.x, p.y)
        holder = e.pointerId
        el.setPointerCapture?.(e.pointerId)
      }
    }
    const move = (e: PointerEvent) => {
      if (town && e.pointerId === holder) {
        const p = toWorld(e)
        town.moveGrab(p.x, p.y)
      }
    }
    const up = (e: PointerEvent) => {
      if (!town || e.pointerId !== holder) return
      holder = -1
      const r = town.endGrab()
      if (r && Math.hypot(r.rb.linvel().x, r.rb.linvel().y) > 8) whoosh(0.4)
    }
    el.addEventListener('pointerdown', down)
    el.addEventListener('pointermove', move)
    window.addEventListener('pointerup', up)
    window.addEventListener('pointercancel', up)

    const frame = (now: number) => {
      if (!alive || !town) return
      acc = Math.min(0.1, acc + (now - last) / 1000)
      last = now
      while (acc >= STEP) {
        for (const s of town.step()) thud(s)
        acc -= STEP
      }
      // A wedged character popping free: a soft whoosh, so the jump reads as on purpose.
      if (town.popped !== popped) {
        popped = town.popped
        whoosh(0.3)
      }
      const k = acc / STEP
      const pose = (r: Rider) => ({ x: r.prev.x + (r.cur.x - r.prev.x) * k, y: r.prev.y + (r.cur.y - r.prev.y) * k, a: r.prev.a + (r.cur.a - r.prev.a) * k })
      const poses = town.riders.map(pose)
      const outlines = town.riders.map((r, i) => riderBounds(r, poses[i]))

      // Camera: everyone in view while they're close; otherwise follow the leaders.
      const w = el.clientWidth
      const h = el.clientHeight
      const dpr = Math.min(2, window.devicePixelRatio || 1)
      if (el.width !== Math.round(w * dpr) || el.height !== Math.round(h * dpr)) {
        el.width = Math.round(w * dpr)
        el.height = Math.round(h * dpr)
      }
      const xs = poses.map((p) => p.x)
      const lo = Math.min(...xs)
      const hi = Math.max(...xs)
      const spread = hi - lo
      // Everyone in view while they're close; otherwise the middle of the pack (runaways get an arrow).
      const sorted = [...xs].sort((a, b) => a - b)
      const median = sorted[Math.floor(sorted.length / 2)]
      const fi = focus ? town.riders.indexOf(focus) : -1
      const fp = fi >= 0 ? poses[fi] : null
      const wantW = fp ? 50 : Math.min(90, Math.max(40, spread + 24))
      const wantX = fp ? fp.x + 6 : spread + 24 <= 90 ? (lo + hi) / 2 + 4 : median + 8
      const wantTop = Math.max(22, (fp ? fp.y : Math.max(...poses.map((p) => p.y))) + 12)
      cam = { x: cam.x + (wantX - cam.x) * 0.08, w: cam.w + (wantW - cam.w) * 0.05, top: cam.top + (wantTop - cam.top) * 0.05 }
      // Keep the full road under the controls, even when fitting a long
      // lineup into a narrow screen makes each world unit very small.
      const street = Math.min(h * 0.27, Math.max(82, Math.min(148, Math.min(w, h) * 0.16)))
      const scale = Math.min(w / cam.w, (h - street) / cam.top)
      const ox = w / 2 - cam.x * scale
      const oy = h - street
      view = { scale, ox, oy }
      ;(window as unknown as { __windyView?: typeof view }).__windyView = view
      const x0 = (0 - ox) / scale
      const x1 = (w - ox) / scale

      g.setTransform(dpr, 0, 0, dpr, 0, 0)
      const sky = g.createLinearGradient(0, 0, 0, h)
      sky.addColorStop(0, '#7DD3FC')
      sky.addColorStop(1, '#E0F2FE')
      g.fillStyle = sky
      g.fillRect(0, 0, w, h)
      g.setTransform(scale * dpr, 0, 0, -scale * dpr, ox * dpr, oy * dpr)
      drawSkyline(g, x0, x1)
      drawTown(g, town, x0, x1, scale, street / scale)
      blowLeaves(leaves, town, x0, x1, cam.top, 1 / 60)
      drawLeaves(g, leaves, town)
      town.riders.forEach((r, i) => {
        const p = poses[i]
        if (outlines[i].right < x0 - 3 || outlines[i].left > x1 + 3) return
        const s = r.geo.scale
        g.save()
        g.translate(p.x, p.y)
        g.rotate(p.a)
        g.scale(s, s)
        drawCharacter(g, r.c, r.geo, scale * s, p.a)
        g.restore()
      })
      // Keep each number upright, including over a hat or another rider.
      g.setTransform(dpr, 0, 0, dpr, 0, 0)
      g.textAlign = 'center'
      g.lineJoin = 'round'
      g.strokeStyle = 'rgba(255,255,255,.89)'
      g.fillStyle = '#10233c'
      const labels: { x: number; y: number; w: number; h: number }[] = []
      town.riders.forEach((r, i) => {
        const s = r.geo.scale
        const { hi: top, left: lo, right: hi } = outlines[i]
        const sx = ox + ((lo + hi) / 2) * scale
        if (sx < -80 || sx > w + 80) return
        // About a block and a half tall, as in the show (so a giant shrunk to fit gets a smaller one).
        const size = Math.max(15, Math.min(44, 1.5 * s * scale))
        const bob = Math.sin(now / 420 + i * 1.7) * size * 0.06
        const hat = r.c.look.hat
        const lift = hat === 'none' ? 0 : (hat === 'party' ? 1.5 : 0.84) * featureUnit(r.c.shape) * s * scale
        let sy = oy - top * scale - size * 0.4 - lift + bob
        const label = fmt(r.c.n)
        g.font = `900 ${Math.round(size)}px Nunito, system-ui, sans-serif`
        const width = Math.min(g.measureText(label).width, w * 0.32, Math.max(74, (hi - lo) * scale * 1.36))
        for (const a of labels) {
          if (Math.abs(a.x - sx) < (a.w + width) / 2 + 2 && sy > a.y - a.h && sy - size < a.y) sy = a.y - a.h
        }
        labels.push({ x: sx, y: sy, w: width, h: size })
        g.lineWidth = Math.max(2.2, size * 0.15)
        g.strokeText(label, sx, sy, width)
        g.fillText(label, sx, sy, width)
      })
      // Keep all tap targets between the scoreboard and the road.
      arrows = []
      const compact = h <= 490
      g.font = `900 ${compact ? 15 : 18}px Nunito, system-ui, sans-serif`
      for (const side of [-1, 1]) {
        const first = side > 0 && w <= 600 && h > 490 ? 198 : 86
        const last = oy - 4
        // On short phones one target per side keeps the numbers visible.
        const slots = compact ? 1 : Math.max(1, Math.min(4, Math.floor((last - first + 12) / 40)))
        const off = town.riders
          .map((r, i) => ({ r, sy: oy - poses[i].y * scale, x: poses[i].x }))
          .filter((_, i) => side < 0 ? outlines[i].right < x0 : outlines[i].left > x1)
          // Show the nearest riders first and count the others.
          .sort((a, b) => (side < 0 ? b.x - a.x : a.x - b.x))
        const more = Math.max(0, off.length - slots)
        off.splice(slots)
        off.sort((a, b) => a.sy - b.sy)
        off.forEach((m, i) => {
          const min = i === 0 ? first : off[i - 1].sy + 40
          const max = last - (off.length - 1 - i) * 40 - (more ? 28 : 0)
          m.sy = compact ? last - 10 : Math.max(min, Math.min(max, m.sy))
          const name = fmt(m.r.c.n) + (compact && more ? '   +' + more : '')
          const label = side < 0 ? `◀ ${name}` : `${name} ▶`
          const tw = Math.min(w * 0.36, g.measureText(label).width + 20)
          const bx = side < 0 ? 4 : w - 4 - tw
          g.fillStyle = 'rgba(255,255,255,0.8)'
          g.beginPath()
          g.roundRect(bx, m.sy - 26, tw, 36, 12)
          g.fill()
          g.fillStyle = '#0F172A'
          g.textAlign = 'left'
          g.fillText(label, bx + 10, m.sy, tw - 20)
          arrows.push({ x0: bx, y0: m.sy - 26, x1: bx + tw, y1: m.sy + 10, r: m.r })
        })
        if (!compact && more && off.length) {
          g.fillStyle = 'rgba(15,23,42,0.6)'
          g.textAlign = side < 0 ? 'left' : 'right'
          g.fillText(`+${more}`, side < 0 ? 12 : w - 12, off[off.length - 1].sy + 28)
        }
      }
      blowing(town.windAt(cam.x))
      if (now - lastBoard > 250) {
        lastBoard = now
        // The top five, plus whoever the camera is following.
        const all = town.riders.map((r) => ({ n: fmt(r.c.n), best: Math.max(0, Math.floor(r.best)), r })).sort((a, b) => b.best - a.best)
        const top = all.slice(0, 5)
        const f = all.find((x) => x.r === focus)
        if (f && !top.includes(f)) top.push(f)
        setBoard(top.map(x => ({ n: x.n, best: x.best, rank: all.indexOf(x) + 1 })))
      }
      raf = requestAnimationFrame(frame)
    }

    void initPhysics().then(() => {
      if (!alive) return
      town = new Town(cast)
      town.setWind(settings.current.windOn)
      town.setGravity(settings.current.gravity)
      townRef.current = town
      const xs = town.riders.map((r) => r.cur.x)
      cam = { x: (Math.min(...xs) + Math.max(...xs)) / 2 + 4, w: 40, top: 22 }
      last = performance.now()
      raf = requestAnimationFrame(frame)
    })
    return () => {
      alive = false
      cancelAnimationFrame(raf)
      el.removeEventListener('pointerdown', down)
      el.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', up)
      window.removeEventListener('pointercancel', up)
      silence()
      townRef.current = null
      town?.dispose()
      ;(window as unknown as { __windy?: unknown }).__windy = undefined
    }
  }, [cast])

  // For a test harness to read.
  useEffect(() => {
    ;(window as unknown as { __windy?: () => Town | null }).__windy = () => townRef.current
  }, [])

  function gust() {
    wake()
    townRef.current?.gust()
    whoosh(0.6)
  }
  return (
    <main className="wy wy-town">
      <canvas ref={canvas} className="wy-stage" aria-label="Windy town" />
      <div className="wy-nav">
        <button type="button" onClick={onHome} className="wy-icon" aria-label="Home"><Icon name="back" /></button>
        <button type="button" onClick={onLineup} className="wy-icon" aria-label="Change the lineup"><Icon name="people" /></button>
      </div>
      {board.length > 0 && <div className="wy-board" aria-label="Distance in blocks">
        {board.map((b, i) => (
          <div key={`${b.n}-${i}`} title={b.n}>
            {i === 0 ? <Icon name="crown" /> : i === 5 && <span>{b.rank}.</span>}
            <b>{b.n}</b>
            <small>{b.best} {b.best === 1 ? 'block' : 'blocks'}</small>
          </div>
        ))}
      </div>}
      <div className="wy-weather">
        <button type="button" onClick={() => setWindOn((w) => !w)} aria-pressed={windOn}
          aria-label={windOn ? 'Turn the wind off' : 'Turn the wind on'}>
          <Icon name="wind" /> {windOn ? 'On' : 'Off'}
        </button>
        <label>
          Gravity <b>{gravity}</b>
          <input type="range" min={0} max={40} step={1} value={gravity}
            onChange={(e) => setGravity(Number(e.target.value))} aria-label="Gravity" />
        </label>
      </div>
      {windOn && (
        <button type="button" className="wy-gust" aria-label="Gust of wind"
          onPointerDown={gust} onClick={(e) => { if (e.detail === 0) gust() }}>
          <Icon name="wind" />
          Gust!
        </button>
      )}
    </main>
  )
}

export default App
