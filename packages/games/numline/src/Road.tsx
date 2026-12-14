import { useEffect, useMemo, useRef, useState } from 'react'
import { usePan } from '@renderblocks/scene/usePan'
import { colourOf } from './stages'
import { Written } from './Written'

/** A window on the road: a deck (its first card's sum), or the calculator on its own. */
export interface Hanging {
  stage: string
  title: string
  /** What the window shows: a sum as written. */
  sum: string
  /** Its whole series has been worked through. */
  done: boolean
  /** How far along its series he is (4 / 18), or how many cards it has. */
  chip?: string
}

interface Hung {
  i: number
  win: Hanging
  ax: number
  ay: number
  x: number
  y: number
  w: number
  h: number
  above: boolean
}

/** The same road as Scribble's, Sneeze's and Symbols': windows hung in turn above and below a winding line. */
function layout(wins: Hanging[], vw: number, vh: number) {
  const h = Math.round(Math.min(vh * 0.25, 200))
  const w = Math.round((h * 16) / 9)
  const step = w * 0.62
  const mid = vh * 0.52
  const amp = vh * 0.045
  const period = step * 4.6
  const roadY = (x: number) => mid + amp * Math.sin((x / period) * Math.PI * 2)
  const thread = Math.max(16, vh * 0.04)
  const start = Math.max(vw * 0.5, 400)
  const hung: Hung[] = wins.map((win, i) => {
    const ax = start + i * step
    const ay = roadY(ax)
    const above = i % 2 === 0
    return { i, win, ax, ay, x: ax - w / 2, y: above ? ay - thread - h : ay + thread, w, h, above }
  })
  const width = start + (wins.length - 1) * step + w + vw * 0.4
  return { hung, width, roadY, titleW: Math.max(160, start - w / 2 - 64) }
}

/**
 * Calc's road: the calculator on its own first, then every deck a window, in
 * order; each stretch (First keys … Chance and data) its own colour. A tap
 * opens a deck at the card he has got to. Every deck is open from the
 * start; a star marks the ones he has worked through, and the one he is on
 * glows. The calculator on its own is also a button that stays in the corner,
 * so it is one tap away from anywhere along the road.
 */
export function Road({ windows, at, onOpen, onExit }: { windows: Hanging[]; at: number; onOpen: (i: number) => void; onExit: () => void }) {
  const first = windows[0]
  const [size, setSize] = useState(() => ({ w: window.innerWidth, h: window.innerHeight }))
  useEffect(() => {
    const on = () => setSize({ w: window.innerWidth, h: window.innerHeight })
    window.addEventListener('resize', on)
    return () => window.removeEventListener('resize', on)
  }, [])
  const { hung, width, roadY, titleW } = useMemo(() => layout(windows, size.w, size.h), [windows, size])
  const { track, cam, place, handlers } = usePan({
    width,
    viewW: size.w,
    onTap: (target) => {
      const i = target.closest('[data-window]')?.getAttribute('data-window')
      if (i != null) onOpen(Number(i))
    },
  })
  // Opening: straight to where he is.
  const placedOnce = useRef(false)
  useEffect(() => {
    if (placedOnce.current) return place(cam.current)
    placedOnce.current = true
    const p = hung[at]
    place(p && at > 0 ? p.ax - size.w / 2 : 0)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hung])

  // The road, each stretch in its colour, from halfway between its first window and the one before.
  const stretches = useMemo(() => {
    const starts = hung.filter((p, i) => i === 0 || hung[i - 1].win.stage !== p.win.stage)
    return starts.map((p, k) => {
      const x = k === 0 ? 0 : (hung[p.i - 1].ax + p.ax) / 2
      const next = starts[k + 1]
      const to = next ? (hung[next.i - 1].ax + next.ax) / 2 : width
      let d = ''
      for (let q = x; q <= to + 1; q += 24) d += `${d ? 'L' : 'M'}${q.toFixed(0)} ${roadY(Math.min(q, to)).toFixed(1)}`
      return { name: p.win.stage, colour: colourOf(p.win.stage), x, d }
    })
  }, [hung, width, roadY])

  return (
    <div className="h-dvh w-full relative overflow-hidden select-none touch-none bg-gradient-to-b from-slate-200 to-slate-100 text-slate-900" {...handlers}>
      <style>{`@keyframes calc-road-glow { 0%, 100% { box-shadow: 0 0 0 4px #facc15, 0 0 18px 4px #facc1588 } 50% { box-shadow: 0 0 0 4px #facc15, 0 0 34px 12px #facc15aa } }`}</style>
      <div ref={track} className="absolute left-0 top-0 h-full" style={{ width }}>
        <svg width={width} height={size.h} className="absolute left-0 top-0 pointer-events-none" aria-hidden="true">
          {stretches.map((s) => (
            <path key={s.name} d={s.d} fill="none" stroke={s.colour} strokeWidth={14} strokeLinecap="round" />
          ))}
          {stretches.map((s) => (
            <path key={`${s.name}-line`} d={s.d} fill="none" stroke="#fff" strokeOpacity={0.85} strokeWidth={2.5} strokeDasharray="10 12" />
          ))}
        </svg>
        <div className="absolute flex items-end" style={{ left: 32, top: 0, height: size.h * 0.42, width: titleW }}>
          <div className="font-black text-slate-700" style={{ fontSize: 'clamp(28px, min(7dvh, 8vw), 60px)', lineHeight: 1.05 }}>
            Calc
          </div>
        </div>
        {stretches.slice(1).map((s) => (
          <div key={`stage-${s.name}`} data-stage={s.name} className="absolute z-[1] rounded-full px-3 py-0.5 whitespace-nowrap pointer-events-none text-white font-black text-base shadow" style={{ left: s.x, transform: 'translate(-50%, -50%)', top: roadY(s.x), background: s.colour }}>
            {s.name}
          </div>
        ))}
        {hung.map((p) => {
          const colour = colourOf(p.win.stage)
          const glow = at === p.i
          return (
            <div key={p.i}>
              <div className="absolute bg-slate-500/40" style={{ left: p.ax - 1, top: p.above ? p.y + p.h : p.ay, width: 2, height: Math.abs(p.ay - (p.above ? p.y + p.h : p.y)) }} />
              <button
                type="button"
                data-window={p.i}
                aria-label={`${p.i + 1}: ${p.win.title}${p.win.done ? ', done' : ''}`}
                className="absolute rounded-2xl bg-white flex items-center justify-center overflow-hidden px-2"
                style={{ left: p.x, top: p.y, width: p.w, height: p.h, border: `4px solid ${colour}`, boxShadow: glow ? undefined : '0 4px 14px rgba(15,23,42,0.25)', animation: glow ? 'calc-road-glow 1.6s ease-in-out infinite' : undefined }}
              >
                <Written sum={p.win.sum} className="pointer-events-none font-extrabold text-slate-700 text-center tabular-nums" style={{ fontSize: Math.max(14, Math.min(p.h * 0.34, (p.w * 1.5) / Math.max(4, p.win.sum.replace(/\\[fr]|[{}^]/g, '').length))), lineHeight: 1.1 }} />
                {p.win.done && <span className="absolute -top-1 right-0 text-3xl pointer-events-none">⭐</span>}
              </button>
              <div className="absolute text-center whitespace-nowrap pointer-events-none font-black text-lg text-slate-700" style={{ left: p.x - 60, width: p.w + 120, top: p.above ? p.y - 32 : p.y + p.h + 6 }}>
                <span className="inline-flex items-center justify-center min-w-7 h-7 px-1 rounded-full text-white text-base tabular-nums" style={{ background: colour }}>
                  {p.i + 1}
                </span>
                <span className="ml-1.5 text-sm text-slate-600" data-title>
                  {p.win.title}
                </span>
                {p.win.chip && (
                  <span className="ml-1.5 text-xs text-slate-400 tabular-nums" data-chip>
                    {p.win.chip}
                  </span>
                )}
              </div>
            </div>
          )
        })}
      </div>
      <button type="button" onClick={onExit} onPointerDown={(e) => e.stopPropagation()} className="absolute top-3 left-3 w-12 h-12 rounded-full bg-white shadow text-2xl font-bold" aria-label="Home">
        ←
      </button>
      <button type="button" data-plain onClick={() => onOpen(0)} onPointerDown={(e) => e.stopPropagation()} className="absolute top-3 right-3 h-12 px-5 rounded-full shadow text-white text-lg font-black" style={{ background: colourOf(first.stage) }} aria-label={first.title}>
        {first.title}
      </button>
    </div>
  )
}
