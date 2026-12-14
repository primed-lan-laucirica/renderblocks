import { caps, KEY, type KeyId } from './calc/keys'

const FACE: Record<string, { bg: string; ink: string }> = {
  second: { bg: '#14b8a6', ink: '#042f2e' },
  digit: { bg: '#f1f5f9', ink: '#0f172a' },
  sum: { bg: '#3b82f6', ink: '#ffffff' },
  other: { bg: '#475569', ink: '#f8fafc' },
  arrow: { bg: '#64748b', ink: '#f8fafc' },
}

/**
 * A card's run of keys, drawn as the keys themselves, in order. A key that
 * follows 2nd carries the job printed above it (√ over x²), in the colour
 * of the 2nd key, as on the calculator. Those he has done are faded; the
 * one that is next has a ring. `from` on: the keys that only tidy up after
 * the answer, set a little apart.
 */
export function Strip({ keys, place, from, size = 40 }: { keys: KeyId[]; place: number; from?: number; size?: number }) {
  const list = caps(keys)
  return (
    <div className="flex flex-wrap items-end justify-center" style={{ gap: size * 0.14, rowGap: size * 0.2 }} data-strip={keys.join(' ')} data-place={place}>
      {list.map((cap, i) => {
        const d = KEY[cap.id]
        const face = FACE[d.kind]
        const label = d.small ?? d.label
        const done = place >= 0 && i < place
        const next = i === place
        const wide = label.length > 3
        return (
          <div key={i} className="flex flex-col items-center" style={{ marginLeft: from !== undefined && i === from ? size * 0.5 : 0, opacity: done ? 0.32 : from !== undefined && i >= from && !next ? 0.7 : 1 }}>
            <span className="font-bold whitespace-nowrap" style={{ fontSize: size * 0.3, height: size * 0.38, lineHeight: `${size * 0.38}px`, color: '#0d9488' }}>
              {cap.above ?? ''}
            </span>
            <span
              data-cap={cap.id}
              className="flex items-center justify-center font-extrabold whitespace-nowrap"
              style={{
                minWidth: size,
                height: size * 0.86,
                padding: `0 ${size * 0.12}px`,
                borderRadius: d.kind === 'arrow' ? size : size * 0.2,
                background: face.bg,
                color: face.ink,
                fontSize: size * (wide ? 0.3 : label.length > 2 ? 0.36 : 0.5),
                boxShadow: next ? '0 0 0 3px #fde047, 0 0 10px 2px #fde04799' : '0 2px 0 rgba(15,23,42,0.35)',
              }}
            >
              {label}
            </span>
          </div>
        )
      })}
    </div>
  )
}
