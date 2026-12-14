/** The short markup sums are written in (see Written.tsx), and a result line turned into it. */

export type Node = string | { kind: 'sup'; body: Node[] } | { kind: 'frac'; top: Node[]; bottom: Node[] } | { kind: 'root'; index: Node[]; body: Node[] }

/** Read from `i` to the brace that closes the group begun just before it. */
function group(s: string, i: number): [Node[], number] {
  const out: Node[] = []
  let text = ''
  const flush = () => {
    if (text) out.push(text)
    text = ''
  }
  while (i < s.length && s[i] !== '}') {
    if (s[i] === '^' && s[i + 1] === '{') {
      flush()
      const [body, j] = group(s, i + 2)
      out.push({ kind: 'sup', body })
      i = j + 1
    } else if (s[i] === '\\' && (s[i + 1] === 'f' || s[i + 1] === 'r') && s[i + 2] === '{') {
      flush()
      const [a, j] = group(s, i + 3)
      const [b, k] = group(s, j + 2)
      out.push(s[i + 1] === 'f' ? { kind: 'frac', top: a, bottom: b } : { kind: 'root', index: a, body: b })
      i = k + 1
    } else text += s[i++]
  }
  flush()
  return [out, i]
}

export const parse = (s: string): Node[] => group(s, 0)[0]

/** A result line as it would be written on paper: 56. is 56, 5/6 a fraction, 1.2543ᴇ04 is 1.2543 × 10⁴. */
export function writtenAnswer(shown: string): string {
  if (/[A-Za-z]{2}/.test(shown) || shown.includes('°')) return shown
  let s = shown.replace(/^-/, '−')
  const e = s.match(/^(.*)ᴇ(-?)(\d+)$/)
  if (e) return `${e[1].replace(/\.$/, '')} × 10^{${e[2] ? '−' : ''}${Number(e[3])}}`
  const mixed = s.match(/^(−?\d+)␣(\d+)\/(\d+)$/)
  if (mixed) return `${mixed[1]}\\f{${mixed[2]}}{${mixed[3]}}`
  const frac = s.match(/^(−?)(\d+)\/(\d+)$/)
  if (frac) return `${frac[1]}\\f{${frac[2]}}{${frac[3]}}`
  s = s.replace(/\.$/, '')
  return s
}
