/**
 * Number sets and the choice of which numbers get a block (spec 5.1 + 14.4).
 * Pure functions — no DOM, no physics — so they are unit tested directly.
 */

export type SetId =
  | 'integers'
  | 'odds'
  | 'evens'
  | 'primes'
  | 'squares'
  | 'triangular'
  | 'cubes'
  | `${'cubes' | 'squares'}${10 | 100 | 1000}`
  /** The common log table: 1–9, 10–90, 100–900 … — every step of each decade. */
  | 'logs'
  /** Powers of N, 2–10 ("pow3" = 1, 3, 9, 27 …) — the logarithmic sets. */
  | `pow${number}`
  /** Multiples of N, including 1–12 ("mult7" = 7, 14, 21 …) — skip counting. */
  | `mult${number}`

export const MULTIPLES = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]

export const multiplesSet = (n: number): SetId => `mult${n}`

/** One set button per multiple, labelled by its numbers — he picks by what he reads, not from a menu. */
export const MULTIPLE_SETS: Array<{ id: SetId; name: string; sample: string }> = MULTIPLES.map((n) => ({
  id: multiplesSet(n),
  name: `${n} times tables`,
  sample: `${n} ${2 * n} ${3 * n}`,
}))

/** N for a multiples set, else null. */
export function multipleOf(set: SetId): number | null {
  const m = /^mult(\d+)$/.exec(set)
  return m && Number(m[1]) > 0 ? Number(m[1]) : null
}

export const POWER_BASES = [2, 3, 4, 5, 6, 7, 8, 9, 10]

export const powersSet = (n: number): SetId => `pow${n}`

/** One set button per base, labelled by its first powers — as many as fit a phone-width button. */
export const POWER_SETS: Array<{ id: SetId; name: string; sample: string }> = POWER_BASES.map((n) => {
  const shown = ['1']
  for (let v = n; shown.length < 4 && [...shown, v].join(' ').length <= 9; v *= n) shown.push(String(v))
  return { id: powersSet(n), name: `Powers of ${n}`, sample: shown.join(' ') }
})

/** N for a powers set, else null. */
export function powerOf(set: SetId): number | null {
  const m = /^pow(\d+)$/.exec(set)
  return m && Number(m[1]) >= 2 ? Number(m[1]) : null
}

export const isCubeSet = (set: SetId) => set.startsWith('cubes')
export function setLabel(set: SetId, n: number) {
  const value = n.toLocaleString('en-US')
  return isCubeSet(set) ? value + ' = ' + icbrt(n).toLocaleString('en-US') + '³' : value
}

export const isSquareSet = (set: SetId) => set.startsWith('squares')
const sideStep = (set: SetId) => Number(/^(?:cubes|squares)(\d+)$/.exec(set)?.[1]) || 1

/** A larger step changes the rule and gets its own name and formula. */
export const SKIP_SETS: typeof SETS = [
  ...([10, 100, 1000] as const).flatMap(step => (['cubes', 'squares'] as const).map(family => ({
    id: `${family}${step}` as SetId,
    name: (family === 'cubes' ? 'Cubes' : 'Squares') + ' of ' + ({ 10: 'tens', 100: 'hundreds', 1000: 'thousands' })[step],
    sample: family === 'cubes' ? setLabel('cubes', step ** 3) : [1, 2, 3].map(i => i * step + '²').join(' '),
  }))),
  ...[100, 1000, 1_000_000, 1_000_000_000].map(n => ({
    id: multiplesSet(n), name: 'Multiples of ' + n.toLocaleString('en-US'), sample: n.toLocaleString('en-US') + ' × 1, 2, 3',
  })),
]

/** Set buttons carry sample numbers, because he reads numbers far better than words. */
export const SETS: Array<{ id: SetId; name: string; sample: string }> = [
  { id: 'integers', name: 'Integers', sample: '1 2 3 4 5' },
  { id: 'odds', name: 'Odds', sample: '1 3 5 7 9' },
  { id: 'evens', name: 'Evens', sample: '2 4 6 8 10' },
  { id: 'primes', name: 'Primes', sample: '2 3 5 7 11' },
  { id: 'squares', name: 'Square Club', sample: '1 4 9 16 25' },
  { id: 'triangular', name: 'Step Squad', sample: '1 3 6 10 15' },
  { id: 'cubes', name: 'Cube Club', sample: '27 = 3³' },
  { id: 'logs', name: 'Log table', sample: '1–9 × 10ⁿ' },
]

export const ALL_SETS = [...SETS, ...MULTIPLE_SETS, ...POWER_SETS, ...SKIP_SETS]

export interface NumberRange {
  from: number
  to: number
}

export const PRESETS: NumberRange[] = [
  { from: 1, to: 10 },
  { from: 1, to: 25 },
  { from: 1, to: 100 },
  { from: 1, to: 1_000 },
  { from: 1, to: 10_000 },
  { from: -3, to: 1_000_000 },
  { from: -3, to: 1_000_000_000 },
  { from: 1, to: 1_000_000_000_000 },
]

export const LIMIT = 1_000_000_000_000
/** A full Cube Club to 10,000³, including all the early cubes. */
export const MAX_MEMBERS = 10_000

// ---------------------------------------------------------------- primes

const SMALL_PRIMES = [2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37, 41, 43, 47]

function modPow(base: bigint, exp: bigint, mod: bigint): bigint {
  let result = 1n
  base %= mod
  while (exp > 0n) {
    if (exp & 1n) result = (result * base) % mod
    base = (base * base) % mod
    exp >>= 1n
  }
  return result
}

/**
 * Exact for every n the app can reach (|n| ≤ 10^12). Miller–Rabin runs in
 * BigInt: squaring a number near 10^12 overflows a double's 53-bit mantissa.
 */
export function isPrime(n: number): boolean {
  if (!Number.isInteger(n) || n < 2) return false
  for (const p of SMALL_PRIMES) {
    if (n === p) return true
    if (n % p === 0) return false
  }
  if (n < 47 * 47) return true
  if (n < 10_000_000) {
    for (let d = 53; d * d <= n; d += 2) if (n % d === 0) return false
    return true
  }
  // These bases make Miller–Rabin deterministic below 3.4 × 10^14.
  const N = BigInt(n)
  let d = N - 1n
  let s = 0
  while ((d & 1n) === 0n) {
    d >>= 1n
    s++
  }
  outer: for (const a of [2n, 3n, 5n, 7n, 11n, 13n, 17n]) {
    let x = modPow(a, d, N)
    if (x === 1n || x === N - 1n) continue
    for (let i = 1; i < s; i++) {
      x = (x * x) % N
      if (x === N - 1n) continue outer
    }
    return false
  }
  return true
}

function nextPrime(n: number): number {
  for (let x = Math.max(2, Math.ceil(n)); ; x++) if (isPrime(x)) return x
}

// ------------------------------------------------------- set arithmetic

function isqrt(n: number): number {
  let r = Math.floor(Math.sqrt(n))
  while (r * r > n) r--
  while ((r + 1) * (r + 1) <= n) r++
  return r
}

const tri = (m: number) => (m * (m + 1)) / 2

/** Integer cube root: largest m with m³ ≤ n. */
export function icbrt(n: number): number {
  let r = Math.round(Math.cbrt(n))
  while (r > 0 && r ** 3 > n) r--
  while ((r + 1) ** 3 <= n) r++
  return r
}

/** Largest m with tri(m) ≤ x. */
function triIndex(x: number): number {
  let m = Math.floor((Math.sqrt(8 * x + 1) - 1) / 2)
  while (tri(m) > x) m--
  while (tri(m + 1) <= x) m++
  return m
}

const isOdd = (n: number) => Math.abs(n % 2) === 1

/** Largest power of `base` ≤ x (x ≥ 1) — built by multiplying, so exact (no float logs). */
function powAtMost(base: number, x: number): number {
  let v = 1
  while (v * base <= x) v *= base
  return v
}

/** Exponent of an exact power: powIndex(2, 1024) = 10. */
function powIndex(base: number, v: number): number {
  let m = 0
  for (let p = 1; p < v; p *= base) m++
  return m
}

export function isMember(set: SetId, n: number): boolean {
  if (!Number.isInteger(n)) return false
  if (isCubeSet(set) || isSquareSet(set)) {
    if (n < 1) return false
    const side = isCubeSet(set) ? icbrt(n) : isqrt(n)
    return side % sideStep(set) === 0 && side ** (isCubeSet(set) ? 3 : 2) === n
  }
  const k = multipleOf(set)
  if (k) return n % k === 0
  const base = powerOf(set)
  if (base) return n >= 1 && powAtMost(base, n) === n
  switch (set) {
    case 'integers':
      return true
    case 'odds':
      return isOdd(n)
    case 'evens':
      return !isOdd(n)
    case 'primes':
      return isPrime(n)
    case 'triangular':
      return n >= 1 && tri(triIndex(n)) === n
    case 'logs':
      return n >= 1 && n % powAtMost(10, n) === 0
    default:
      return false
  }
}

/** Sets that have negative members (primes, the figurate sets and powers are positive only). */
const isSymmetric = (set: SetId) => set === 'integers' || set === 'odds' || set === 'evens' || multipleOf(set) !== null

/** Smallest member ≥ x. */
function firstAtOrAbove(set: SetId, x: number): number {
  x = Math.ceil(x)
  if (isCubeSet(set) || isSquareSet(set)) {
    const step = sideStep(set)
    const below = (isCubeSet(set) ? icbrt : isqrt)(Math.max(x, 1) - 1)
    return ((Math.floor(below / step) + 1) * step) ** (isCubeSet(set) ? 3 : 2)
  }
  const k = multipleOf(set)
  if (k) return Math.ceil(x / k) * k || 0 // never -0
  const base = powerOf(set)
  if (base) {
    if (x <= 1) return 1
    const p = powAtMost(base, x)
    return p === x ? p : p * base
  }
  switch (set) {
    case 'integers':
      return x
    case 'odds':
      return isOdd(x) ? x : x + 1
    case 'evens':
      return isOdd(x) ? x + 1 : x
    case 'primes':
      return nextPrime(x)
    case 'triangular':
      return tri(triIndex(Math.max(x, 1) - 1) + 1)
    case 'logs': {
      if (x <= 1) return 1
      const p = powAtMost(10, x)
      return Math.ceil(x / p) * p // 10p when x is past 9p
    }
    default:
      return x
  }
}

/** A block's symbolic form, drawn in its centre: a base with a raised or lowered index. */
export interface Notation {
  base: string
  sup?: string
  sub?: string
}

/**
 * The notation a set's block wears (the educational point of those sets):
 * Square Club 49 → 7², Step Squad 10 → T₄, Powers of 10 1000 → 10³,
 * Powers of 3 81 → 3⁴, Common logs 300 → 10²·⁴⁸. Other sets, and non-members, have none.
 */
export function notation(set: SetId, n: number): Notation | null {
  if (!isMember(set, n)) return null
  if (isCubeSet(set)) return { base: icbrt(n).toLocaleString('en-US'), sup: '3' }
  if (isSquareSet(set)) return { base: isqrt(n).toLocaleString('en-US'), sup: '2' }
  const k = multipleOf(set)
  if (k) return { base: `${k} × ${(n / k || 0).toLocaleString('en-US')}` }
  const base = powerOf(set)
  if (base) return { base: String(base), sup: String(powIndex(base, n)) }
  switch (set) {
    case 'triangular':
      return { base: 'T', sub: triIndex(n).toLocaleString('en-US') }
    case 'logs': {
      // A logarithm is the exponent: 300 ≈ 10^2.48. The whole part counts the
      // decade and the decimal repeats in each one (2 → .30, 20 → 1.30), the
      // pattern a log table shows. Exact powers stay whole (10³, never 10^2.99…).
      const k = powIndex(10, powAtMost(10, n))
      return powAtMost(10, n) === n ? { base: '10', sup: String(k) }
        : { base: '≈10', sup: (k + Math.log10(n / 10 ** k)).toFixed(2) }
    }
    default:
      return null
  }
}

/** Every member in [lo, hi], or null once there are more than `max`. */
export function enumerate(set: SetId, lo: number, hi: number, max: number): number[] | null {
  if (hi < lo) return []
  const selection = selectionFor(set, { from: lo, to: hi }, max)
  return selection.limited ? null : selection.values
}

/** An entire range is either playable or too large. Never fill the gaps
 * with milestones, even when a game's capacity is smaller than a preset. */
export function selectionFor(set: SetId, requested: NumberRange, cap = MAX_MEMBERS) {
  const from = Math.max(-LIMIT, Math.ceil(Math.min(requested.from, requested.to)))
  const to = Math.min(LIMIT, Math.floor(Math.max(requested.from, requested.to)))
  if (!Number.isSafeInteger(cap) || cap < 1 || cap > MAX_MEMBERS) throw new RangeError('Invalid set capacity')
  if (!Number.isSafeInteger(from) || !Number.isSafeInteger(to)) throw new RangeError('Invalid set bounds')
  const values: number[] = []
  if (from > to) return { range: { from, to }, values, limited: false }
  for (let v = firstAtOrAbove(set, from); v <= to; v = firstAtOrAbove(set, v + 1)) {
    if (values.length === cap) return { range: { from, to: values[cap - 1] }, values, limited: true }
    values.push(v)
  }
  return { range: { from, to }, values, limited: false }
}

/** Gameplay accepts only the complete range the picker has shown. */
export function spawnNumbers(set: SetId, range: NumberRange, cap = MAX_MEMBERS): number[] {
  const selection = selectionFor(set, range, cap)
  if (selection.limited) throw new RangeError('Choose a smaller range before starting')
  return selection.values
}

export function keepsSequence(set: SetId, range: NumberRange, cap = MAX_MEMBERS): boolean {
  const { limited, values } = selectionFor(set, range, cap)
  return !limited && values.length > 0
}

export const sameRange = (a: NumberRange, b: NumberRange) => a.from === b.from && a.to === b.to

/** Stop at a real term when necessary. Keep a sparse rule's full reach, e.g.
 * all thirteen powers of ten and all ten thousand cubes through a trillion. */
export function rangesFor(set: SetId, cap = MAX_MEMBERS, positiveOnly = false): NumberRange[] {
  const ranges: NumberRange[] = []
  const add = (from: number, to: number) => {
    const { range, values, limited } = selectionFor(set, { from, to }, cap)
    if (values.length && !ranges.some(r => sameRange(r, range))) ranges.push(range)
    return limited
  }
  const k = multipleOf(set)
  const ends = PRESETS.map(p => p.to)
  if (k) ends.push(12 * k)
  for (const to of ends.sort((a, b) => a - b)) {
    if (add(1, to)) break
  }
  if (!positiveOnly && isSymmetric(set)) {
    for (const p of PRESETS) if (p.from < 0 && add(p.from, p.to)) break
  }
  return ranges
}

/** A table opens on its twelve facts. Named large steps and powers open
 * on their complete run. Switching ordinary families keeps a suitable bound. */
export function defaultRange(set: SetId, cap = MAX_MEMBERS): NumberRange | null {
  const k = multipleOf(set)
  if (k && k <= 12) return { from: 1, to: Math.min(12, cap) * k }
  if (set === 'logs' || powerOf(set) || k || sideStep(set) > 1) {
    return selectionFor(set, { from: 1, to: LIMIT }, cap).range
  }
  return null
}
