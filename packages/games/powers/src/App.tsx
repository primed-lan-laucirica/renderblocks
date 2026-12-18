import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { MIN_INTENTIONAL_MS, numberToClips, OPERATOR_CLIP, playClips, type GameProps } from '@renderblocks/kernel'
import { fromDesign, type Design, type Look } from '@renderblocks/designer/look'
import { drawFlash, drawPhase, drawState, fit, lookFrom, standing, type LookFor } from './draw'
import { decimal, fmt, madeOf, maxE, MAX_BASE, MIN_BASE, MIN_E, options, partWay, power, same, sentence, start, stepOf, written, type Phase, type Says, type State, type Step, type Value } from './rules'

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

const sfx = new Map<string, HTMLAudioElement>()
function play(name: 'pop' | 'whoosh' | 'correct' | 'wrong', volume = 0.6) {
  const src = `/games/shared/sfx/${name}.mp3`
  let a = sfx.get(src)
  if (!a) sfx.set(src, (a = new Audio(src)))
  a.volume = volume
  a.currentTime = 0
  void a.play().catch(() => {})
}

/**
 * A number in the number voice. A fraction is said as its decimal where that
 * ends (1/8: "zero point one two five"), else as the division it is (1/3:
 * "one divided by three"): the voice has no "third" or "eighth" yet.
 */
function clipsOf(v: Value): string[] {
  if (v.den === 1n) return numberToClips(v.num)
  const d = decimal(v)
  if (d?.exact) return numberToClips(Number(v.num) / Number(v.den), d.text.split('.')[1].length)
  return [...numberToClips(v.num), OPERATOR_CLIP['÷'], ...numberToClips(v.den)]
}
const say = (s: Says) => playClips(s.flatMap((t) => (typeof t === 'string' ? (OPERATOR_CLIP[t] ? [OPERATOR_CLIP[t]] : []) : clipsOf(t))))

// --- Time ---------------------------------------------------------------------------------------------

/** The zoom is slow enough to follow the cube all the way down to a block. */
const ZOOM_MS = 1500
/** Each copy takes this long to come out, unless there are so many that all of them together would take too long. */
const COPY_MS = 450
const GROW_MS = 2400
const FLASH_MS = 420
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
    const dpr = Math.min(2, window.devicePixelRatio || 1)
    const [w, h] = [el.clientWidth, el.clientHeight]
    el.width = Math.round(w * dpr)
    el.height = Math.round(h * dpr)
    drawState(g, s, fit(g, s.n, w, h, dpr), lookFor)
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

function Choose({ last, guess, lookFor, onGuess, onPick, onExit }: { last: number | null; guess: boolean; lookFor: LookFor; onGuess: (on: boolean) => void; onPick: (n: number) => void; onExit: () => void }) {
  const [keypad, setKeypad] = useState(false)
  return (
    <div className="h-dvh flex flex-col bg-gradient-to-b from-violet-100 to-fuchsia-50 text-slate-900 select-none">
      <div className="flex items-center gap-2 p-2">
        <button type="button" onClick={onExit} className="w-12 h-12 rounded-full bg-white shadow text-2xl font-bold shrink-0" aria-label="Home">
          ←
        </button>
        <div className="flex-1 text-center text-2xl font-black text-slate-700">Powers</div>
        <div className="w-12 shrink-0" />
      </div>
      <div className="px-3 pb-2 flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => onGuess(!guess)}
          className={`h-14 px-4 rounded-2xl shadow font-black text-lg ${guess ? 'bg-sky-500 text-white' : 'bg-white text-slate-500'}`}
          aria-label={guess ? 'Guess first: on' : 'Guess first: off'}
        >
          🤔 = ? {guess ? 'On' : 'Off'}
        </button>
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

interface Asking {
  step: Step
  options: Value[]
  out: string[]
  at: number
}

/** The ladder: every power of n it can reach, in threes (a column, a square and a cube to each zoom). */
function Ladder({ n, e, onSay }: { n: number; e: number; onSay: (e: number) => void }) {
  const here = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    here.current?.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'smooth' })
  }, [e])
  const rungs = useMemo(() => Array.from({ length: maxE(n) - MIN_E + 1 }, (_, i) => MIN_E + i), [n])
  return (
    <div className="w-full overflow-x-auto [scrollbar-width:none]" aria-label="Powers">
      <div className="flex items-stretch w-max mx-auto px-3 gap-1">
        {rungs.map((r) => {
          const v = fmt(power(n, r))
          return (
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
              <span className="font-black text-base">{written(n, r)}</span>
              <span className={`font-bold text-[10px] [@media(max-height:480px)]:hidden ${r === e ? 'text-violet-100' : 'text-slate-400'}`}>{v.length > 11 ? `${v.length > 15 ? v.slice(0, 5) : v.slice(0, 9)}…` : v}</span>
            </button>
          )
        })}
      </div>
    </div>
  )
}

function Play({ n, guess, lookFor, onGuess, onBack }: { n: number; guess: boolean; lookFor: LookFor; onGuess: (item: string, ok: boolean, ms: number) => void; onBack: () => void }) {
  const [s, setS] = useState<State>(() => start(n))
  const [busy, setBusy] = useState(false)
  // The sentence the last step made (✓: guessed right first time), and the copies counted as they come.
  const [said, setSaid] = useState<{ says: Says; right: boolean } | null>(null)
  const [counting, setCounting] = useState<Says | null>(null)
  const [asking, setAsking] = useState<Asking | null>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const live = useRef({ s, lookFor, anim: null as { step: Step; i: number; t0: number; stood: number; right: boolean } | null, flash: 0, raf: 0, lastPop: 0, tick: (() => {}) as (now: number) => void })
  useEffect(() => {
    live.current.lookFor = lookFor
  }, [lookFor])

  const draw = useCallback((now: number) => {
    const el = canvas.current
    const g = el?.getContext('2d')
    if (!el || !g) return
    const L = live.current
    const dpr = Math.min(2, window.devicePixelRatio || 1)
    const [w, h] = [el.clientWidth, el.clientHeight]
    if (el.width !== Math.round(w * dpr) || el.height !== Math.round(h * dpr)) {
      el.width = Math.round(w * dpr)
      el.height = Math.round(h * dpr)
    }
    g.setTransform(1, 0, 0, 1, 0, 0)
    g.clearRect(0, 0, el.width, el.height)
    const px = fit(g, n, w, h, dpr)
    const a = L.anim
    if (a) {
      const phase = a.step.phases[a.i]
      const t = Math.min(1, (now - a.t0) / durationOf(phase))
      // The zoom eases in and out; the copies come at a steady pace, to be counted.
      drawPhase(g, phase, phase.kind === 'zoom' ? ease(t) : t, px, L.lookFor)
    } else {
      drawState(g, L.s, px, L.lookFor)
      drawFlash(g, L.s, px, 0.7 * (1 - (now - L.flash) / FLASH_MS))
    }
  }, [n])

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
          if (phase?.kind === 'zoom') play('whoosh', 0.5)
        }
        if (!phase) {
          // Done: it is its new number.
          L.anim = null
          L.s = a.step.to
          L.flash = now
          setS(a.step.to)
          setSaid({ says: a.step.says, right: a.right })
          setCounting(null)
          setBusy(false)
          playClips(clipsOf(a.step.answer))
        } else if (phase.kind !== 'zoom') {
          const stood = standing(phase, Math.min(1, (now - a.t0) / durationOf(phase)))
          if (stood !== a.stood) {
            a.stood = stood
            setCounting(partWay(phase, stood))
            // (A hundred copies in two seconds: not a pop for each.)
            if (now - L.lastPop > 70) {
              L.lastPop = now
              play('pop', 0.35)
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
    return () => {
      ro.disconnect()
      cancelAnimationFrame(L.raf)
      L.raf = 0
    }
  }, [draw])
  useEffect(() => {
    draw(clock())
  }, [draw, lookFor])

  const run = (step: Step, right = false) => {
    const now = clock()
    live.current.anim = { step, i: 0, t0: now, stood: 0, right }
    if (step.phases[0].kind === 'zoom') play('whoosh', 0.5)
    setBusy(true)
    setAsking(null)
    setSaid(null)
    if (!live.current.raf) live.current.raf = requestAnimationFrame(live.current.tick)
  }
  const press = (op: '×' | '÷') => {
    if (busy || asking) return
    const step = stepOf(s, op)
    if (!step) return
    if (guess) setAsking({ step, options: options(step, s), out: [], at: clock() })
    else run(step)
  }
  // Guess first: only the right answer makes it happen; a wrong one buzzes and greys out (as in Sneeze²).
  const pick = (v: Value) => {
    if (!asking) return
    const ms = clock() - asking.at
    if (same(v, asking.step.answer)) {
      const right = asking.out.length === 0
      onGuess(asking.step.item, right, ms)
      play('correct', 0.5)
      run(asking.step, right)
    } else {
      if (asking.out.length === 0) onGuess(asking.step.item, false, ms)
      play('wrong', 0.5)
      setAsking({ ...asking, out: [...asking.out, fmt(v)] })
    }
  }
  const again = () => {
    live.current.anim = null
    live.current.s = start(n)
    setS(start(n))
    setBusy(false)
    setAsking(null)
    setSaid(null)
    setCounting(null)
    draw(clock())
  }

  const value = power(n, s.e)
  const dec = decimal(value)
  const made = madeOf(s)
  const can = { '×': !!stepOf(s, '×'), '÷': !!stepOf(s, '÷') }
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
    <div className="h-dvh w-full flex flex-col overflow-hidden select-none bg-violet-50 text-slate-900">
      <div className="flex items-start gap-2 p-2">
        <button type="button" onClick={onBack} className="w-12 h-12 rounded-full bg-white/90 shadow text-2xl font-bold shrink-0" aria-label="Back">
          ←
        </button>
        {/* What it is now: the power, and the number. A tap says it. */}
        <div className="flex-1 min-w-0 flex flex-col items-center gap-1">
          <button
            type="button"
            data-now
            onClick={() => playClips(clipsOf(value))}
            className="max-w-full px-4 h-14 [@media(max-height:480px)]:h-10 rounded-2xl bg-white/90 shadow font-black tabular-nums text-3xl sm:text-4xl [@media(max-height:480px)]:text-2xl text-slate-800 whitespace-nowrap overflow-hidden text-ellipsis active:scale-95 transition-transform"
            aria-label="Say the number"
          >
            <span className="text-violet-600">{written(n, s.e)}</span> = {fmt(value)}
            {dec && <span className="text-slate-400 text-xl sm:text-2xl"> = {dec.text}</span>}
          </button>
          {/* The copies as they come, then the sentence the step made; under it, what the shape is made of. */}
          <div className="h-10 [@media(max-height:480px)]:h-8 [@media(max-height:480px)]:scale-90 flex items-center gap-2">
            {counting ? (
              <div className="h-10 px-3 rounded-xl bg-white/70 shadow-sm font-black tabular-nums text-lg text-violet-600 whitespace-nowrap flex items-center">{sentence(counting)}</div>
            ) : (
              <>
                {said && (
                  <button type="button" data-said onClick={() => say(said.says)} className="h-10 px-3 rounded-xl bg-white/90 shadow-sm font-black tabular-nums text-lg whitespace-nowrap active:scale-95 transition-transform" aria-label="The sum">
                    <span className={said.right ? 'text-emerald-600' : 'text-slate-700'}>{sentence(said.says)}</span>
                    {said.right && ' ✓'}
                  </button>
                )}
                {made && (
                  <button type="button" data-made onClick={() => say([...made, '=', value])} className="h-10 px-3 rounded-xl bg-white/60 shadow-sm font-black tabular-nums text-lg text-slate-500 whitespace-nowrap [@media(max-width:520px)]:hidden" aria-label="What it is made of">
                    {sentence(made)}
                  </button>
                )}
              </>
            )}
          </div>
        </div>
        <button type="button" onClick={again} className="w-12 h-12 rounded-full bg-white/90 shadow text-2xl font-bold shrink-0" aria-label="Start again">
          ↺
        </button>
      </div>

      {/* A tap on the shape is × n too. */}
      <div className="flex-1 min-h-0 relative" onClick={() => press('×')}>
        <canvas ref={canvas} className="absolute inset-0 w-full h-full touch-none" />
      </div>

      <div className="flex flex-col items-center gap-2 pb-3 pt-1">
        <Ladder n={n} e={s.e} onSay={(e) => playClips(clipsOf(power(n, e)))} />
        {asking ? (
          <div className="w-max max-w-[calc(100%-1rem)] flex flex-col items-center gap-2">
            <div className="px-4 py-1 rounded-2xl bg-white/90 shadow font-black tabular-nums text-xl sm:text-2xl text-slate-700 whitespace-nowrap">{sentence(asking.step.ask)}</div>
            <div className="flex flex-wrap justify-center gap-2 sm:gap-3">
              {asking.options.map((o) => (
                <button
                  key={fmt(o)}
                  type="button"
                  data-option={fmt(o)}
                  disabled={asking.out.includes(fmt(o))}
                  onClick={() => pick(o)}
                  className="min-w-24 h-16 sm:h-20 px-3 sm:px-4 rounded-2xl bg-violet-600 text-white shadow-lg font-black tabular-nums text-2xl sm:text-3xl active:scale-95 transition-transform disabled:bg-slate-300 disabled:text-slate-400 disabled:shadow-none"
                >
                  {fmt(o)}
                </button>
              ))}
              <button type="button" onClick={() => setAsking(null)} className="w-16 h-16 sm:h-20 rounded-2xl bg-white shadow font-black text-2xl text-slate-500" aria-label="Not now">
                ✕
              </button>
            </div>
          </div>
        ) : (
          <div className="flex items-center justify-center gap-4">
            {opButton('÷', 'bg-sky-500')}
            {opButton('×', 'bg-violet-600')}
          </div>
        )}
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
 */
function App({ services }: GameProps) {
  const { storage } = services
  const lookFor = useMemo(() => lookFrom(looksFrom(services.shared.get('designs'))), [services])
  const [guess, setGuess] = useState(() => storage.get('guess') === 'on')
  const [last, setLast] = useState<number | null>(() => {
    const n = Number(storage.get('base'))
    return Number.isInteger(n) && n >= MIN_BASE && n <= MAX_BASE ? n : null
  })
  const [playing, setPlaying] = useState<{ n: number; key: number } | null>(null)
  useEffect(() => storage.set('guess', guess ? 'on' : 'off'), [storage, guess])
  // The back button leaves a number for the page of numbers, and that page for home.
  useEffect(() => services.onBack(() => (playing ? (setPlaying(null), true) : false)), [services, playing])
  // A guess is evidence for the Progress tile, unless it came too fast to be one (a mash).
  const onGuess = useCallback(
    (item: string, ok: boolean, ms: number) => {
      if (ms < MIN_INTENTIONAL_MS) return
      // Whole-number powers are 6.EE.A.1; the ones below one, 8.EE.A.1.
      services.progress.record({ concept: /\^-|\^0÷/.test(item) ? '8.EE.A.1' : '6.EE.A.1', item, ok, how: 'choose', ms: Math.round(ms) })
    },
    [services],
  )
  if (playing) return <Play key={playing.key} n={playing.n} guess={guess} lookFor={lookFor} onGuess={onGuess} onBack={() => setPlaying(null)} />
  return (
    <Choose
      last={last}
      guess={guess}
      lookFor={lookFor}
      onGuess={setGuess}
      onExit={services.exitToHome}
      onPick={(n) => {
        storage.set('base', String(n))
        setLast(n)
        setPlaying((p) => ({ n, key: (p?.key ?? 0) + 1 }))
      }}
    />
  )
}

export default App
