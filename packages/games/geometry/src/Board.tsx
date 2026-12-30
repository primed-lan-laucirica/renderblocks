import { useRef, type PointerEvent, type ReactNode } from 'react'
import { center, lengthText, polar, xy, type Point } from './math'

export function Board({ children, label, drag }: {
  children: ReactNode, label: string,
  drag?: (p: Point, start: Point, phase: 'down' | 'move' | 'up') => void
}) {
  const active = useRef<{ id: number, start: Point } | null>(null)
  function track(e: PointerEvent<SVGSVGElement>) {
    if (!drag) return
    const el = e.currentTarget
    const matrix = el.getScreenCTM()
    if (!matrix) return
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(matrix.inverse())
    if (e.type === 'pointerdown') {
      if (active.current || e.button !== 0) return
      el.setPointerCapture(e.pointerId)
      active.current = { id: e.pointerId, start: p }
    }
    if (active.current?.id !== e.pointerId) return
    const phase = e.type === 'pointerdown' ? 'down' : e.type === 'pointermove' ? 'move' : 'up'
    drag(p, active.current.start, phase)
    if (phase === 'up') active.current = null
  }
  return <svg className="geo-board" viewBox="0 0 400 400" aria-label={label}
    onPointerDown={track} onPointerMove={track} onPointerUp={track}
    onLostPointerCapture={e => { if (active.current?.id === e.pointerId) active.current = null }}>
    <defs>
      <pattern id="geo-grid" width="20" height="20" patternUnits="userSpaceOnUse">
        <path d="M20 0H0V20" fill="none" stroke="#77cfff" strokeOpacity=".14" />
      </pattern>
    </defs>
    <rect width="400" height="400" rx="32" fill="url(#geo-grid)" />
    <path d="M10 38V24Q10 10 24 10H38 M362 10H376Q390 10 390 24V38 M390 362V376Q390 390 376 390H362 M38 390H24Q10 390 10 376V362" fill="none" stroke="#6092ba" strokeWidth="2"/>
    {children}
  </svg>
}

export function Line({ a, b, color = '#bae6ff', ghost = false, width = 4 }: {
  a: Point, b: Point, color?: string, ghost?: boolean, width?: number
}) {
  return <line x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke={color}
    strokeWidth={width} strokeLinecap="round" strokeDasharray={ghost ? '5 9' : undefined} />
}

export function Dot({ p, hot, color = hot ? '#ff993d' : '#85dfff' }: { p: Point, hot?: boolean, color?: string }) {
  return <g transform={'translate(' + xy(p) + ')'}>
    {hot && <circle r="23" className="geo-pulse" fill={color} />}
    <circle r={hot ? 13 : 6} fill={color} stroke="white" strokeWidth="2.5" />
    {hot && <circle r="4" fill="#873900" />}
  </g>
}

export function Sector({ p = center, angle, from = 0, r, color = '#48efca', opacity = .34 }: {
  p?: Point, angle: number, from?: number, r: number, color?: string, opacity?: number
}) {
  if (angle === 360) return <circle cx={p.x} cy={p.y} r={r} fill={color} fillOpacity={opacity} stroke={color} strokeWidth="2" />
  if (!angle) return null
  const a = polar(p, r, from)
  const b = polar(p, r, from + angle)
  const arc = 'M' + xy(a) + 'A' + r + ' ' + r + ' 0 ' + (angle > 180 ? 1 : 0) + ' 0 ' + xy(b)
  return <>
    <path d={arc + 'L' + xy(p) + 'Z'} fill={color} fillOpacity={opacity}/>
    <path d={arc} fill="none" stroke={color} strokeWidth="2.5" />
  </>
}

export function Label({ p, children, color = 'white', size = 21 }: {
  p: Point, children: ReactNode, color?: string, size?: number
}) {
  return <text x={p.x} y={p.y} dy=".35em" fontSize={size} textAnchor="middle" stroke="#0c213d" strokeWidth="4" paintOrder="stroke" fill={color}>{children}</text>
}

export function Rocket() {
  return <g>
    <path d="M-13 -9Q-36 0 -13 9Z" fill="#ff8341" className="geo-flame"/>
    <path d="M-10 -6L-19 -16L-6 -15L7 -7V7L-6 15L-19 16L-10 6" fill="#ff7138" stroke="#ffba57" strokeWidth="1.4"/>
    <path d="M-14 -7Q9 -14 23 0Q9 14 -14 7Z" fill="#fff4d9"/>
    <path d="M11 -7Q19 -4 23 0Q19 4 11 7Z" fill="#ff673f"/>
    <circle cx="3" r="5" fill="#1c588b"/><circle cx="4" cy="-1" r="3" fill="#76e8ff"/>
  </g>
}

export function Lengths({ ps, count=ps.length }: { ps: Point[], count?: number }) {
  return <>{ps.slice(0,count).map((p,i) => {
    const q = ps[(i+1)%ps.length]
    return <Label key={i} p={{x:(p.x+q.x)/2,y:(p.y+q.y)/2}} size={18} color="#fff1a6">{lengthText(p,q)}</Label>
  })}</>
}
