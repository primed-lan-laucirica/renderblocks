import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { usePan } from '@renderblocks/scene/usePan'
import { backdrop, preference, selectTheme, themes } from '../backdrop'
import '../sneeze.css'

interface Hung<Window> {
  win: Window
  /** Where it hangs from the road. */
  ax: number
  ay: number
  x: number
  y: number
  w: number
  h: number
  above: boolean
}

/** The same road as Symbols' and the Story of Numbers': windows hung in turn above and below a winding line. */
function layout<Window>(vw: number, vh: number, WINDOWS: readonly Window[]) {
  const compact = vh < 535
  // Leave the upper labels below the scene picker in phone landscape.
  const h = Math.round(Math.min(vh * 0.24, 202, vw * .39, compact ? Math.max(54, vh * .53 - 116) : Infinity))
  const w = Math.round((h * 16) / 9)
  const step = Math.max(127, w * 0.67)
  const mid = vh * (compact ? .56 : .52)
  const amp = vh * (compact ? .03 : .045)
  const period = step * 4.6
  const roadY = (x: number) => mid + amp * Math.sin((x / period) * Math.PI * 2)
  const thread = Math.max(16, vh * 0.04)
  const start = vw < 800 ? vw * .5 : Math.max(vw * 0.5, 400)
  const hung: Hung<Window>[] = WINDOWS.map((win, i) => {
    const ax = start + i * step
    const ay = roadY(ax)
    const above = i % 2 === 0
    return { win, ax, ay, x: ax - w / 2, y: above ? ay - thread - h : ay + thread, w, h, above }
  })
  const width = start + (WINDOWS.length - 1) * step + w + vw * 0.4
  return { hung, width, roadY, titleW: Math.max(160, start - w / 2 - 64) }
}

/** Swipeable path shared by Sneeze and Fractions. */
export function WindowRoad<Window extends string>({
  title, numberStages=true, windows: WINDOWS, stages: STAGES, stageOf, name, thumb, starred: hasStar, color, last, onOpen, onExit,
}: {
  title: string
  numberStages?: boolean
  windows: readonly Window[]
  stages: {name: string, colour: string, from: Window}[]
  stageOf: (w: Window) => number
  name: (w: Window) => string
  thumb: (w: Window) => ReactNode
  starred?: (w: Window) => boolean
  color?: (w: Window) => string
  last: Window
  onOpen: (w: Window) => void
  onExit: () => void
}) {
  const [size, setSize] = useState(() => ({ w: window.innerWidth, h: window.innerHeight }))
  useEffect(() => {
    const on = () => setSize({ w: window.innerWidth, h: window.innerHeight })
    window.addEventListener('resize', on)
    return () => window.removeEventListener('resize', on)
  }, [])
  const [theme, setTheme] = useState(preference)
  const sceneRef = useRef<HTMLCanvasElement>(null)
  const { hung, width, roadY, titleW } = useMemo(() => layout(size.w, size.h, WINDOWS), [size, WINDOWS])
  const tapped = useRef<Window | null>(null)
  const { track, cam, place, handlers } = usePan({
    width,
    viewW: size.w,
    onTap: (target) => {
      const win = target.closest('[data-window]')?.getAttribute('data-window') as Window | null | undefined
      tapped.current = win ?? null
    },
  })
  useEffect(() => {
    const g = sceneRef.current?.getContext('2d')
    if (!g) return
    const draw = backdrop(0, theme, true)
    let frame = 0
    const paint = (ms: number) => {
      const center = cam.current + size.w / 2
      const closest = hung.reduce((a, b) => Math.abs(b.ax - center) < Math.abs(a.ax - center) ? b : a)
      draw(g, size.w, size.h, size.h, ms / 1000, stageOf(closest.win), 0)
      frame = requestAnimationFrame(paint)
    }
    frame = requestAnimationFrame(paint)
    return () => cancelAnimationFrame(frame)
  }, [size, theme, hung, cam, stageOf])
  // Opening: straight to where he last was.
  const placedOnce = useRef(false)
  useEffect(() => {
    if (placedOnce.current) return place(cam.current)
    placedOnce.current = true
    const p = hung.find((q) => q.win === last)
    place(p && last !== WINDOWS[0] ? p.ax - size.w / 2 : 0)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hung])

  // The road itself, each stretch in its colour.
  const stretches = useMemo(
    () =>
      STAGES.map((s, i) => {
        const at = (k: number) => {
          const j = WINDOWS.indexOf(STAGES[k].from)
          return (hung[j - 1].ax + hung[j].ax) / 2
        }
        const x = i === 0 ? 0 : at(i)
        const to = i + 1 < STAGES.length ? at(i + 1) : width
        let d = ''
        for (let q = x; q <= to + 1; q += 24) d += `${d ? 'L' : 'M'}${q.toFixed(0)} ${roadY(Math.min(q, to)).toFixed(1)}`
        return { ...s, x, d }
      }),
    [hung, width, roadY, STAGES, WINDOWS],
  )

  return (
    <div className="sn-road h-dvh w-full relative overflow-hidden select-none touch-none bg-gradient-to-b from-orange-100 to-amber-50 text-slate-900" {...handlers}
      onPointerDown={e => { tapped.current = null; handlers.onPointerDown(e) }}>
      <style>{`@keyframes sneeze-glow { 0%, 100% { box-shadow: 0 0 0 4px #facc15, 0 0 18px 4px #facc1588 } 50% { box-shadow: 0 0 0 4px #facc15, 0 0 34px 12px #facc15aa } }`}</style>
      <canvas aria-hidden="true" ref={sceneRef} width={size.w} height={size.h} className="absolute inset-0 pointer-events-none" />
      <div ref={track} className="absolute left-0 top-0 h-full" style={{ width }}>
        <svg width={width} height={size.h} className="absolute left-0 top-0 pointer-events-none" aria-hidden="true">
          {stretches.map((s) => (
            <path key={s.name} d={s.d} fill="none" stroke={s.colour} strokeWidth={14} strokeLinecap="round" />
          ))}
          {stretches.map((s) => (
            <path key={`${s.name}-line`} d={s.d} fill="none" stroke="#fff" strokeOpacity={0.85} strokeWidth={2.5} strokeDasharray="10 12" />
          ))}
        </svg>
        {/* The title, where the road begins. */}
        <div className="absolute flex items-end max-[799px]:hidden" style={{ left: 32, top: 0, height: size.h * 0.42, width: titleW }}>
          <div className="sn-title font-black text-slate-700" style={{ fontSize: 'clamp(28px, min(7dvh, 8vw), 60px)', lineHeight: 1.05 }} aria-label={title === 'Sneeze²' ? 'The sneeze road' : title}>
            {title}
          </div>
        </div>
        {/* Where each stretch begins: its name, on the road. */}
        {stretches.map((s, i) => (
          <div
            key={`stage-${s.name}`}
            data-stage={s.name}
            className="absolute z-[1] rounded-full px-3 py-0.5 whitespace-nowrap pointer-events-none text-white font-black text-base shadow"
            style={{ left: i === 0 ? 12 : s.x, transform: i === 0 ? 'translateY(-50%)' : 'translate(-50%, -50%)', top: roadY(i === 0 ? 32 : s.x), background: s.colour }}
          >
            {numberStages && (i + 1)+' · '}{s.name}
          </div>
        ))}
        {hung.map((p, i) => {
          const colour = color?.(p.win) ?? STAGES[stageOf(p.win)].colour
          const starred = hasStar?.(p.win)
          const glow = last === p.win
          return (
            <div key={p.win}>
              {/* The thread it hangs from. */}
              <div className="absolute bg-amber-700/40" style={{ left: p.ax - 1, top: p.above ? p.y + p.h : p.ay, width: 2, height: Math.abs(p.ay - (p.above ? p.y + p.h : p.y)) }} />
              <button
                type="button"
                data-window={p.win}
                onClick={e => {
                  // Let the tap finish here before rendering the start cards under the finger.
                  if (tapped.current === p.win || e.detail === 0) onOpen(p.win)
                }}
                aria-label={`${i + 1}: ${name(p.win)}${starred ? ', star earned' : ''}`}
                className="absolute rounded-3xl bg-white p-2"
                style={{ left: p.x, top: p.y, width: p.w, height: p.h, border: `4px solid ${colour}`, boxShadow: glow ? undefined : '0 4px 14px rgba(120,53,15,0.25)', animation: glow ? 'sneeze-glow 1.6s ease-in-out infinite' : undefined }}
              >
                <div className="w-full h-full pointer-events-none">
                  {thumb(p.win)}
                </div>
                {starred && <span className="absolute -top-4 -right-3 text-3xl pointer-events-none">⭐</span>}
              </button>
              {/* Its number and name, on the side away from the road. */}
              <div className="sn-name absolute text-center whitespace-nowrap pointer-events-none font-black text-lg text-slate-700" style={{ left: p.x - 30, width: p.w + 60, top: p.above ? p.y - 32 : p.y + p.h + 6 }}>
                <span className="inline-flex items-center justify-center w-7 h-7 mr-2 rounded-full text-white text-base tabular-nums" style={{ background: colour }}>
                  {i + 1}
                </span>
                {name(p.win)}
              </div>
            </div>
          )
        })}
      </div>
      <div className="sn-themes" role="group" aria-label="Background" onPointerDown={e => e.stopPropagation()}>
        {themes.map((name, i) => (
          <button key={name} type="button" aria-pressed={theme === name} aria-label={name} title={name}
            onClick={() => { setTheme(name); selectTheme(name) }}>
            {['Auto', '🚧', '🚒', '🚀'][i]}
          </button>
        ))}
      </div>
      <button type="button" onClick={onExit} onPointerDown={(e) => e.stopPropagation()} className="absolute top-3 left-3 w-12 h-12 rounded-full bg-white shadow text-2xl font-bold" aria-label="Home">
        ←
      </button>
    </div>
  )
}
