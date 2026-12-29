import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { OPERATOR_CLIP, playClips, type GameProps } from '@renderblocks/kernel'
import { fromDesign, type Design, type Look } from '@renderblocks/designer/look'
import { drawState, fit, lookFrom, standing, type LookFor } from './draw'
import { LAND_MS, theater } from './stage'
import { PowersSound } from './sound'
import './powers.css'
import { fmt, maxE, MAX_BASE, MIN_BASE, MIN_E, partWay, power, sentence, shown, start, stepOf, written, type Phase, type Says, type State, type Step } from './rules'
import { clipsOf, quickClips } from './voice'

/** His Designer looks, by number (from the shared "designs" record), as Sneeze² reads them. */
function looksFrom(raw: string | null): Map<string, Look> {
  const out = new Map<string, Look>()
  try {
    for (const d of Object.values(JSON.parse(raw ?? '{}') as Record<string, Design>)) {
      const x = fromDesign(d)
      if (x) out.set(x.n.toString(), x.look)
    }
  } catch {
    /* no designs */
  }
  return out
}

// --- Sound --------------------------------------------------------------------------------------------

function say(player: PowersSound | null, tokens: Says) {
  const clips = tokens.flatMap(t => typeof t === 'string' ? [OPERATOR_CLIP[t]] : (player ? quickClips(t) : clipsOf(t)))
  if (player) player.speak(clips)
  else playClips(clips)
}

// --- Time ---------------------------------------------------------------------------------------------

/** The zoom is slow enough to follow the cube all the way down to a block. */
const ZOOM_MS = 1500
/** Each copy takes this long to come out, unless there are so many that all of them together would take too long. */
const COPY_MS = 450
const GROW_MS = 2400
const FLASH_MS = LAND_MS
const durationOf = (p: Phase) => (p.kind === 'zoom' ? ZOOM_MS : Math.min(GROW_MS, COPY_MS * (p.from.n - 1)))
const ease = (t: number) => t * t * (3 - 2 * t)
/** The time now, ms (for what happens on a tap, never while drawing the page). */
const clock = () => performance.now()

// --- A picture of a power, standing still (the cards) ------------------------------------------------

function Portrait({ s, lookFor }: { s: State; lookFor: LookFor }) {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const el = ref.current
    const g = el?.getContext('2d')
    if (!el || !g) return
    // Drawn when it first has a size, and again whenever that changes (the tablet turned).
    const ro = new ResizeObserver(() => {
      const dpr = Math.min(2, window.devicePixelRatio || 1)
      const [w, h] = [el.clientWidth, el.clientHeight]
      if (!w || !h) return
      el.width = Math.round(w * dpr)
      el.height = Math.round(h * dpr)
      drawState(g, s, fit(g, s.n, w, h, dpr), lookFor)
    })
    ro.observe(el)
    return () => ro.disconnect()
  }, [s, lookFor])
  return <canvas ref={ref} className="w-full h-full" />
}

// --- Choosing n ---------------------------------------------------------------------------------------

/** The cards: 2 to 12, each as its cube. */
const CARDS: State[] = Array.from({ length: 11 }, (_, i) => ({ n: i + 2, e: 3, cube: true }))

/** Any n, typed (as Sneeze²'s keypad takes any square). */
function Keypad({ onDone }: { onDone: (n: number | null) => void }) {
  const [typed, setTyped] = useState('')
  const n = Number(typed)
  const ok = typed !== '' && n >= MIN_BASE && n <= MAX_BASE
  const press = (k: string) => {
    if (k === '⌫') return setTyped((t) => t.slice(0, -1))
    if (k === '✓') return onDone(ok ? n : null)
    setTyped((t) => (t.length >= String(MAX_BASE).length ? t : t === '0' ? k : t + k))
  }
  const key = (k: string, cls = 'bg-white') => (
    <button
      key={k}
      type="button"
      data-key={k}
      disabled={k === '✓' && !ok}
      onClick={() => press(k)}
      className={`h-16 [@media(max-height:560px)]:h-11 rounded-2xl shadow text-3xl [@media(max-height:560px)]:text-2xl font-black active:scale-95 transition-transform disabled:opacity-30 ${cls}`}
    >
      {k}
    </button>
  )
  return (
    <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4 [@media(max-height:560px)]:p-1 overflow-y-auto" onClick={() => onDone(null)}>
      <div className="w-72 rounded-3xl bg-violet-50 shadow-xl p-4 [@media(max-height:560px)]:p-2 flex flex-col gap-3 [@media(max-height:560px)]:gap-1.5" onClick={(e) => e.stopPropagation()}>
        <div className="h-16 [@media(max-height:560px)]:h-11 rounded-2xl bg-white shadow-inner flex items-center justify-center text-4xl font-black tabular-nums text-slate-800">
          {typed || <span className="text-slate-300">n</span>}
        </div>
        <div className="h-5 text-center text-sm font-bold text-slate-500 tabular-nums">{ok ? `${n}, ${fmt(power(n, 2))}, ${fmt(power(n, 3))} …` : `${MIN_BASE} to ${MAX_BASE}`}</div>
        <div className="grid grid-cols-3 gap-2 [@media(max-height:560px)]:gap-1.5">
          {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((k) => key(k))}
          {key('⌫', 'bg-slate-200')}
          {key('0')}
          {key('✓', 'bg-emerald-500 text-white')}
        </div>
      </div>
    </div>
  )
}

function Choose({ last, lookFor, onPick, onExit }: { last: number | null; lookFor: LookFor; onPick: (n: number) => void; onExit: () => void }) {
  const [keypad, setKeypad] = useState(false)
  return (
    <div className="pw-select h-dvh flex flex-col text-slate-900 select-none">
      <div className="flex items-center gap-2 p-2">
        <button type="button" onClick={onExit} className="w-12 h-12 rounded-full bg-white shadow text-2xl font-bold shrink-0" aria-label="Home">
          ←
        </button>
        <div className="flex-1 text-center text-2xl font-black text-slate-700">Powers</div>
        <div className="w-12 shrink-0" />
      </div>
      <div className="flex-1 min-h-0 overflow-y-auto px-3 pb-6">
        <div className="grid grid-cols-[repeat(auto-fill,minmax(9rem,1fr))] gap-3">
          {CARDS.map(({ n }, i) => (
            <button
              key={n}
              type="button"
              data-base={n}
              onClick={() => onPick(n)}
              className={`relative h-48 rounded-2xl shadow p-2 flex flex-col items-center bg-white text-slate-700 active:scale-95 transition-transform ${n === last ? 'ring-4 ring-yellow-400' : ''}`}
            >
              <div className="flex-1 w-full min-h-0">
                <Portrait s={CARDS[i]} lookFor={lookFor} />
              </div>
              <span className="text-2xl font-black tabular-nums leading-tight">{n}</span>
              <span className="text-xs font-bold tabular-nums text-slate-400 leading-none h-4 whitespace-nowrap">
                {n}, {fmt(power(n, 2))}, {fmt(power(n, 3))} …
              </span>
            </button>
          ))}
        </div>
        <div className="pt-4">
          <button type="button" data-keypad onClick={() => setKeypad(true)} className="h-14 px-5 rounded-2xl bg-white shadow font-black text-lg text-violet-700 active:scale-95 transition-transform">
            any number 🔢
          </button>
        </div>
      </div>
      {keypad && (
        <Keypad
          onDone={(n) => {
            setKeypad(false)
            if (n !== null) onPick(n)
          }}
        />
      )}
    </div>
  )
}

// --- Playing ------------------------------------------------------------------------------------------

/**
 * A font size for one line of `chars` characters: `most`, or as much smaller
 * as it takes for the whole line to fit across the screen between the round
 * buttons (the numbers reach thirty-six digits).
 */
const fitted = (chars: number, most: string) => `max(10px, min(${most}, calc((100vw - 10rem) / ${(chars * 0.6).toFixed(1)})))`


/** The ladder: every power of n it can reach, in threes (a column, a square and a cube to each zoom). */
const Ladder = memo(function Ladder({ n, e, onSay }: { n: number; e: number; onSay: (e: number) => void }) {
  const here = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    here.current?.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'smooth' })
  }, [e])
  const rungs = useMemo(
    () =>
      Array.from({ length: maxE(n) - MIN_E + 1 }, (_, i) => {
        const r = MIN_E + i
        const v = shown(power(n, r))
        return { r, name: written(n, r), value: v.length > 11 ? `${v.length > 15 ? v.slice(0, 5) : v.slice(0, 9)}…` : v }
      }),
    [n],
  )
  return (
    <div className="w-full overflow-x-auto [scrollbar-width:none]" aria-label="Powers">
      <div className="flex items-stretch w-max mx-auto px-3 gap-1">
        {rungs.map(({ r, name, value }) => (
          <button
            key={r}
            ref={r === e ? here : undefined}
            type="button"
            data-rung={r}
            onClick={() => onSay(r)}
            // A gap before each single block: the three after it are built out of it.
            className={`shrink-0 h-12 [@media(max-height:480px)]:h-9 min-w-12 px-2 rounded-xl flex flex-col items-center justify-center leading-none tabular-nums transition-colors ${((r % 3) + 3) % 3 === 0 ? 'ml-2' : ''} ${
              r === e ? 'bg-violet-600 text-white shadow' : 'bg-white/70 text-slate-500'
            }`}
          >
            <span className="font-black text-base">{name}</span>
            <span className={`font-bold text-[10px] [@media(max-height:480px)]:hidden ${r === e ? 'text-violet-100' : 'text-slate-400'}`}>{value}</span>
          </button>
        ))}
      </div>
    </div>
  )
})

function Play({ n, lookFor, onBack, storage }: { n: number; lookFor: LookFor; onBack: () => void; storage: GameProps['services']['storage'] }) {
  const [effects, setEffects] = useState(() => storage.get('effects') !== 'off')
  const sound = useRef<PowersSound | null>(null)
  const arena = useRef<HTMLDivElement>(null)
  const paint = useMemo(() => theater(), [])
  useEffect(() => {
    try {
      sound.current = new PowersSound()
    } catch {
      // An older WebView may only support the shared speech player.
    }
    const visibility = () => {
      if (document.hidden) sound.current?.hide()
    }
    document.addEventListener('visibilitychange', visibility)
    return () => {
      document.removeEventListener('visibilitychange', visibility)
      sound.current?.close()
      sound.current = null
    }
  }, [])
  useEffect(() => {
    sound.current?.setEnabled(effects)
    storage.set('effects', effects ? 'on' : 'off')
  }, [storage, effects])
  const [s, setS] = useState<State>(() => start(n))
  const [busy, setBusy] = useState(false)
  // The sentence the last step made, and the copies counted as they come.
  const [said, setSaid] = useState<Says | null>(null)
  const [counting, setCounting] = useState<Says | null>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const tag = useRef<HTMLDivElement>(null)
  const live = useRef({ s, lookFor, anim: null as { step: Step; i: number; t0: number; stood: number } | null, flash: -FLASH_MS, raf: 0, lastPop: 0, tick: (() => {}) as (now: number) => void })
  useEffect(() => {
    live.current.lookFor = lookFor
  }, [lookFor])

  const draw = useCallback((now: number) => {
    const el = canvas.current
    const field = arena.current
    if (!el || !field) return
    const L = live.current
    const a = L.anim
    const phase = a?.step.phases[a.i]
    const t = a && phase ? Math.max(0, Math.min(1, (now - a.t0) / durationOf(phase))) : 0
    const y = paint(el, field, L.s, L.lookFor, phase, phase?.kind === 'zoom' ? ease(t) : t, now - L.flash)
    const label = tag.current
    if (!label) return
    const hat = L.lookFor(power(n, L.s.e)).hat !== 'none'
    const top = y - label.offsetHeight - (hat ? 28 : 6)
    const changing = phase && phase.kind !== 'zoom'
    label.style.opacity = changing || label.dataset.e !== String(L.s.e) || top < -4 ? '0' : '1'
    label.style.transform = 'translate(-50%, ' + Math.max(0, top) + 'px)'
  }, [n, paint])

  // One loop while something moves; still otherwise.
  useEffect(() => {
    const L = live.current
    function tick(now: number) {
      const a = L.anim
      if (a) {
        let phase = a.step.phases[a.i]
        if (now - a.t0 >= durationOf(phase)) {
          a.i++
          a.t0 = now
          a.stood = 0
          phase = a.step.phases[a.i]
        }
        if (!phase) {
          // Done: it is its new number.
          L.anim = null
          L.s = a.step.to
          L.flash = now
          setS(a.step.to)
          setSaid(a.step.says)
          setCounting(null)
          setBusy(false)
          sound.current?.finish(a.step.to)
          say(sound.current, [a.step.answer])
        } else if (phase.kind !== 'zoom') {
          const stood = standing(phase, Math.min(1, (now - a.t0) / durationOf(phase)))
          if (stood !== a.stood) {
            a.stood = stood
            setCounting(partWay(phase, stood))
            // (A hundred copies in two seconds: not a pop for each.)
            if (now - L.lastPop > 70) {
              L.lastPop = now
              sound.current?.copy(phase, stood)
            }
          }
        }
      }
      draw(now)
      L.raf = L.anim || now - L.flash < FLASH_MS ? requestAnimationFrame(tick) : 0
    }
    L.tick = tick
    const el = canvas.current
    const ro = new ResizeObserver(() => draw(clock()))
    if (el) ro.observe(el)
    if (arena.current) ro.observe(arena.current)
    return () => {
      ro.disconnect()
      cancelAnimationFrame(L.raf)
      L.raf = 0
    }
  }, [draw])
  // (Also when the number has changed: the label has its new words, and is put in its place.)
  useEffect(() => {
    draw(clock())
  }, [draw, lookFor, s])

  const press = (op: '×' | '÷') => {
    if (busy) return
    const step = stepOf(s, op)
    if (!step) return
    live.current.anim = { step, i: 0, t0: clock(), stood: 0 }
    sound.current?.begin(step.phases[0])
    setBusy(true)
    setSaid(null)
    if (!live.current.raf) live.current.raf = requestAnimationFrame(live.current.tick)
  }
  const again = () => {
    live.current.anim = null
    live.current.flash = -FLASH_MS
    sound.current?.reset()
    live.current.s = start(n)
    setS(start(n))
    setBusy(false)
    setSaid(null)
    setCounting(null)
    draw(clock())
  }
  const sayRung = useCallback((e: number) => {
    say(sound.current, [power(n, e)])
  }, [n])

  const value = power(n, s.e)
  // Below one, the decimal is the figure, and the fraction comes after it, fainter.
  const below = value.den > 1n
  const now = `${written(n, s.e)} = ${shown(value)}${below ? ` = ${fmt(value)}` : ''}`
  // The line under it: the copies as they come, then the sentence the step made.
  const line = counting ?? said
  const can = { '×': s.e < maxE(n), '÷': s.e > MIN_E }
  const opButton = (op: '×' | '÷', colour: string) => (
    <button
      type="button"
      data-op={op}
      disabled={busy || !can[op]}
      onClick={() => press(op)}
      className={`h-20 [@media(max-height:480px)]:h-14 min-w-32 px-6 rounded-3xl text-white shadow-lg font-black tabular-nums text-4xl [@media(max-height:480px)]:text-3xl active:scale-95 transition-transform disabled:bg-slate-300 disabled:text-slate-400 disabled:shadow-none ${colour}`}
      aria-label={op === '×' ? `Times ${n}` : `Divided by ${n}`}
    >
      {op} {n}
    </button>
  )

  return (
    <div className="pw-stage h-dvh w-full flex flex-col overflow-hidden select-none text-slate-900">
      <canvas ref={canvas} aria-hidden="true" />
      <div className="flex items-start gap-2 p-2">
        <button type="button" onClick={onBack} className="w-12 h-12 rounded-full bg-white/90 shadow text-2xl font-bold shrink-0" aria-label="Back">
          ←
        </button>
        {/* What it is now: the power, and the number. A tap says it. */}
        <div className="flex-1 min-w-0 flex flex-col items-center gap-1">
          <button
            type="button"
            data-now
            data-long-decimal={below && now.length > 24 ? true : undefined}
            onClick={() => sayRung(s.e)}
            className="max-w-full px-4 h-14 [@media(max-height:480px)]:h-10 rounded-2xl bg-white/90 shadow font-black tabular-nums text-slate-800 whitespace-nowrap overflow-hidden text-ellipsis active:scale-95 transition-transform"
            style={{ fontSize: fitted(now.length, 'min(2.25rem, 5.5dvh)') }}
            aria-label="Say the number"
          >
            <span className="text-violet-600">{written(n, s.e)}</span> = {shown(value)}
            {below && <span className="text-slate-400" data-fraction> = {fmt(value)}</span>}
          </button>
          {/* One line under it: the copies counted as they come (2 × 8 = 16), then the sum the step made (8 × 2 = 16). A tap says the sum. */}
          <div className="h-10 [@media(max-height:480px)]:h-8 [@media(max-height:480px)]:scale-90 max-w-full flex items-center">
            {line && (
              <button
                type="button"
                data-said={counting ? undefined : ''}
                data-counting={counting ? '' : undefined}
                disabled={!!counting}
                onClick={() => { if (said) say(sound.current, said) }}
                className={`max-w-full h-10 px-3 rounded-xl shadow-sm font-black tabular-nums whitespace-nowrap overflow-hidden text-ellipsis ${counting ? 'bg-white/70 text-violet-600' : 'bg-white/90 text-slate-700 active:scale-95 transition-transform'}`}
                style={{ fontSize: fitted(sentence(line).length, '1.125rem') }}
                aria-label="The sum"
              >
                {sentence(line)}
              </button>
            )}
          </div>
        </div>
        <button type="button" onClick={again} className="w-12 h-12 rounded-full bg-white/90 shadow text-2xl font-bold shrink-0" aria-label="Start again">
          ↺
        </button>
      </div>

      {/* A tap on the shape is × n too. */}
      <div className="flex-1 min-h-0 relative" ref={arena} onClick={() => press('×')}>
        {/* The label the shape wears, as a Numberblock wears its number: its power, and the number under it. Put in its place as the shape is drawn. */}
        <div
          ref={tag}
          data-tag
          data-e={s.e}
          className="absolute left-1/2 top-0 opacity-0 pointer-events-none px-2.5 py-1 rounded-xl bg-white/90 shadow-sm flex flex-col items-center gap-0.5 leading-none font-black tabular-nums whitespace-nowrap transition-opacity duration-150"
        >
          <span className="text-violet-600 text-xl leading-none">{written(n, s.e)}</span>
          <span className="text-slate-800 leading-none" style={{ fontSize: `max(11px, min(1.5rem, calc((100vw - 2rem) / ${(shown(value).length * 0.6).toFixed(1)})))` }}>
            {shown(value)}
          </span>
        </div>
      </div>

      <div className="flex flex-col items-center gap-2 pb-3 pt-1">
        <Ladder n={n} e={s.e} onSay={sayRung} />
        <div className="pw-ops flex items-center justify-center gap-4">
          <button className="pw-sound" aria-label="Music and effects" aria-pressed={effects}
            onClick={() => setEffects(!effects)}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M3 9h4l5-4v14l-5-4H3z" fill="currentColor" />
              <path d={effects ? 'M16 8q4 4 0 8M19 5q7 7 0 14' : 'M16 9l6 6m0-6-6 6'} />
            </svg>
          </button>
          {opButton('÷', 'bg-sky-500')}
          {opButton('×', 'bg-violet-600')}
        </div>
      </div>
    </div>
  )
}

// --- The tile -----------------------------------------------------------------------------------------

/**
 * Powers (Lan, Dec 18 2026): pick a number n, and from one block times it by
 * n again and again. A column grows out of the block, a square out of the
 * column, a cube out of the square; then the view zooms back until the cube
 * is the block, and it all happens again. ÷ n undoes each step, and goes on
 * below one. One operation at a time, and the shapes show what it does (as
 * in Sneeze²), with the Designer's Numberblocks.
 *
 * It is something to explore and watch: nothing is asked, nothing is marked,
 * and nothing goes to the progress log.
 */
function App({ services }: GameProps) {
  const { storage } = services
  const lookFor = useMemo(() => lookFrom(looksFrom(services.shared.get('designs'))), [services])
  const [last, setLast] = useState<number | null>(() => {
    const n = Number(storage.get('base'))
    return Number.isInteger(n) && n >= MIN_BASE && n <= MAX_BASE ? n : null
  })
  const [playing, setPlaying] = useState<number | null>(null)
  // The back button leaves a number for the page of numbers, and that page for home.
  useEffect(() => services.onBack(() => (playing !== null ? (setPlaying(null), true) : false)), [services, playing])
  if (playing !== null) return <Play storage={storage} n={playing} lookFor={lookFor} onBack={() => setPlaying(null)} />
  return (
    <Choose
      last={last}
      lookFor={lookFor}
      onExit={services.exitToHome}
      onPick={(n) => {
        storage.set('base', String(n))
        setLast(n)
        setPlaying(n)
      }}
    />
  )
}

export default App
