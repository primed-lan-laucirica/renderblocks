import type { Ref } from 'react'
import { PROMPT, RUBBER, TEXT, pathOf, showsExample, type Layout, type Stroke } from './model'

const CHALK = '#F8FAFC'
/** How thick his chalk is, in box sides. */
export const NIB = 0.06
const FONT = 'Nunito, system-ui, sans-serif'

/**
 * The page: empty boxes drawn in chalk, the example of each written directly
 * above it, and his writing. Nothing but his writing is ever drawn in a box;
 * the box whose turn it is has a brighter edge, and its example is yellow.
 * A line with gaps has its written-in parts in chalk beside the boxes, with
 * nothing above a gap unless `answers`; a picture or heading sits at the top.
 */
export function Page({ lay, ink, live, current, examples = true, answers = false, eraser, svgRef, className, ...rest }: { lay: Layout; ink: Stroke[]; live?: number[] | null; current?: number; examples?: boolean; answers?: boolean; /** Where the eraser is being rubbed. */ eraser?: { x: number; y: number } | null; svgRef?: Ref<SVGSVGElement>; className?: string } & React.SVGProps<SVGSVGElement>) {
  const line = current !== undefined ? lay.boxes[current]?.item : undefined
  // (The baseline sits far enough above the box that a tail, as on p or j, stays out of it.)
  return (
    <svg ref={svgRef} viewBox={`0 0 ${lay.w} ${lay.h}`} className={className} {...rest}>
      {lay.cue && (
        <text data-cue x={lay.cue.x} y={lay.cue.y} dominantBaseline="central" textAnchor="middle" fontFamily={FONT} fontWeight={800} fontSize={lay.cue.heading ? 0.9 : 1} fill={CHALK}>
          {lay.cue.heading ?? lay.cue.picture}
        </text>
      )}
      <g fontFamily={FONT} fontWeight={800} textAnchor="middle" dominantBaseline="central" fontSize={TEXT}>
        {lay.texts.map((t, i) => (
          <text key={i} data-text={t.item} x={t.x} y={t.y} fill={CHALK} fillOpacity={t.item === line ? 1 : 0.85}>
            {t.s}
          </text>
        ))}
      </g>
      {examples && (
        <g fontFamily={FONT} fontWeight={800} textAnchor="middle">
          {lay.boxes.map((b, i) =>
            showsExample(b, answers) ? (
              <text key={i} data-example={i} x={b.x + b.w / 2} y={b.y - 0.17} fontSize={PROMPT * 0.78} fill={i === current ? '#FDE047' : CHALK} fillOpacity={i === current ? 1 : 0.8}>
                {b.ch}
              </text>
            ) : null,
          )}
        </g>
      )}
      {lay.boxes.map((b, i) => (
        <rect key={i} data-box={i} data-current={i === current || undefined} x={b.x} y={b.y} width={b.w} height={1} rx={0.03} fill={i === current ? 'rgba(253,224,71,0.07)' : 'none'} stroke={i === current ? '#FDE047' : CHALK} strokeOpacity={i === current ? 1 : 0.75} strokeWidth={i === current ? 0.045 : 0.025} />
      ))}
      <g fill="none" stroke={CHALK} strokeWidth={NIB} strokeLinecap="round" strokeLinejoin="round" strokeOpacity={0.95}>
        {ink.map((k, i) => (
          <path key={i} d={pathOf(k.pts)} />
        ))}
        {live && live.length >= 2 && <path d={pathOf(live)} />}
      </g>
      {eraser && <circle data-eraser cx={eraser.x} cy={eraser.y} r={RUBBER} fill="rgba(248,250,252,0.18)" stroke={CHALK} strokeOpacity={0.7} strokeWidth={0.015} />}
    </svg>
  )
}
