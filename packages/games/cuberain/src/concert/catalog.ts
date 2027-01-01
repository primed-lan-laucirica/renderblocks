import { RAIN_SET_BY_ID, toSup } from '@renderblocks/kernel'
import { label, LIMIT } from './sequence'

export type Diagram =
  | { kind: 'cube'; side: number }
  | { kind: 'square' | 'triangle' | 'oblong' | 'odd' | 'even' | 'shell' | 'pyramid' | 'fourth' | 'cubeSum'; side: number }
  | { kind: 'grid'; rows: number; cols: number; extra?: number }
  | { kind: 'copies'; count: number; unit: number }
  | { kind: 'split'; count: number }
  | { kind: 'binary'; digits: string }
  | { kind: 'fib'; a: number; b: number }

export interface Term {
  value: number
  places: number
  base: string
  detail: string
  held: string
  diagram: Diagram
}
export interface Series {
  id: string
  title: string
  min: number
  max: number
  limit: number
  sample: number
  key: string
  at: (position: number) => Term
  index: (position: number) => string
}

// The transport counts from one. The keypad uses the mathematical index (including zero).
function series(id: string, title: string, min: number, max: number, sample: number,
  make: (n: number) => Term, index: (n: number) => string = label): Series {
  return {
    id, title, min, max, sample: sample - min + 1, limit: max - min + 1,
    key: id === 'cubes' ? 'concertSide' : 'concert.' + id,
    at: p => make(p + min - 1), index: p => index(p + min - 1),
  }
}

function term(value: number, base: string, detail: string, held: string, diagram: Diagram, places = 0): Term {
  return { value, base, detail, held, diagram, places }
}
export const answerOf = (t: Term) => t.places ? t.value.toFixed(t.places).replace(/\.?0+$/, '') : label(t.value)
const times = (...parts: number[]) => parts.map(label).join(' × ')
const plus = (a: number, b: number) => label(a) + ' + ' + label(b)
const triangle = (n: number) => n * (n + 1) / 2
const pyramid = (n: number) => n * (n + 1) * (2 * n + 1) / 6
const fib = [0, 1]
for (let i = 2; i <= 78; i++) fib.push(fib[i - 1] + fib[i - 2])

function cube(n: number) {
  return term(n ** 3, label(n) + '³', times(n, n, n), label(n - 1) + '³ + ' + label(n ** 3 - (n - 1) ** 3),
    { kind: 'cube', side: n })
}
function square(n: number) {
  return term(n * n, label(n) + '²', times(n, n), plus((n - 1) ** 2, 2 * n - 1), { kind: 'square', side: n })
}

function powers(base: number, title: string, max: number) {
  const notation = (n: number) => base + toSup(n)
  return series('power' + base, title, 0, max, 3, n => {
    const unit = n ? base ** (n - 1) : 1
    return term(base ** n, notation(n), n ? times(unit, base) : '1',
      n ? notation(n - 1) + ' × ' + base : '1', { kind: 'copies', count: n ? base : 1, unit })
  }, notation)
}

function fractions(base: number, title: string, max: number) {
  const notation = (n: number) => base + toSup(-n)
  return series('split' + base, title, 0, max, 3, n => term(1 / base ** n, notation(n),
    '1 / ' + label(base ** n), base + toSup(1 - n) + ' ÷ ' + base, { kind: 'split', count: n ? base : 1 }, n), notation)
}

// Keep the small lookup tables off the app startup path.
let lists: { primes: number[]; composites: number[] } | undefined
function numbers() {
  if (lists) return lists
  const marked = new Uint8Array(105_000)
  const primes: number[] = [], composites: number[] = []
  for (let i = 2; i < marked.length && primes.length < LIMIT; i++) {
    if (marked[i]) {
      if (composites.length < LIMIT) composites.push(i)
    } else {
      primes.push(i)
      for (let j = i * i; j < marked.length; j += i) marked[j] = 1
    }
  }
  return lists = { primes, composites }
}

function factors(value: number, base: string) {
  let rows = 1, count = 0
  for (let i = 1; i * i <= value; i++) {
    if (value % i) continue
    rows = i
    count += i * i === value ? 1 : 2
  }
  const cols = value / rows
  return term(value, base, times(rows, cols), count + (count === 1 ? ' factor' : ' factors'),
    { kind: 'grid', rows, cols })
}

function recordNumbers() {
  const counts = new Uint16Array(LIMIT + 1)
  const records = [1]
  for (let d = 1; d <= LIMIT; d++) {
    for (let k = d; k <= LIMIT; k += d) counts[k]++
    if (counts[d] > counts[records[records.length - 1]]) records.push(d)
  }
  return records
}
const records = recordNumbers()
const position = (n: number) => '#' + label(n)
const ordinal = (name: string, n: number) => name + ' ' + position(n)
const primes = series('primes', 'Primes', 1, LIMIT, 6, n => {
  const p = numbers().primes[n - 1]
  const rows = Math.floor(Math.sqrt(p)), cols = Math.floor(p / rows), extra = p % rows
  return term(p, ordinal('Prime', n), times(1, p), times(rows, cols) + (extra ? ' + ' + extra : ''),
    { kind: 'grid', rows, cols, extra })
}, position)

export const groups = [
  { title: 'Favorites', items: [
    series('cubes', 'Cube Concert', 1, LIMIT, 3, cube, n => label(n) + '³'),
    series('squares', 'Squares', 1, 1_000_000, 5, square, n => label(n) + '²'),
    powers(2, 'Doubles', 40),
    primes,
  ] },
  { title: 'Pairs and rows', items: [
    series('odds', 'Odds', 1, LIMIT, 5, n => term(2 * n - 1, ordinal('Odd', n), plus(n, n - 1),
      label(n) + '² − ' + label(n - 1) + '²', { kind: 'odd', side: n }), position),
    series('evens', 'Evens', 1, LIMIT, 5, n => term(2 * n, ordinal('Even', n), times(2, n), plus(n, n),
      { kind: 'even', side: n }), position),
    series('triangles', 'Triangles', 1, LIMIT, 5, n => term(triangle(n), 'T(' + label(n) + ')',
      times(n, n + 1) + ' ÷ 2', plus(triangle(n - 1), n), { kind: 'triangle', side: n })),
    series('oblongs', 'Oblongs', 1, LIMIT, 5, n => term(n * (n + 1), times(n, n + 1),
      plus(triangle(n), triangle(n)), plus(n * (n - 1), n * 2), { kind: 'oblong', side: n })),
  ] },
  { title: 'Multiply and split', items: [
    powers(3, 'Triples', 33), powers(10, 'Powers of ten', 15), fractions(2, 'Halves', 20),
    series('binary', 'Binary', 0, 65_535, 13, n => {
      const digits = n.toString(2)
      return term(n, digits + '₂', 'Base 2', label(n - 1) + ' + 1', { kind: 'binary', digits })
    }),
  ] },
  { title: 'Layers', items: [
    series('shells', 'Cube shells', 1, LIMIT, 4, n => term(n ** 3 - (n - 1) ** 3, label(n) + '³ − ' + label(n - 1) + '³',
      'New blocks', times(3, n, n - 1) + ' + 1', { kind: 'shell', side: n })),
    series('sumSquares', 'Sum of squares', 1, LIMIT, 5, n => term(pyramid(n), n === 1 ? '1²' : n === 2 ? '1² + 2²' : '1² + … + ' + label(n) + '²', 'Square pyramid',
      plus(pyramid(n - 1), n ** 2), { kind: 'pyramid', side: n })),
    series('sumCubes', 'Sum of cubes', 1, LIMIT, 4, n => term(triangle(n) ** 2, n === 1 ? '1³' : n === 2 ? '1³ + 2³' : '1³ + … + ' + label(n) + '³', label(triangle(n)) + '²',
      plus(triangle(n - 1) ** 2, n ** 3), { kind: 'cubeSum', side: n })),
    series('fourth', 'Fourth powers', 1, 1000, 3, n => term(n ** 4, label(n) + '⁴', times(n ** 2, n ** 2),
      '(' + label(n) + '²)²', { kind: 'fourth', side: n }), n => label(n) + '⁴'),
  ] },
  { title: 'More patterns', items: [
    series('composites', 'Composites', 1, LIMIT, 7, n => factors(numbers().composites[n - 1], ordinal('Composite', n)), position),
    series('records', 'Factor records', 1, records.length, 6, n => factors(records[n - 1], ordinal('Record', n)), position),
    series('factorials', 'Factorials', 0, 18, 5, n => {
      let unit = 1
      for (let i = 2; i < n; i++) unit *= i
      return term((n || 1) * unit, n + '!', n ? times(unit, n) : '1', n ? (n - 1) + '! × ' + n : '0! = 1',
        { kind: 'copies', count: n || 1, unit })
    }, n => n + '!'),
    series('fib', 'Fibonacci', 0, 78, 7, n => {
      const a = fib[n - 2] ?? 0, b = n === 1 ? 1 : fib[n - 1] ?? 0
      return term(fib[n], 'F(' + n + ')', n < 2 ? label(n) : plus(a, b),
        n < 2 ? label(n) : 'F(' + (n - 2) + ') + F(' + (n - 1) + ')', { kind: 'fib', a, b })
    }),
  ] },
]

// Reuse the original dimensions and Sneeze² milestones. Every variation runs
// through the same concert, keypad, speech and cue clock as the main choices.
const range = (id: string) => RAIN_SET_BY_ID.rects.ranges.find(r => r.id === 'rects:' + id)!.characters
const mixed = ['small', 'med', 'big'].flatMap(range).sort((a, b) => a.value - b.value)
const milestones = RAIN_SET_BY_ID.squares.ranges.find(r => r.id === 'squares:ratot')!.characters
function rectangle(rows: number, cols: number) {
  return term(rows * cols, times(rows, cols), 'Area', times(rows, cols - 1) + ' + ' + label(rows),
    { kind: 'grid', rows, cols })
}

export const variations = [
  series('tinyCubes', 'Decimal cubes', 1, 10, 4, n => {
    const k = 11 - n, side = k / 10
    return term(k ** 3 / 1000, side + '³', [side, side, side].join(' × '), label(k ** 3) + ' ÷ 1,000',
      { kind: 'cube', side: k }, 3)
  }, n => (11 - n) / 10 + '³'),
  series('tinySquares', 'Decimal squares', 1, 19, 6, n => {
    const k = n <= 10 ? 11 - n : 20 - n, unit = n <= 10 ? 10 : 100, side = k / unit
    return term(k ** 2 / unit ** 2, side + '²', side + ' × ' + side, label(k ** 2) + ' ÷ ' + label(unit ** 2),
      { kind: 'square', side: k }, 4)
  }, position),
  series('tinySteps', 'Decimal steps', 1, 10, 6, n => {
    const k = 11 - n
    return term(triangle(k) / 10, 'T(' + k + ') ÷ 10', k === 1 ? '1 tenth' : label(triangle(k)) + ' tenths',
      triangle(k - 1) / 10 + ' + ' + k / 10, { kind: 'triangle', side: k }, 1)
  }, position),
  fractions(10, 'Tenths', 15),
  powers(5, 'Powers of five', 22),
  series('milestones', 'Sneeze²', 1, milestones.length, 2, n => square(Math.round(Math.sqrt(milestones[n - 1].value))), position),
  series('factors', 'Factor pairs', 1, 100_000, 24, n => {
    const t = factors(n, '')
    return { ...t, base: t.detail, detail: t.held, held: '1 × ' + label(n) }
  }),
  series('golden', 'Golden rectangles', 2, LIMIT, 5, n => rectangle(n, Math.round(n * (1 + Math.sqrt(5)) / 2))),
  series('ladder', 'Fibonacci rectangles', 3, 38, 6, n => rectangle(fib[n], fib[n + 1])),
  series('mixed', 'Giant rectangles', 1, mixed.length, 3, n => {
    const { rows, cols } = mixed[n - 1]
    return rectangle(rows, cols)
  }, position),
]
