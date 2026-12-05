import { useEffect, useRef, useState } from 'react'
import { Page } from './Page'
import { boxAt, clearBox, cueAt, DONE_PAUSE_MS, isFull, lineAt, nextEmpty, rub, RUBBER, spokenOf, promptAt, showsExample, undo, type Advance, type Layout, type PromptMode, type Stroke } from './model'
import { say, sayLine, sayWord } from './speak'

interface Props {
  lay: Layout
  ink: Stroke[]
  onInk: (ink: Stroke[]) => void
  prompt: PromptMode
  advance: Advance
  /** The answers are written above gaps' boxes too. */
  answers: boolean
  /** The page is full and saved: no more writing on it. */
  finished: boolean
  /** Every box is written in and he has stopped: the page as it now is. */
  onFinished: (ink: Stroke[]) => void
  /** On to the tile's next problem, or the next tile (none when a grown-up's own page is up). */
  onNext?: () => void
  onAgain: () => void
  stars: number
  /** The kind of problem this is. */
  label: string
  /** Which problem of the tile's series this is (none for a grown-up's own page). */
  series?: { at: number; of: number }
  /** The star comes with this page: the last of its series. */
  last: boolean
  /** The arrows either side of the label (Lan, Dec 4): back to the problem before (none on a tile's first), and on to the next, done or not. */
  onBack?: () => void
  onForward?: () => void
  left: React.ReactNode
  right: React.ReactNode
}

/**
 * The board: each box with its example written directly above it, and/or
 * spoken; he writes in the boxes with a finger or a stylus. The turn passes
 * to the next empty box a moment after he stops writing (or with Next), and
 * a stroke begun in any other box makes it that box's turn: nothing is locked.
 * The eraser rubs his chalk off under the finger (Lan, Dec 4).
 * The page is one problem of its tile's series: ➜ brings the next, and the
 * star comes with the last.
 * A gap's box says its whole line (cat; three plus what equals seven); a tap
 * on the picture says its word, one on a heading what it means, and a tap on a line's written parts says it.
 */
export function Board({ lay, ink, onInk, prompt, advance, answers, finished, onFinished, onNext, onAgain, stars, label, series, last, onBack, onForward, left, right }: Props) {
  const count = lay.boxes.length
  const [current, setCurrent] = useState(() => (ink.length ? Math.max(0, nextEmpty(ink, count, count - 1)) : 0))
  const [live, setLive] = useState<number[] | null>(null)
  const svg = useRef<SVGSVGElement>(null)
  const drawing = useRef<{ id: number; box: number; pts: number[] } | null>(null)
  // Once a stylus has written here, a palm or a finger makes no marks (until the board is opened again).
  const pen = useRef(false)
  const timer = useRef(0)
  // The eraser: picked up with its button, it rubs his chalk off under the finger; it puts itself down a moment after the last rub.
  const [erasing, setErasing] = useState(false)
  const [rubAt, setRubAt] = useState<{ x: number; y: number } | null>(null)
  const rubbing = useRef<{ id: number; x: number; y: number } | null>(null)
  const putDown = useRef(0)
  const state = useRef({ ink, current, finished })
  useEffect(() => {
    state.current = { ink, current, finished }
  })
  const spoken = prompt !== 'shown'
  const shown = prompt !== 'spoken'
  const sayBox = (i: number) => {
    const b = lay.boxes[i]
    if (!b) return
    // (A sum that is all boxes is dictated: three plus eight equals what, not what plus what equals what.)
    if (b.gap) sayLine(spokenOf(lay.items[b.item]))
    else say(b.ch)
  }

  // Whose turn it is, said aloud: what goes in its box, whole.
  useEffect(() => {
    if (spoken && !finished) sayBox(current)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [current, spoken, finished])
  useEffect(
    () => () => {
      window.clearTimeout(timer.current)
      window.clearTimeout(putDown.current)
    },
    [],
  )

  /** This box is done: on to the next empty one, or the page is full. */
  const pass = () => {
    const s = state.current
    if (s.finished || !s.ink.some((k) => k.box === s.current)) return
    if (isFull(s.ink, count)) return onFinished(s.ink)
    setCurrent(nextEmpty(s.ink, count, s.current))
  }
  // The timer calls the newest of these: the page as it is when the pause ends, not when it began.
  const latest = useRef(pass)
  useEffect(() => {
    latest.current = pass
  })
  const rest = () => {
    window.clearTimeout(timer.current)
    // The last box gets twice as long: when it is done the page is, and no more can be added.
    if (advance === 'pause') timer.current = window.setTimeout(() => latest.current(), isFull(state.current.ink, count) ? 2 * DONE_PAUSE_MS : DONE_PAUSE_MS)
  }

  const at = (e: React.PointerEvent | PointerEvent) => {
    const m = svg.current!.getScreenCTM()!
    return { x: (e.clientX - m.e) / m.a, y: (e.clientY - m.f) / m.d }
  }
  const down = (e: React.PointerEvent) => {
    if (drawing.current) return
    const p = at(e)
    // A tap on an example says it; on the picture, its word; on a line's written parts, the line.
    const ex = shown ? promptAt(lay, p.x, p.y) : -1
    if (ex >= 0 && showsExample(lay.boxes[ex], answers)) return sayBox(ex)
    if (cueAt(lay, p.x, p.y)) return lay.cue?.say ? sayWord(lay.cue.say) : lay.cue?.reads ? sayLine(lay.cue.reads) : sayBox(state.current.current)
    const ln = lineAt(lay, p.x, p.y)
    if (ln >= 0) return sayLine(spokenOf(lay.items[ln]))
    if (finished) return
    if (e.pointerType === 'pen') pen.current = true
    else if (pen.current && e.pointerType === 'touch') return
    if (erasing) {
      try {
        e.currentTarget.setPointerCapture(e.pointerId)
      } catch {
        // No such pointer any more: the rub still starts.
      }
      window.clearTimeout(timer.current)
      window.clearTimeout(putDown.current)
      rubbing.current = { id: e.pointerId, x: p.x, y: p.y }
      return rubTo(p)
    }
    const box = boxAt(lay, p.x, p.y)
    if (box < 0) return
    try {
      e.currentTarget.setPointerCapture(e.pointerId)
    } catch {
      // No such pointer any more: the stroke still starts.
    }
    window.clearTimeout(timer.current)
    drawing.current = { id: e.pointerId, box, pts: [p.x, p.y] }
    setLive([p.x, p.y])
    if (box !== current) setCurrent(box)
  }
  /** Rub from where the eraser was to p, a little at a time so a fast rub misses nothing. */
  const rubTo = (p: { x: number; y: number }) => {
    const from = rubbing.current!
    const steps = Math.max(1, Math.ceil(Math.hypot(p.x - from.x, p.y - from.y) / (RUBBER / 2)))
    let next = state.current.ink
    for (let i = 1; i <= steps; i++) next = rub(next, from.x + ((p.x - from.x) * i) / steps, from.y + ((p.y - from.y) * i) / steps)
    rubbing.current = { ...from, x: p.x, y: p.y }
    setRubAt(p)
    if (next === state.current.ink) return
    state.current = { ...state.current, ink: next }
    onInk(next)
  }
  const pickUp = (on: boolean) => {
    window.clearTimeout(putDown.current)
    window.clearTimeout(timer.current)
    setErasing(on)
    // Put down: the turn goes on as if he had just stopped writing.
    if (!on) rest()
  }
  const move = (e: React.PointerEvent) => {
    const r = rubbing.current
    if (r && r.id === e.pointerId) {
      const all = e.nativeEvent.getCoalescedEvents?.() ?? []
      for (const ev of all.length ? all : [e.nativeEvent]) rubTo(at(ev))
      return
    }
    const d = drawing.current
    if (!d || d.id !== e.pointerId) return
    const all = e.nativeEvent.getCoalescedEvents?.() ?? []
    for (const ev of all.length ? all : [e.nativeEvent]) {
      const p = at(ev)
      const n = d.pts.length
      if (Math.hypot(p.x - d.pts[n - 2], p.y - d.pts[n - 1]) > 0.008) d.pts.push(p.x, p.y)
    }
    setLive([...d.pts])
  }
  const up = (e: React.PointerEvent) => {
    if (rubbing.current?.id === e.pointerId) {
      rubbing.current = null
      setRubAt(null)
      putDown.current = window.setTimeout(() => pickUp(false), 3000)
      return
    }
    const d = drawing.current
    if (!d || d.id !== e.pointerId) return
    drawing.current = null
    setLive(null)
    const next = [...state.current.ink, { box: d.box, pts: d.pts.map((v) => Math.round(v * 1000) / 1000) }]
    state.current = { ...state.current, ink: next, current: d.box }
    onInk(next)
    rest()
  }

  const full = isFull(ink, count)
  const arrow = 'shrink-0 w-12 h-12 rounded-full bg-white shadow text-3xl leading-none font-black text-slate-600 active:scale-95 transition-transform disabled:opacity-30'
  const tool = 'w-16 h-16 [@media(max-height:420px)]:w-12 [@media(max-height:420px)]:h-12 flex items-center justify-center rounded-2xl bg-white/90 shadow text-3xl font-black text-slate-700 active:scale-95 transition-transform disabled:opacity-30'
  return (
    <div className="h-full flex flex-col">
      <div className="flex items-center gap-2 p-2">
        {left}
        <div className="flex-1 min-w-0 flex items-center justify-center gap-2 sm:gap-3">
          {series && (
            <button type="button" onClick={onBack} disabled={!onBack} className={arrow} aria-label="The problem before">
              ‹
            </button>
          )}
          <div className="flex flex-col items-center gap-1 min-w-0">
            <span className="text-lg font-black text-slate-400 truncate max-w-full" data-label>
              {label}
              {series ? ` · ${series.at + 1} of ${series.of}` : ''}
            </span>
            {series && (
              <div className="w-40 sm:w-56 h-1.5 rounded-full bg-slate-300 overflow-hidden" data-series={`${series.at + (finished ? 1 : 0)}/${series.of}`}>
                <div className="h-full rounded-full bg-amber-400 transition-all" style={{ width: `${((series.at + (finished ? 1 : 0)) / series.of) * 100}%` }} />
              </div>
            )}
          </div>
          {!shown && !finished && (
            <button type="button" onClick={() => sayBox(current)} className="w-12 h-12 rounded-full bg-white shadow text-2xl" aria-label="Say it again">
              🔊
            </button>
          )}
          {series && (
            <button type="button" onClick={onForward} disabled={!onForward} className={arrow} aria-label="The problem after">
              ›
            </button>
          )}
          {finished && last && (
            <span className="text-4xl leading-none" data-star>
              ⭐
            </span>
          )}
        </div>
        {right}
      </div>
      <div className="flex-1 min-h-0 flex items-stretch gap-2 px-2 pb-2">
        <div className="flex-1 min-w-0 rounded-3xl bg-[#27323A] shadow-inner border-[10px] border-[#D9B382] p-3 flex items-center justify-center">
          <Page svgRef={svg} lay={lay} ink={ink} live={live} current={finished ? undefined : current} examples={shown} answers={answers} eraser={rubAt} className="w-full h-full touch-none" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} />
        </div>
        <div className="flex flex-col items-center justify-end gap-2">
          <div className="flex-1 flex flex-col items-center pt-1 font-black text-slate-500 tabular-nums" aria-label={`${stars} stars`}>
            <span className="text-2xl">⭐</span>
            {stars}
          </div>
          {finished ? (
            <>
              <button type="button" onClick={onAgain} className={tool} aria-label="This page again">
                ↻
              </button>
              {onNext && (
                <button type="button" onClick={onNext} className={`${tool} bg-amber-400 text-white animate-pulse`} aria-label={last ? 'Next tile' : 'Next problem'}>
                  ➜
                </button>
              )}
            </>
          ) : (
            <>
              {advance === 'button' && (
                <button type="button" onClick={() => latest.current()} disabled={!ink.some((k) => k.box === current)} className={`${tool} ${full ? 'bg-amber-400 text-white' : ''}`} aria-label={full ? 'Done' : 'Next box'}>
                  {full ? '⭐' : '➜'}
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  if (!ink.length) return
                  const last = ink[ink.length - 1].box
                  onInk(undo(ink))
                  setCurrent(last)
                  rest()
                }}
                disabled={!ink.length}
                className={tool}
                aria-label="Undo"
              >
                ↶
              </button>
              <button type="button" onClick={() => pickUp(!erasing)} disabled={!ink.length && !erasing} aria-pressed={erasing} className={`${tool} ${erasing ? '!bg-amber-300 ring-4 ring-amber-500' : ''}`} aria-label="Eraser">
                <svg viewBox="0 0 48 48" className="w-9 h-9" aria-hidden="true">
                  <g transform="rotate(-35 24 24)">
                    <rect x="5" y="14" width="38" height="20" rx="4" fill="#F9A8D4" stroke="#334155" strokeWidth="2.5" />
                    <rect x="5" y="14" width="14" height="20" rx="4" fill="#F8FAFC" stroke="#334155" strokeWidth="2.5" />
                  </g>
                </svg>
              </button>
              <button
                type="button"
                onClick={() => {
                  window.clearTimeout(timer.current)
                  onInk(clearBox(ink, current))
                }}
                disabled={!ink.some((k) => k.box === current)}
                className={tool}
                aria-label="Clear this box"
              >
                🧽
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
