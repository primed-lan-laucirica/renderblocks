import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import type { GameProps } from '@renderblocks/kernel'
import { SequenceBar } from '@renderblocks/lava/SequenceBar'
import { featureUnit } from '@renderblocks/designer/draw'
import { drawCharacter, drawPortrait } from './draw'
import { fmt } from '@renderblocks/designer/shapes'
import { fromKey, fromShared, numberLabel, type Character } from './characters'
import { ALL_SETS, lineupFor, lineupRanges, rangeForSet, rangeLabel, sameRange, type NumberRange, type SetId } from './sets'
import { GRAVITY, initPhysics, riderBounds, STEP, Town, type Rider } from './sim'
import { drawTown, shadow } from './scene'
import { drawAir } from './air'
import { drawSky } from './sky'
import { follow, framing, type Camera } from './camera'
import { Icon } from './Icons'
import { LineupStrip, NumberCards } from './NumberCards'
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

  const chosen = useMemo(() => playing ? cast.map((k) => fromKey(k, mine)).filter((c): c is Character => !!c) : [], [playing, cast, mine])
  const setName = ALL_SETS.find((x) => x.id === set)?.name ?? ''

  const counts = useMemo(() => {
    const result = new Map<string, number>()
    for (const key of cast) result.set(key, (result.get(key) ?? 0) + 1)
    return result
  }, [cast])
  const line = useRef<HTMLDivElement>(null)
  const adding = useRef(false)
  useLayoutEffect(() => {
    if (!adding.current) return
    adding.current = false
    // The long strip measures its chip width in a layout effect first.
    const id = requestAnimationFrame(() => {
      if (line.current) line.current.scrollLeft = line.current.scrollWidth
    })
    return () => cancelAnimationFrame(id)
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
    const { value, power, full } = numberLabel(c.n)
    const stacked = !!power && value.length > 7
    // Leave room for the exponent and commas, even on the narrowest cards.
    const width = value.length + (stacked ? 0 : power.length * 0.68)
    return (
      <button key={c.key} type="button" onClick={() => add(c.key)}
        aria-description={full} aria-label={`Add ${c.mine ? 'my ' : ''}${value}`} data-key={c.key} data-selected={!!total} className="wy-card">
        <div className="wy-portrait"><Portrait c={c} /></div>
        <span className="wy-number" data-stacked={stacked} style={{ fontSize: `min(var(--label-size), ${156 / width}cqw)` }}>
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
        <button type="button" className="wy-go" disabled={!cast.length} onClick={() => {wake(); setPlaying(true)}}>
          Go! <Icon name="wind" />
        </button>
      </header>
      <section className="wy-line" aria-label="Lineup">
        <span className="wy-total"><Icon name="people" />{cast.length.toLocaleString('en-US')}</span>
        <LineupStrip line={line} cast={cast} chip={(k, i) => {
          const label = numberLabel(BigInt(k.split('-')[1]))
          return (
            <button key={`${k}-${i}`} type="button" data-mine={k.startsWith('mine')}
              aria-label={`Remove ${k.startsWith('mine') ? 'my ' : ''}${label.value}`}
              onClick={() => setCast((c) => c.filter((_, j) => j !== i))}>
              <span className="wy-chip">{label.value}{label.power && <em>{label.power}</em>}</span> <Icon name="cross" />
            </button>
          )
        }} />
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
          <NumberCards key={set + range.to} numbers={members} wide={range.to >= 1_000_000_000} card={card} />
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
  const ranges = useMemo(() => lineupRanges(set), [set])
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
              onRange(rangeForSet(s.id, range))
            }}>
            <b>{s.sample}</b>
            <small>{s.name}</small>
          </button>
        ))}
      </div>
      <div className="wy-ranges">
        <div className="wy-rail" aria-label="Number ranges">
          {ranges.map((r) => (
            <button key={`${r.from}-${r.to}`} type="button" onClick={() => onRange(r)} aria-pressed={sameRange(r, range)}>
              {rangeLabel(r)}
            </button>
          ))}
        </div>
        <button type="button" className="wy-all" disabled={!numbers.length} title={preview}
          aria-label={`Add all ${numbers.length} numbers`} onClick={() => onAdd(numbers)}>
          <Icon name="plus"/> All <b>{numbers.length.toLocaleString('en-US')}</b>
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
  const focus = useRef<Rider | null>(null)
  const [position, setPosition] = useState(0)
  const seek = (index: number) => {
    const r = townRef.current?.riders[index]
    if (!r) return
    focus.current = r
    setPosition(index)
  }
  const [edges, setEdges] = useState<{ side: 'left' | 'right'; items: number[]; more: number }[]>([])
  const [board, setBoard] = useState<{ label: ReturnType<typeof numberLabel>; best: number; rank: number }[]>([])

  useEffect(() => {
    const el = canvas.current
    const g = el?.getContext('2d')
    if (!el || !g) return
    let raf = 0
    let alive = true
    let town: Town | null = null
    let feet: number[] = []
    let deck = 1.25
    let acc = 0
    let drift = 0
    let last = performance.now()
    let view = { scale: 10, ox: 0, oy: 0 }
    let cam: Camera | null = null
    let airflow = 0
    let lastBoard = 0
    let holder = -1
    let popped = 0

    const toWorld = (e: PointerEvent) => {
      const r = el.getBoundingClientRect()
      return { x: (e.clientX - r.left - view.ox) / view.scale, y: (view.oy - (e.clientY - r.top)) / view.scale }
    }
    const down = (e: PointerEvent) => {
      wake()
      if (!town || holder !== -1) return
      const p = toWorld(e)
      const r = town.riderAt(p.x, p.y)
      if (r) {
        focus.current = r
        setPosition(r.index)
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
      const dt = Math.min(0.1, Math.max(0, (now - last) / 1000))
      if (focus.current) town.lookAt(focus.current.cur.x)
      acc += dt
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
      const nearby = town.active
      const poses = nearby.map(pose)
      const outlines = nearby.map((r, i) => riderBounds(r, poses[i]))

      // Frame the pack or the last character selected.
      const w = el.clientWidth
      const h = el.clientHeight
      const dpr = Math.min(2, window.devicePixelRatio || 1)
      if (el.width !== Math.round(w * dpr) || el.height !== Math.round(h * dpr)) {
        el.width = Math.round(w * dpr)
        el.height = Math.round(h * dpr)
      }
      if (!w || !h) {
        raf = requestAnimationFrame(frame)
        return
      }
      // Keep the road clear under the controls. Hold the view steady
      // while a finger is in contact, then follow the released character.
      const street = Math.min(h * 0.27, Math.max(82, Math.min(148, Math.min(w, h) * 0.16)))
      const fi = focus.current ? nearby.indexOf(focus.current) : -1
      if (!cam || holder === -1) {
        const target = framing(outlines, fi, w, h - street)
        if (h < 500) target.top *= town.long ? 1.27 : 1.12
        // A scrub across thousands of riders should land immediately.
        if (town.long && cam && Math.abs(cam.x - target.x) > 65) cam = null
        cam = follow(cam, target, dt)
      }
      const scale = Math.min(w / cam.w, (h - street) / cam.top)
      const ox = w / 2 - cam.x * scale
      const oy = h - street
      view = { scale, ox, oy }
      ;(window as unknown as { __windyView?: typeof view }).__windyView = view
      const x0 = (0 - ox) / scale
      const x1 = (w - ox) / scale

      g.setTransform(dpr, 0, 0, dpr, 0, 0)
      const breeze = town.windAt(cam.x)
      drift += breeze * dt
      airflow = Math.max(0, Math.min(1, airflow + dt * (breeze > 0 ? 2.4 : -1.65)))
      drawSky(g, w, oy, cam.x, drift)
      drawAir(g, w, oy, cam.x, drift, breeze, airflow)
      g.setTransform(scale * dpr, 0, 0, -scale * dpr, ox * dpr, oy * dpr)
      drawTown(g, town, x0, x1, scale, street / scale, deck)
      for (let i = 0; i < outlines.length; i++) {
        const b = outlines[i]
        if (b.right < x0 || b.left > x1) continue
        shadow(g, town, b, feet[nearby[i].index] * Math.max(0.12, Math.cos(poses[i].a)))
      }
      nearby.forEach((r, i) => {
        const p = poses[i]
        if (outlines[i].right < x0 - 3 || outlines[i].left > x1 + 3) return
        const s = r.geo.scale
        g.save()
        g.translate(p.x, p.y)
        g.rotate(p.a)
        g.scale(s, s)
        const lift = r.c.look.arms === 'short' ? Math.min(1, Math.max(0, r.rb.linvel().y / 12)) : 0
        drawCharacter(g, r.c, r.geo, scale * s, p.a, lift)
        g.restore()
      })
      // Keep each number upright, including over a hat or another rider.
      g.setTransform(dpr, 0, 0, dpr, 0, 0)
      g.textAlign = 'center'
      g.lineJoin = 'round'
      g.strokeStyle = 'rgba(255,255,255,.89)'
      g.fillStyle = '#10233c'
      const labels: { x: number; y: number; w: number; h: number }[] = []
      nearby.forEach((r, i) => {
        const s = r.geo.scale
        const { hi: top, left: lo, right: hi } = outlines[i]
        const sx = ox + ((lo + hi) / 2) * scale
        if (sx < -80 || sx > w + 80) return
        // About a block and a half tall, as in the show (so a giant shrunk to fit gets a smaller one).
        const size = Math.max(15, Math.min(44, 1.5 * s * scale))
        const bob = Math.sin(now / 420 + r.index * 1.7) * size * 0.06
        const hat = r.c.look.hat
        const lift = hat === 'none' ? 0 : (hat === 'party' ? 1.5 : 0.84) * featureUnit(r.c.shape) * s * scale
        let sy = oy - top * scale - size * 0.4 - lift + bob
        const { value, power } = numberLabel(r.c.n)
        const sub = power ? Math.max(12, Math.round(size * 0.68)) : 0
        const mainFont = `900 ${Math.round(size)}px Nunito, system-ui, sans-serif`
        const subFont = `900 ${sub}px Nunito, system-ui, sans-serif`
        g.font = mainFont
        const valueWidth = g.measureText(value).width
        if (sub) g.font = subFont
        const width = Math.min(Math.max(valueWidth, sub ? g.measureText(power).width : 0),
          w * 0.38, Math.max(64, (hi - lo) * scale * (power ? 0.94 : 1.36)))
        const height = size + (sub ? sub + 2 : 0)
        for (const a of labels) {
          if (Math.abs(a.x - sx) < (a.w + width) / 2 + 2 && sy > a.y - a.h && sy - height < a.y) sy = a.y - a.h
        }
        labels.push({ x: sx, y: sy, w: width, h: height })
        g.lineWidth = Math.max(2.6, size * 0.15)
        if (sub) {
          g.fillStyle = '#075797'
          g.strokeText(power, sx, sy, width)
          g.fillText(power, sx, sy, width)
          sy -= sub + 2
        }
        g.font = mainFont
        g.fillStyle = '#10233c'
        g.strokeText(value, sx, sy, width)
        g.fillText(value, sx, sy, width)
      })
      blowing(breeze)
      if (now - lastBoard > 180) {
        lastBoard = now
        // Use fixed touch targets outside the action. Recompute along with
        // the scoreboard instead of sorting offscreen riders at frame rate.
        const limit = town.long || h <= 490 || w < 480 ? 1 : Math.min(4, Math.max(2, Math.floor((h - 390) / 90)))
        const riders = town.riders
        const long = town.long
        const order = poses.map((_, i) => i).sort((i, j) => poses[i].x - poses[j].x)
        setEdges((['left', 'right'] as const).map(side => {
          const off = side === 'left' ? order.filter(i => outlines[i].right < x0).reverse() : order.filter(i => outlines[i].left > x1)
          const items = off.slice(0, limit).map(i => nearby[i].index)
          let count = off.length
          if (long) {
            let closest: Rider | undefined
            for (const r of riders) {
              if (r.active || (side === 'left' ? r.cur.x >= x0 : r.cur.x <= x1)) continue
              count++
              if (!items.length && (!closest || Math.abs(r.cur.x - x0) < Math.abs(closest.cur.x - x0))) closest = r
            }
            if (closest) items.push(closest.index)
          }
          return { side, items, more: count - items.length }
        }))
        // The top five, plus whoever the camera is following.
        const all = [...town.riders].sort((a, b) => Math.floor(b.best) - Math.floor(a.best))
        const top = all.slice(0, town.long ? 1 : 5)
        const f = focus.current
        if (!town.long && f && !top.includes(f)) top.push(f)
        const scores = top.map(r => ({ label: numberLabel(r.c.n), best: Math.floor(r.best), rank: all.indexOf(r) + 1 }))
        const wide = scores.some(b => b.label.value.length > 8)
        setBoard(wide ? scores.slice(0, Math.max(1, Math.floor((w - 160) / 190))) : scores)
      }
      raf = requestAnimationFrame(frame)
    }

    void initPhysics().then(() => {
      if (!alive) return
      town = new Town(cast)
      if (town.long) focus.current = town.riders[0]
      // Designer legs are decorative and can extend beyond the collider.
      // Reserve room for the longest pair so the ledge stays level as we pan.
      feet = town.riders.map(({ c, geo }) => {
        const leg = c.look.legs === 'long' ? 0.88 : c.look.legs === 'short' ? 0.49 : 0.1
        return featureUnit(c.shape) * geo.scale * leg
      })
      deck = Math.max(1.25, Math.max(...feet) + 0.58)
      town.setWind(settings.current.windOn)
      town.setGravity(settings.current.gravity)
      townRef.current = town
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
      focus.current = null
      town?.dispose()
      ;(window as unknown as { __windy?: unknown }).__windy = undefined
    }
  }, [cast])

  // For a test harness to read.
  useEffect(() => {
    ;(window as unknown as { __windy?: () => Town | null }).__windy = () => townRef.current
  }, [])

  function gust(button: HTMLButtonElement) {
    wake()
    townRef.current?.gust()
    if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      button.querySelector('svg')?.animate([
        { transform: 'translateX(-14%) scale(.85)' },
        { transform: 'translateX(14%) scale(1.16)', offset: 0.35 },
        { transform: 'translateX(0) scale(1)' },
      ], { duration: 410, easing: 'ease-out' })
    }
    whoosh(0.6)
  }
  return (
    <main className="wy wy-town" data-long={cast.length > 200}>
      <canvas ref={canvas} className="wy-stage" aria-label="Windy town" />
      <div className="wy-nav">
        <button type="button" onClick={onHome} className="wy-icon" aria-label="Home"><Icon name="back" /></button>
        <button type="button" onClick={onLineup} className="wy-icon" aria-label="Change the lineup"><Icon name="people" /></button>
      </div>
      {cast.length > 200 && <SequenceBar index={position} length={cast.length} onSeek={seek}
        caption={numberLabel(cast[position].n).full} />}
      {board.length > 0 && <div className="wy-board" aria-label="Distance in blocks">
        {board.map((b, i) => (
          <div key={`${b.label.value}-${i}`} title={b.label.full}>
            {i === 0 ? <Icon name="crown" /> : i === 5 && <span>{b.rank}.</span>}
            <b>{b.label.value}{b.label.power && <em>{b.label.power}</em>}</b>
            <small>{b.best} {b.best === 1 ? 'block' : 'blocks'}</small>
          </div>
        ))}
      </div>}
      {edges.map(({ side, items, more }) => items.length > 0 && (
        <div className={`wy-edge wy-${side}`} key={side}>
          {items.map(i => {
            const { value: n, power } = numberLabel(cast[i].n)
            return (
              <button key={i} type="button" aria-label={`Follow ${n} to the ${side}`}
                onClick={() => seek(i)}>
                <Icon name="back" />
                <div className="wy-neighbor" data-digits={n.length > 10 ? 'many' : undefined}>
                  <b>{n}</b>{power && <em>{power}</em>}
                </div>
                {items.length === 1 && more > 0 && <small>+{more}</small>}
              </button>
            )
          })}
          {items.length > 1 && more > 0 && <span>+{more}</span>}
        </div>
      ))}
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
          onPointerDown={e => gust(e.currentTarget)} onClick={e => { if (e.detail === 0) gust(e.currentTarget) }}>
          <Icon name="wind" />
          Gust!
        </button>
      )}
    </main>
  )
}

export default App
