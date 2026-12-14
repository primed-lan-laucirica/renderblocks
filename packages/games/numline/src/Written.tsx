import type { ReactNode } from 'react'
import { parse, type Node } from './notation'

/**
 * A sum as it is written on paper, as Symbols writes its signs: a raised
 * power, a fraction with its bar, a root with what it covers under its line.
 * Read from a short markup: ^{raised}, \f{top}{bottom}, \r{which root}{of
 * what}; everything else as it stands.
 */
function draw(nodes: Node[]): ReactNode {
  return nodes.map((n, i) => {
    if (typeof n === 'string') return <span key={i}>{n}</span>
    if (n.kind === 'sup')
      return (
        <sup key={i} style={{ fontSize: '0.58em', verticalAlign: '0.62em', lineHeight: 1 }}>
          {draw(n.body)}
        </sup>
      )
    if (n.kind === 'frac')
      return (
        <span key={i} className="inline-flex flex-col items-center align-middle" style={{ fontSize: '0.68em', lineHeight: 1.05, margin: '0 0.12em', verticalAlign: 'middle' }}>
          <span style={{ padding: '0 0.18em' }}>{draw(n.top)}</span>
          <span style={{ borderTop: '0.09em solid currentColor', padding: '0.04em 0.18em 0' }}>{draw(n.bottom)}</span>
        </span>
      )
    return (
      <span key={i} className="inline-flex items-start" style={{ margin: '0 0.05em' }}>
        {n.index.length > 0 && <span style={{ fontSize: '0.45em', lineHeight: 1, marginRight: '-0.35em', marginTop: '0.1em' }}>{draw(n.index)}</span>}
        <span>√</span>
        <span style={{ borderTop: '0.07em solid currentColor', marginTop: '0.13em', padding: '0 0.08em', lineHeight: 1.05 }}>{draw(n.body)}</span>
      </span>
    )
  })
}

export function Written({ sum, className, style }: { sum: string; className?: string; style?: React.CSSProperties }) {
  return (
    <span className={className} style={{ whiteSpace: 'pre-wrap', ...style }} data-written={sum}>
      {draw(parse(sum))}
    </span>
  )
}
