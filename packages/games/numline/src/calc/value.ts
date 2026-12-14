/**
 * The calculator's numbers. Each is a float rounded to thirteen figures (as
 * the calculator keeps them: three more than it shows), and, while it is
 * still exact, the fraction it stands for, so that 1⌟2 + 1⌟3 is 5⌟6 and not
 * 0.8333333333.
 */

export type ErrKind = 'SYNTAX' | 'DOMAIN' | 'DIVIDE BY 0' | 'OVERFLOW' | 'ARGUMENT' | 'STAT' | 'DIM MISMATCH' | 'EQU LENGTH' | 'FRQ DOMAIN'

export class CalcError extends Error {
  kind: ErrKind
  constructor(kind: ErrKind) {
    super(kind)
    this.kind = kind
  }
}

export interface Val {
  v: number
  /** n / d in lowest terms (d > 0), while the amount is still exact. */
  q?: { n: number; d: number }
  /** A fraction was written somewhere in it, so it is shown as one. */
  fr?: boolean
  /** It was last shown top-heavy (7/2), so it is shown that way until turned back. */
  top?: boolean
  /** It was written top-heavy (7⌟2): turning it (►Ab/c◄►d/e) makes it mixed. */
  simple?: boolean
}

const LIMIT = 1e100
/** A whole number this big or bigger is no longer kept as an exact fraction. */
const EXACT = 1e12

/** Thirteen figures. */
export const round13 = (x: number) => (x === 0 || !Number.isFinite(x) ? x : Number(x.toPrecision(13)))

const gcd = (a: number, b: number): number => {
  a = Math.abs(a)
  b = Math.abs(b)
  while (b) [a, b] = [b, a % b]
  return a
}

export function num(v: number): Val {
  if (Number.isNaN(v)) throw new CalcError('DOMAIN')
  if (!Number.isFinite(v) || Math.abs(v) >= LIMIT) throw new CalcError('OVERFLOW')
  const r = round13(v)
  return Number.isInteger(r) && Math.abs(r) < EXACT ? { v: r, q: { n: r, d: 1 } } : { v: Math.abs(r) < 1e-99 ? 0 : r }
}

/** A number written with a point: not exact, so sums with it come out as decimals. */
export const dec = (v: number): Val => ({ v: num(v).v })

export function rat(n: number, d: number, fr = false): Val {
  if (d === 0) throw new CalcError('DIVIDE BY 0')
  if (d < 0) [n, d] = [-n, -d]
  const g = gcd(n, d) || 1
  n /= g
  d /= g
  if (Math.abs(n) >= EXACT || d >= EXACT) return { v: num(n / d).v }
  return { v: round13(n / d), q: { n, d }, fr: fr || undefined }
}

const both = (a: Val, b: Val) => (a.q && b.q ? ([a.q, b.q] as const) : null)
const fr = (a: Val, b: Val) => !!(a.fr || b.fr)

export function add(a: Val, b: Val): Val {
  const q = both(a, b)
  return q ? rat(q[0].n * q[1].d + q[1].n * q[0].d, q[0].d * q[1].d, fr(a, b)) : dec(a.v + b.v)
}
export function sub(a: Val, b: Val): Val {
  const q = both(a, b)
  return q ? rat(q[0].n * q[1].d - q[1].n * q[0].d, q[0].d * q[1].d, fr(a, b)) : dec(a.v - b.v)
}
export function mul(a: Val, b: Val): Val {
  const q = both(a, b)
  return q ? rat(q[0].n * q[1].n, q[0].d * q[1].d, fr(a, b)) : dec(a.v * b.v)
}
export function div(a: Val, b: Val): Val {
  if (b.v === 0) throw new CalcError('DIVIDE BY 0')
  const q = both(a, b)
  // (A whole number shared by a whole number is a decimal, 1 ÷ 4 = 0.25, unless a fraction was written.)
  if (q && (fr(a, b) || Number.isInteger(a.v / b.v))) return rat(q[0].n * q[1].d, q[0].d * q[1].n, fr(a, b))
  return dec(a.v / b.v)
}
export const neg = (a: Val): Val => (a.q ? rat(-a.q.n, a.q.d, a.fr) : dec(-a.v))

export function pow(a: Val, b: Val): Val {
  if (a.v === 0 && b.v < 0) throw new CalcError('DIVIDE BY 0')
  if (a.v === 0 && b.v === 0) throw new CalcError('DOMAIN')
  if (a.q && b.q && b.q.d === 1 && Math.abs(b.q.n) <= 64) {
    const k = Math.abs(b.q.n)
    const [n, d] = [a.q.n ** k, a.q.d ** k]
    if (Math.abs(n) < EXACT && d < EXACT) return b.q.n >= 0 ? rat(n, d, a.fr) : rat(d, n, a.fr)
  }
  if (a.v < 0 && !Number.isInteger(b.v)) {
    // A root of a number below zero: only the odd ones are there (−8 to the ⅓).
    const inv = 1 / b.v
    if (Math.abs(inv - Math.round(inv)) < 1e-9 && Math.abs(Math.round(inv)) % 2 === 1) return dec(-((-a.v) ** b.v))
    throw new CalcError('DOMAIN')
  }
  return dec(a.v ** b.v)
}

/** The x-th root of y. */
export function root(x: Val, y: Val): Val {
  if (x.v === 0) throw new CalcError('DIVIDE BY 0')
  if (y.v < 0 && !(Number.isInteger(x.v) && Math.abs(x.v) % 2 === 1)) throw new CalcError('DOMAIN')
  const r = y.v < 0 ? -((-y.v) ** (1 / x.v)) : y.v ** (1 / x.v)
  const whole = Math.round(r)
  // (A root that comes out whole is whole: 3 x√ 8 is 2, not 2.0000000000004.)
  return Math.abs(r - whole) < 1e-9 && x.q?.d === 1 && whole ** x.v === y.v ? num(whole) : dec(r)
}

export function sqrt(a: Val): Val {
  if (a.v < 0) throw new CalcError('DOMAIN')
  if (a.q) {
    const [n, d] = [Math.round(Math.sqrt(a.q.n)), Math.round(Math.sqrt(a.q.d))]
    if (n * n === a.q.n && d * d === a.q.d) return rat(n, d, a.fr)
  }
  return dec(Math.sqrt(a.v))
}

export function factorial(a: Val): Val {
  if (!Number.isInteger(a.v) || a.v < 0) throw new CalcError('DOMAIN')
  if (a.v > 69) throw new CalcError('OVERFLOW')
  let r = 1
  for (let i = 2; i <= a.v; i++) r *= i
  return num(r)
}

const whole = (a: Val) => Number.isInteger(a.v) && a.v >= 0

/** n things, r at a time, in order. */
export function nPr(n: Val, r: Val): Val {
  if (!whole(n) || !whole(r)) throw new CalcError('DOMAIN')
  if (r.v > n.v) return num(0)
  let out = 1
  for (let i = 0; i < r.v; i++) out *= n.v - i
  return num(out)
}
/** n things, r at a time, in any order. */
export function nCr(n: Val, r: Val): Val {
  if (!whole(n) || !whole(r)) throw new CalcError('DOMAIN')
  if (r.v > n.v) return num(0)
  const k = Math.min(r.v, n.v - r.v)
  let out = 1
  for (let i = 1; i <= k; i++) out = (out * (n.v - k + i)) / i
  return num(Math.round(out))
}
