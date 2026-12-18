/**
 * The powers rules (Lan, Dec 18 2026). One number, n, and one operation:
 * × n, and ÷ n that undoes it exactly. It starts at n⁰, a single block.
 *
 *   × n   the column grows up out of the block          n¹
 *   × n   the square grows sideways out of the column   n²
 *   × n   the cube grows back out of the square         n³
 *   × n   the view zooms back until the whole cube is as small as the single
 *         block was: the cube is the block now. Then the column grows out of
 *         it (n⁴), the square (n⁵), the cube (n⁶), and so on.
 *
 * ÷ n is each of those backwards, and it goes on below n⁰: the view zooms in,
 * the block is a cube of n × n × n smaller blocks, and they come away layer by
 * layer (n⁻¹ is one layer: 1/n), then column by column, then block by block.
 *
 * So every third power is the same shape as the one three before it, and only
 * what a block stands for changes: that is the whole idea (n⁴ = n³ × n,
 * n⁵ = n³ × n², n⁶ = n³ × n³).
 *
 * Numbers are exact: whole ones as they are, the ones below one as fractions
 * (1/8), which every n has, with the decimal beside it where there is one.
 * Pure, so it is unit tested directly.
 */

export const MIN_BASE = 2
export const MAX_BASE = 100
/** The number voice reaches the decillions. */
const LIMIT = 10n ** 36n
/** Never more steps up than this, however small n is. */
const MOST_E = 36
/** As far below n⁰ as it goes: three zooms in. */
export const MIN_E = -9

/** The highest power of n it goes to. */
export function maxE(n: number): number {
  let e = 0
  for (let v = BigInt(n); v * BigInt(n) < LIMIT && e < MOST_E - 1; v *= BigInt(n)) e++
  return e + 1
}

/** An exact number: num / den. A power of n is n^e over 1, or 1 over n^-e. */
export interface Value {
  num: bigint
  den: bigint
}

export const power = (n: number, e: number): Value => (e >= 0 ? { num: BigInt(n) ** BigInt(e), den: 1n } : { num: 1n, den: BigInt(n) ** BigInt(-e) })
export const same = (a: Value, b: Value) => a.num === b.num && a.den === b.den

/**
 * Where he is: n^e. `cube`: a power that is a cube (e a multiple of three),
 * shown as the cube it was built as, n × n × n of the blocks before, and not
 * yet as the single block it becomes.
 */
export interface State {
  n: number
  e: number
  cube: boolean
}

export const start = (n: number): State => ({ n, e: 0, cube: false })

/** How many zooms out from the first block the blocks drawn now are (below zero: zooms in). */
export const levelOf = (s: State) => Math.floor(s.e / 3) - (s.cube ? 1 : 0)
/** What one block drawn now stands for. */
export const unitOf = (s: State): Value => power(s.n, 3 * levelOf(s))

export type Form = 'unit' | 'column' | 'square' | 'cube'
export function formOf(s: State): Form {
  const r = ((s.e % 3) + 3) % 3
  return r === 1 ? 'column' : r === 2 ? 'square' : s.cube ? 'cube' : 'unit'
}

/** The shape, in blocks: columns across, rows up, layers back. */
export interface Dims {
  cols: number
  rows: number
  deep: number
}
export function dimsOf(s: State): Dims {
  const f = formOf(s)
  return { cols: f === 'square' || f === 'cube' ? s.n : 1, rows: f === 'unit' ? 1 : s.n, deep: f === 'cube' ? s.n : 1 }
}

/** One part of doing a step. A zoom changes only what a block stands for; a grow or a shrink changes the number. */
export type Phase =
  | { kind: 'zoom'; dir: 'out' | 'in'; from: State; to: State }
  /** `axis`: which way the copies go (up, across, back). Growing, they come out of `from`; shrinking, they go back into `to`. */
  | { kind: 'grow' | 'shrink'; axis: 'rows' | 'cols' | 'deep'; from: State; to: State }

const AXIS = { column: 'rows', square: 'cols', cube: 'deep' } as const

/** × n: the phases it is done in, or null at the top. */
export function times(s: State): Phase[] | null {
  if (s.e >= maxE(s.n)) return null
  const out: Phase[] = []
  let from = s
  if (s.cube) {
    from = { ...s, cube: false }
    out.push({ kind: 'zoom', dir: 'out', from: s, to: from })
  }
  const e = s.e + 1
  const to: State = { n: s.n, e, cube: e % 3 === 0 }
  out.push({ kind: 'grow', axis: AXIS[formOf(to) as 'column' | 'square' | 'cube'], from, to })
  return out
}

/** ÷ n: the phases it is done in, or null at the bottom. */
export function divide(s: State): Phase[] | null {
  if (s.e <= MIN_E) return null
  const out: Phase[] = []
  let from = s
  if (formOf(s) === 'unit') {
    from = { ...s, cube: true }
    out.push({ kind: 'zoom', dir: 'in', from: s, to: from })
  }
  const to: State = { n: s.n, e: s.e - 1, cube: false }
  out.push({ kind: 'shrink', axis: AXIS[formOf(from) as 'column' | 'square' | 'cube'], from, to })
  return out
}

/** Where a step ends. */
export const after = (phases: Phase[]): State => phases[phases.length - 1].to

// --- Writing and saying -------------------------------------------------------------------------------

const SUPER: Record<string, string> = { '-': '⁻', 0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹' }
/** n^e as it is written: 2⁴, 10⁻³. */
export const written = (n: number, e: number) => `${n}${[...String(e)].map((c) => SUPER[c]).join('')}`

/** 16, 1,024, 1/8. */
export const fmt = (v: Value) => (v.den === 1n ? v.num.toLocaleString('en-US') : `${v.num.toLocaleString('en-US')}/${v.den.toLocaleString('en-US')}`)

/** How many decimal places a fraction's decimal can be written out to. */
export const MOST_PLACES = 9

/**
 * A fraction's decimal: 1/8 is 0.125 exactly; 1/3 never ends, so its first
 * places and a "…" (0.3333…). Null for a whole number. `exact` says which.
 */
export function decimal(v: Value): { text: string; exact: boolean } | null {
  if (v.den === 1n) return null
  let rest = v.num % v.den
  let digits = ''
  while (rest !== 0n && digits.length < MOST_PLACES) {
    rest *= 10n
    digits += (rest / v.den).toString()
    rest %= v.den
  }
  const whole = (v.num / v.den).toLocaleString('en-US')
  if (rest === 0n) return { text: `${whole}.${digits}`, exact: true }
  // Small enough that every place shown is a zero: shown as far as it was worked out.
  return { text: `${whole}.${/[1-9]/.test(digits.slice(0, 4)) ? digits.slice(0, 4) : digits}…`, exact: false }
}

/** A number sentence, token by token: numbers and the signs × ÷ =. */
export type Says = (Value | string)[]
export const sentence = (s: Says) => s.map((t) => (typeof t === 'string' ? t : fmt(t))).join(' ')

export interface Step {
  phases: Phase[]
  to: State
  /** 8 × 2 = 16, or 16 ÷ 2 = 8. */
  says: Says
  /** Guess first: the sentence with a ? in it, and the number that goes there. */
  ask: Says
  answer: Value
  /** For the progress log: 2^4 (he worked out the power), or 2^4÷2. */
  item: string
}

export function stepOf(s: State, op: '×' | '÷'): Step | null {
  const phases = op === '×' ? times(s) : divide(s)
  if (!phases) return null
  const to = after(phases)
  const [was, n, now] = [power(s.n, s.e), power(s.n, 1), power(to.n, to.e)]
  return { phases, to, says: [was, op, n, '=', now], ask: [was, op, n, '=', '?'], answer: now, item: op === '×' ? `${s.n}^${to.e}` : `${s.n}^${s.e}÷${s.n}` }
}

/** What it is made of now: 32 as 2 × 2 × 8 (a square of cubes of eight). Null for a single block, and for a column of ones (2 is only 2). */
export function madeOf(s: State): Says | null {
  const d = dimsOf(s)
  const sides = [d.cols, d.rows, d.deep].filter((x) => x > 1)
  const unit = unitOf(s)
  if (!sides.length || (sides.length === 1 && same(unit, power(1, 0)))) return null
  const out: Says = []
  for (const x of sides) out.push(power(x, 1), '×')
  if (same(unit, power(1, 0))) out.pop()
  else out.push(unit)
  return out
}

/** How much stands while it grows or shrinks: `k` of the copies there (3 × 8 = 24). */
export function partWay(phase: Phase, k: number): Says {
  const small = phase.kind === 'grow' ? phase.from : phase.to
  const one = power(small.n, small.e)
  const total: Value = one.den === 1n ? { num: one.num * BigInt(k), den: 1n } : lowest(BigInt(k), one.den)
  return [power(k, 1), '×', one, '=', total]
}

const gcd = (a: bigint, b: bigint): bigint => (b === 0n ? a : gcd(b, a % b))
function lowest(num: bigint, den: bigint): Value {
  const g = gcd(num, den)
  return { num: num / g, den: den / g }
}

/**
 * Guess first: the answer among three near misses, the ones the same
 * mistakes would make (added n and not multiplied, a step too far, a step
 * short, one copy too many or too few). In order, small to big.
 */
export function options(step: Step, s: State): Value[] {
  const n = BigInt(s.n)
  const was = power(s.n, s.e)
  const a = step.answer
  const up = (v: Value): Value => (v.den > 1n ? { num: 1n, den: v.den / n } : { num: v.num * n, den: 1n })
  const down = (v: Value): Value => (v.num > 1n ? { num: v.num / n, den: 1n } : { num: 1n, den: v.den * n })
  const tries: Value[] = [down(a), up(a)]
  if (a.den === 1n && was.den === 1n) {
    // Whole numbers: n added or taken, and a copy more or fewer.
    const [lo, hi] = a.num < was.num ? [a.num, was.num] : [was.num, a.num]
    tries.push({ num: lo + n, den: 1n }, { num: hi + lo, den: 1n }, { num: hi - lo, den: 1n }, { num: lo * (n + 1n), den: 1n }, { num: hi - n, den: 1n }, { num: a.num + 1n, den: 1n })
  } else {
    // Fractions: the pieces counted one too many or too few, and n added to how many there are.
    const d = a.den === 1n ? was.den : a.den
    tries.push({ num: 1n, den: d + n }, { num: 1n, den: d + 1n }, { num: 1n, den: d * n * n }, { num: 1n, den: d > 2n ? d - 1n : d + 2n })
  }
  const out: Value[] = [a]
  for (const t of tries) {
    if (out.length === 4) break
    if (t.num > 0n && !same(t, was) && !out.some((o) => same(o, t))) out.push(t)
  }
  // a/b < c/d exactly when ad < cb.
  return out.sort((x, y) => (x.num * y.den < y.num * x.den ? -1 : 1))
}
