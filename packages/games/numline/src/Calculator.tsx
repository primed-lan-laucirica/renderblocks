import { useEffect, useRef, useState } from 'react'
import { ARROWS, KEYS, type KeyDef, type KeyId } from './calc/keys'
import { WIDE, type View } from './calc/machine'

/** The 2nd key and everything printed above a key share one colour, as on the calculator. */
const SECOND = '#5eead4'
const BODY = '#1e293b'
const GLOW = '#fde047'

const FACE: Record<KeyDef['kind'], { bg: string; ink: string; edge: string }> = {
  second: { bg: '#14b8a6', ink: '#042f2e', edge: '#0f766e' },
  digit: { bg: '#f1f5f9', ink: '#0f172a', edge: '#94a3b8' },
  sum: { bg: '#3b82f6', ink: '#ffffff', edge: '#1d4ed8' },
  other: { bg: '#475569', ink: '#f8fafc', edge: '#0f172a' },
  arrow: { bg: '#64748b', ink: '#f8fafc', edge: '#0f172a' },
}

/** The calculator's proportions: as wide as 100 units, this tall. */
const TALL = 178
const PAD = 5
const SCREEN_H = 31
const KEYS_TOP = PAD + SCREEN_H + 3
const COL = (100 - PAD * 2) / 5
const ROW = (TALL - KEYS_TOP - PAD) / 9

/** A result with a power of ten in it: the mantissa, and the power raised beside a small ×10. */
function Bottom({ s }: { s: string }) {
  const at = s.indexOf('ᴇ')
  // (A mixed number has a small low mark between its whole part and its fraction.)
  if (s.includes('␣')) {
    const [whole, rest] = s.split('␣')
    return (
      <>
        {whole}
        <span style={{ fontSize: '0.5em', verticalAlign: 'baseline', margin: '0 0.15em' }}>⌟</span>
        {rest}
      </>
    )
  }
  if (at < 0) return <>{s}</>
  return (
    <>
      {s.slice(0, at)}
      <span style={{ fontSize: '0.55em' }}>×10</span>
      <sup style={{ fontSize: '0.6em' }}>{s.slice(at + 1)}</sup>
    </>
  )
}

/** The two-line display: the small words along its top, the entry line (eleven characters of it) and the result. */
export function Display({ v, u }: { v: View; u: number }) {
  const cells = v.on ? v.top.slice(v.from, v.from + WIDE) : []
  const cursorAt = v.cursor === null ? -1 : v.cursor - v.from
  const words = ['2nd', 'HYP', 'FIX', 'SCI', 'ENG', 'STAT', 'DEG', 'RAD', 'GRAD', 'K']
  return (
    <div data-display className="absolute rounded-md overflow-hidden" style={{ left: PAD * u, top: PAD * u, width: (100 - PAD * 2) * u, height: SCREEN_H * u, background: v.on ? '#c9d3bd' : '#aab3a0', color: '#111827', fontFamily: 'ui-monospace, "DejaVu Sans Mono", Menlo, monospace' }}>
      <style>{`@keyframes calc-blink { 0%, 49% { opacity: 1 } 50%, 100% { opacity: 0 } }`}</style>
      <div className="absolute flex items-center font-bold" style={{ left: 2 * u, right: 2 * u, top: 0.8 * u, height: 4 * u, fontSize: 2.5 * u, gap: 1.4 * u, fontFamily: 'system-ui, sans-serif' }} data-flags={v.flags.join(' ')}>
        <span style={{ opacity: v.flags.includes('←') ? 1 : 0 }}>◀</span>
        <span style={{ opacity: v.flags.includes('↑') ? 1 : 0 }}>▲</span>
        <span style={{ opacity: v.flags.includes('↓') ? 1 : 0 }}>▼</span>
        {words.map((w) => (
          <span key={w} style={{ opacity: v.flags.includes(w) ? 1 : 0.07 }}>
            {w}
          </span>
        ))}
        <span className="ml-auto" style={{ opacity: v.flags.includes('→') ? 1 : 0 }}>
          ▶
        </span>
      </div>
      <div data-top={v.top.join('')} className="absolute flex" style={{ left: 2.5 * u, top: 5.4 * u, height: 10.5 * u, fontSize: 9.4 * u, lineHeight: `${10.5 * u}px` }}>
        {Array.from({ length: WIDE }, (_, i) => {
          const at = v.from + i
          const under = v.under && at >= v.under[0] && at < v.under[1]
          return (
            <span key={i} className="relative text-center" style={{ width: 7.7 * u, borderBottom: under ? `${0.7 * u}px solid #111827` : undefined }}>
              {cells[i] ?? ''}
              {i === cursorAt && <span className="absolute inset-x-0" style={{ bottom: 0.6 * u, height: cells[i] ? 1 * u : 8.6 * u, background: '#111827', animation: 'calc-blink 1s steps(1) infinite' }} />}
            </span>
          )
        })}
      </div>
      <div data-bottom={v.bottom} className="absolute text-right font-semibold" style={{ right: 3 * u, left: 2 * u, top: 16.6 * u, height: 13.4 * u, fontSize: 11.5 * u, lineHeight: `${13.4 * u}px`, letterSpacing: '-0.02em' }}>
        <Bottom s={v.bottom} />
      </div>
    </div>
  )
}

function Key({ d, u, x, y, w, h, lit, litAbove, onPress, round }: { d: KeyDef; u: number; x: number; y: number; w: number; h: number; lit: boolean; litAbove: boolean; onPress: (id: KeyId) => void; round?: boolean }) {
  const [down, setDown] = useState(false)
  const face = FACE[d.kind]
  const long = d.label.length > 4
  const size = d.kind === 'digit' || d.kind === 'sum' ? (d.label.length > 2 ? 5.2 : 7.4) : long ? 2.9 : d.label.length > 2 ? 3.7 : 4.8
  return (
    <>
      {d.above && (
        <div data-above={d.id} className="absolute text-center font-bold whitespace-nowrap pointer-events-none" style={{ left: x - 2 * u, width: w + 4 * u, top: y - 4.3 * u, height: 4.1 * u, lineHeight: `${4.1 * u}px`, fontSize: (d.above.length > 7 ? 2.3 : 3.1) * u, color: litAbove ? '#0f172a' : SECOND }}>
          <span className="rounded" style={{ padding: `0 ${0.8 * u}px`, background: litAbove ? GLOW : undefined }}>
            {d.above}
          </span>
        </div>
      )}
      <button
        type="button"
        data-key={d.id}
        data-lit={lit || undefined}
        aria-label={d.small ?? d.label}
        onPointerDown={(e) => {
          e.preventDefault()
          setDown(true)
          onPress(d.id)
        }}
        onPointerUp={() => setDown(false)}
        onPointerLeave={() => setDown(false)}
        onPointerCancel={() => setDown(false)}
        onContextMenu={(e) => e.preventDefault()}
        className="absolute flex flex-col items-center justify-center font-extrabold select-none"
        style={{
          left: x,
          top: y + (down ? 0.5 * u : 0),
          width: w,
          height: h,
          borderRadius: round ? '50%' : 1.6 * u,
          background: face.bg,
          color: face.ink,
          fontSize: size * u,
          lineHeight: 1,
          touchAction: 'none',
          boxShadow: lit ? `0 0 0 ${0.9 * u}px ${GLOW}, 0 0 ${4 * u}px ${1.5 * u}px ${GLOW}` : down ? 'none' : `0 ${0.7 * u}px 0 ${face.edge}`,
          animation: lit ? 'calc-pulse 1.2s ease-in-out infinite' : undefined,
        }}
      >
        {d.small && <span style={{ fontSize: 2.2 * u, marginBottom: 0.4 * u }}>{d.small}</span>}
        {d.label}
      </button>
    </>
  )
}

/**
 * His calculator: the display, and every key where it is on the TI-30X IIS.
 * A key works the moment it is touched. `lit` is the key to glow (the next
 * of a card's series), and `litAbove` says the glow is for the job printed
 * above it.
 */
export function Calculator({ v, onPress, lit, litAbove = false }: { v: View; onPress: (id: KeyId) => void; lit?: KeyId | null; litAbove?: boolean }) {
  const box = useRef<HTMLDivElement>(null)
  const [u, setU] = useState(4)
  useEffect(() => {
    const el = box.current
    if (!el) return
    const fit = () => setU(Math.max(1.5, Math.min(el.clientWidth / 100, el.clientHeight / TALL)))
    fit()
    const ro = new ResizeObserver(fit)
    ro.observe(el)
    return () => ro.disconnect()
  }, [])
  const kw = COL * u - 2.4 * u
  const kh = ROW * u - 5 * u
  const place = (d: KeyDef) => ({ x: (PAD + d.col * COL) * u + 1.2 * u, y: (KEYS_TOP + d.row * ROW) * u + 4.4 * u })
  // The arrow pad: four round keys in a diamond, over the top two rows of the last two columns.
  const cx = (PAD + 4 * COL) * u
  const cy = (KEYS_TOP + ROW) * u + 2 * u
  const r = ROW * 0.42 * u
  const pad: Record<string, [number, number]> = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }
  return (
    <div ref={box} className="w-full h-full flex items-center justify-center">
      <style>{`@keyframes calc-pulse { 0%, 100% { filter: brightness(1) } 50% { filter: brightness(1.25) } }`}</style>
      <div data-calculator className="relative shrink-0" style={{ width: 100 * u, height: TALL * u, borderRadius: 6 * u, background: BODY, boxShadow: '0 8px 24px rgba(15,23,42,0.35)' }}>
        <Display v={v} u={u} />
        {KEYS.map((d) => {
          const p = place(d)
          return <Key key={d.id} d={d} u={u} x={p.x} y={p.y} w={kw} h={d.tall ? kh + ROW * u : kh} lit={lit === d.id} litAbove={lit === d.id && litAbove} onPress={onPress} />
        })}
        {ARROWS.map((d) => {
          const [dx, dy] = pad[d.id]
          return <Key key={d.id} d={d} u={u} x={cx + dx * r * 1.25 - r * 0.62} y={cy + dy * r * 1.05 - r * 0.62} w={r * 1.24} h={r * 1.24} lit={lit === d.id} litAbove={false} onPress={onPress} round />
        })}
      </div>
    </div>
  )
}
