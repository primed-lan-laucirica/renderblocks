/**
 * The decks: what his calculator can do, one kind of thing a deck, in the
 * order of the Symbols road (equals; add and subtract; times; divide and
 * fractions; brackets; powers; roots; decimals and percent; letters for
 * numbers; π and angles; logs; factorial; chance and statistics), with the
 * same rule: no key is used in a deck before the deck that is about it.
 *
 * A card is a sum as it is written and the keys that work it out on the
 * TI-30X IIS. Its answer is not written here: it is whatever the calculator
 * (calc/machine.ts) shows after those keys.
 */
import type { KeyId } from './calc/keys'
import { press, START, view, type Calc } from './calc/machine'

export interface Card {
  /** The sum, written as on paper (Written.tsx reads ^{ }, \f{ }{ }, \r{ }{ } and \s{ }). */
  sum: string
  keys: KeyId[]
  /** How many of the keys it takes for the answer to be on the display (the rest tidy up); all of them, if not given. */
  at?: number
  /** The answer is a matter of chance: the card shows what his calculator gives. */
  open?: boolean
}

export interface Deck {
  id: string
  stage: string
  title: string
  /** The keys this deck is about (a second job as "2nd sq"): from here on, later decks may use them. */
  teaches: string[]
  cards: Card[]
}

// ── writing keys down ────────────────────────────────────────────────────

/** Shorthand for a run of keys: digits as they are, signs for the four sums, names for the second jobs. `|` marks where the answer shows. */
const NAMES: Record<string, KeyId[]> = {
  '+': ['add'],
  '-': ['sub'],
  '*': ['mul'],
  '/': ['div'],
  '=': ['enter'],
  '^': ['pow'],
  '(': ['lpar'],
  ')': ['rpar'],
  '~': ['neg'],
  '<': ['left'],
  '>': ['right'],
  sqrt: ['2nd', 'sq'],
  root: ['2nd', 'pow'],
  ANS: ['2nd', 'neg'],
  EE: ['2nd', 'inv'],
  '%': ['2nd', 'lpar'],
  ',': ['2nd', 'rpar'],
  INS: ['2nd', 'del'],
  FD: ['2nd', 'prb'],
  ABDE: ['2nd', 'abc'],
  '10^': ['2nd', 'log'],
  'e^': ['2nd', 'ln'],
  asin: ['2nd', 'sin'],
  acos: ['2nd', 'cos'],
  atan: ['2nd', 'tan'],
  HYP: ['2nd', 'pi'],
  K: ['2nd', 'div'],
  RCL: ['2nd', 'sto'],
  CLRVAR: ['2nd', 'memvar'],
  STAT: ['2nd', 'data'],
  EXIT: ['2nd', 'statvar'],
  FIX: ['2nd', 'dot'],
  SCI: ['2nd', 'drg'],
  RP: ['2nd', 'dms'],
  RESET: ['2nd', '0'],
  OFF: ['2nd', 'on'],
  HOME: ['2nd', 'left'],
  END: ['2nd', 'right'],
}

function keysOf(s: string): { keys: KeyId[]; at?: number } {
  const keys: KeyId[] = []
  let at: number | undefined
  for (const t of s.split(/\s+/).filter(Boolean)) {
    if (t === '|') at = keys.length
    else if (NAMES[t]) keys.push(...NAMES[t])
    else if (/^[\d.]+$/.test(t)) keys.push(...[...t].map((ch) => (ch === '.' ? 'dot' : ch) as KeyId))
    else keys.push(t as KeyId)
  }
  return { keys, at }
}

const c = (sum: string, keys: string, open = false): Card => ({ sum, ...keysOf(keys), ...(open ? { open } : {}) })

/** A number as its keys (a minus sign is the (−) key). */
const n = (x: number | string) => String(x).replace('-', '~ ')
/** A number as it is written. */
const w = (x: number | string) => String(x).replace('-', '−')
const SIGN: Record<string, string> = { '+': '+', '-': '−', '*': '×', '/': '÷' }
/** a ∘ b = */
const two = (a: number | string, op: '+' | '-' | '*' | '/', b: number | string) => c(`${w(a)} ${SIGN[op]} ${w(b)}`, `${n(a)} ${op} ${n(b)} =`)
const pairs = (op: '+' | '-' | '*' | '/', list: [number | string, number | string][]) => list.map(([a, b]) => two(a, op, b))

// ── the decks ────────────────────────────────────────────────────────────

const DIGITS = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9']

const numbers: Deck = {
  id: 'numbers',
  stage: 'First keys',
  title: 'Numbers and ENTER',
  teaches: [...DIGITS, 'enter', 'on', 'clear'],
  cards: [
    c('7', 'on 7 ='),
    c('3', '3 ='),
    c('10', '10 ='),
    c('25', '25 ='),
    c('99', '99 ='),
    c('100', '100 ='),
    c('365', '365 ='),
    c('1000', '1000 ='),
    c('2026', '2026 ='),
    c('8', '5 clear 8 ='),
    c('40', '14 clear 40 ='),
    c('12345', '12345 ='),
    c('100000', '100000 ='),
    c('1000000', '1000000 ='),
    c('987654321', '987654321 ='),
    c('1234567890', '1234567890 ='),
  ],
}

const add: Deck = {
  id: 'add',
  stage: 'First keys',
  title: 'Add',
  teaches: ['add'],
  cards: [
    ...pairs('+', [[1, 1], [2, 3], [5, 5], [6, 4], [9, 8], [7, 7], [12, 7], [25, 25], [50, 50], [57, 44], [68, 79], [99, 1], [125, 375], [999, 1], [1234, 4321], [9999, 9999]]),
    c('1 + 2 + 3', '1 + 2 + 3 ='),
    c('10 + 20 + 30 + 40', '10 + 20 + 30 + 40 ='),
  ],
}

const fix: Deck = {
  id: 'fix',
  stage: 'First keys',
  title: 'Fix it: DEL and the arrows',
  teaches: ['del', 'left', 'right', '2nd', '2nd del', '2nd left', '2nd right'],
  cards: [
    c('53', '35 del del 53 ='),
    c('71', '17 del del 71 ='),
    c('4 + 6', '4 + 9 del 6 ='),
    c('12 + 30', '12 + 3 del 30 ='),
    c('8 + 2', '8 + + del 2 ='),
    c('20 + 5', '20 + 59 del ='),
    c('41 + 5', '46 + 5 < < < 1 ='),
    c('15 + 15', '15 + 25 < < 1 ='),
    c('90 + 9', '80 + 9 < < < < 9 ='),
    c('31 + 26', '36 + 21 < < < < 1 > > 6 ='),
    c('7 + 3', '7 + 13 < < del ='),
    c('50 + 5', '500 + 5 < < < del ='),
    c('123 + 4', '13 + 4 < < < INS 2 ='),
    c('305 + 5', '35 + 5 < < < INS 0 ='),
    c('1000 + 1', '100 + 1 < < INS 0 ='),
    c('64 + 1', '54 + 1 HOME 6 ='),
    c('22 + 78', '22 + 7 HOME END 8 ='),
    c('9 + 9', '6 + 6 HOME 9 > 9 ='),
  ],
}

const take: Deck = {
  id: 'take',
  stage: 'First keys',
  title: 'Take away',
  teaches: ['sub'],
  cards: [
    ...pairs('-', [[2, 1], [5, 3], [10, 4], [9, 9], [15, 8], [20, 7], [50, 25], [100, 1], [57, 44], [83, 38], [100, 64], [365, 65], [1000, 1], [1000, 999], [5000, 1234], [10000, 1]]),
    c('20 − 5 − 5', '20 - 5 - 5 ='),
    c('100 − 50 + 25', '100 - 50 + 25 ='),
  ],
}

const times: Deck = {
  id: 'times',
  stage: 'First keys',
  title: 'Times',
  teaches: ['mul'],
  cards: [
    ...pairs('*', [[2, 2], [3, 4], [5, 5], [6, 7], [7, 8], [9, 9], [8, 12], [12, 12], [10, 10], [25, 4], [11, 11], [15, 15], [20, 30], [99, 99], [111, 111], [125, 8], [1001, 7]]),
    c('2 × 3 × 4', '2 * 3 * 4 ='),
    c('12345679 × 9', '12345679 * 9 ='),
  ],
}

const divide: Deck = {
  id: 'divide',
  stage: 'First keys',
  title: 'Divide',
  teaches: ['div'],
  cards: [
    ...pairs('/', [[4, 2], [9, 3], [20, 5], [56, 8], [81, 9], [144, 12], [100, 10], [100, 4], [1000, 8], [625, 25], [10000, 100], [1, 2], [1, 4], [3, 4], [1, 8], [1, 3], [2, 3], [22, 7]]),
    c('100 ÷ 2 ÷ 5', '100 / 2 / 5 ='),
  ],
}

/** The answer carries on: a sign first means "the last answer, and then…", and ENTER again does the same again. */
const last: Deck = {
  id: 'ans',
  stage: 'First keys',
  title: 'Carry on from the answer',
  teaches: ['2nd neg'],
  cards: [
    c('5 + 3, then + 2', '5 + 3 = + 2 ='),
    c('10 − 4, then × 3', '10 - 4 = * 3 ='),
    c('6 × 6, then ÷ 4', '6 * 6 = / 4 ='),
    c('1, + 1, + 1, + 1', '1 = + 1 = = ='),
    c('2, + 2, + 2, + 2, + 2', '2 = + 2 = = = ='),
    c('5, + 5, + 5, + 5, + 5', '5 = + 5 = = = ='),
    c('10, + 10, + 10, + 10', '10 = + 10 = = ='),
    c('7, + 7, + 7, + 7, + 7', '7 = + 7 = = = ='),
    c('100, − 10, − 10, − 10', '100 = - 10 = = ='),
    c('1, × 2, × 2, × 2, × 2', '1 = * 2 = = = ='),
    c('1, × 2 ten times', '1 = * 2 = = = = = = = = = ='),
    c('1, × 3, × 3, × 3, × 3', '1 = * 3 = = = ='),
    c('1, × 10, × 10, × 10, × 10', '1 = * 10 = = = ='),
    c('64, ÷ 2, ÷ 2, ÷ 2', '64 = / 2 = = ='),
    c('1000, ÷ 10, ÷ 10, ÷ 10', '1000 = / 10 = = ='),
    c('8 + 4, then 20 − Ans', '8 + 4 = 20 - ANS ='),
    c('3 × 3, then Ans × Ans', '3 * 3 = ANS * ANS ='),
    c('9 + 1, then 100 ÷ Ans', '9 + 1 = 100 / ANS ='),
  ],
}

const back: Deck = {
  id: 'back',
  stage: 'First keys',
  title: 'Go back: ▲ and ▼',
  teaches: ['up', 'down', '2nd down'],
  cards: [
    c('2 + 2, again', '2 + 2 = clear up ='),
    c('7 × 8, again', '7 * 8 = clear up ='),
    c('5 + 5, then 5 + 6', '5 + 5 = up del 6 ='),
    c('9 × 9, then 9 × 8', '9 * 9 = up del 8 ='),
    c('10 − 1, then 10 − 2', '10 - 1 = up del 2 ='),
    c('12 + 12, then 12 + 13', '12 + 12 = up del 3 ='),
    c('4 × 4, then 5 × 4', '4 * 4 = up HOME 5 ='),
    c('30 + 1, then 40 + 1', '30 + 1 = up HOME 4 ='),
    c('1 + 1, 2 + 2, then 1 + 1 again', '1 + 1 = 2 + 2 = up up ='),
    c('3 × 3, 4 × 4, then 3 × 3 again', '3 * 3 = 4 * 4 = up up ='),
    c('6 + 1, back to it, then away: 9', '6 + 1 = up 2nd down 9 ='),
    c('8 − 3, 9 − 3, then 9 − 3 again', '8 - 3 = 9 - 3 = up up down ='),
    c('20 ÷ 4, then 20 ÷ 5', '20 / 4 = up del 5 ='),
    c('100 − 1, then 100 − 11', '100 - 1 = up 1 ='),
    c('25 × 2, then 25 × 20', '25 * 2 = up 0 ='),
  ],
}

const order: Deck = {
  id: 'order',
  stage: 'Brackets',
  title: 'Times before plus',
  teaches: [],
  cards: [
    c('2 + 3 × 4', '2 + 3 * 4 ='),
    c('3 × 4 + 2', '3 * 4 + 2 ='),
    c('1 + 2 × 3', '1 + 2 * 3 ='),
    c('10 − 2 × 3', '10 - 2 * 3 ='),
    c('10 + 10 ÷ 2', '10 + 10 / 2 ='),
    c('20 − 12 ÷ 4', '20 - 12 / 4 ='),
    c('5 × 5 + 5 × 5', '5 * 5 + 5 * 5 ='),
    c('2 × 3 + 4 × 5', '2 * 3 + 4 * 5 ='),
    c('100 − 9 × 9', '100 - 9 * 9 ='),
    c('1 + 1 × 1 + 1', '1 + 1 * 1 + 1 ='),
    c('6 + 6 ÷ 6', '6 + 6 / 6 ='),
    c('8 ÷ 2 × 4', '8 / 2 * 4 ='),
    c('7 + 7 × 7', '7 + 7 * 7 ='),
    c('12 × 12 − 44', '12 * 12 - 44 ='),
    c('50 + 50 × 2', '50 + 50 * 2 ='),
    c('3 + 4 × 5 − 6', '3 + 4 * 5 - 6 ='),
  ],
}

const brackets: Deck = {
  id: 'brackets',
  stage: 'Brackets',
  title: 'Brackets first',
  teaches: ['lpar', 'rpar'],
  cards: [
    c('(2 + 3) × 4', '( 2 + 3 ) * 4 ='),
    c('(1 + 2) × 3', '( 1 + 2 ) * 3 ='),
    c('(10 − 2) × 3', '( 10 - 2 ) * 3 ='),
    c('(10 + 10) ÷ 2', '( 10 + 10 ) / 2 ='),
    c('2 × (3 + 4)', '2 * ( 3 + 4 ) ='),
    c('20 ÷ (2 + 3)', '20 / ( 2 + 3 ) ='),
    c('(5 + 5) × (5 + 5)', '( 5 + 5 ) * ( 5 + 5 ) ='),
    c('(9 − 1) ÷ (5 − 1)', '( 9 - 1 ) / ( 5 - 1 ) ='),
    c('100 − (40 + 50)', '100 - ( 40 + 50 ) ='),
    c('(7 + 7) × 7', '( 7 + 7 ) * 7 ='),
    c('3(4 + 3)', '3 ( 4 + 3 ) ='),
    c('2(5 + 5)', '2 ( 5 + 5 ) ='),
    c('(2 + 3)(4 + 1)', '( 2 + 3 ) ( 4 + 1 ) ='),
    c('(1 + (2 + 3)) × 4', '( 1 + ( 2 + 3 ) ) * 4 ='),
    c('2 × (3 + 4', '2 * ( 3 + 4 ='),
    c('10 × (10 − (1 + 1', '10 * ( 10 - ( 1 + 1 ='),
  ],
}

/** Every square and every cube from 1 to 50, in order (Lan, Dec 13: he knows his squares to 30 and his cubes to 22 by heart, and putting each one in is the fun), a deck for each half. */
const upTo = (from: number, to: number) => Array.from({ length: to - from + 1 }, (_, i) => from + i)
const square = (b: number) => c(`${b}^{2}`, `${b} sq =`)
const cube = (b: number) => c(`${b}^{3}`, `${b} ^ 3 =`)

const squares: Deck = { id: 'squares', stage: 'Powers and roots', title: 'Squares: 1² to 25²', teaches: ['sq'], cards: upTo(1, 25).map(square) }
const squares2: Deck = { id: 'squares2', stage: 'Powers and roots', title: 'Squares: 26² to 50²', teaches: [], cards: upTo(26, 50).map(square) }
const cubes: Deck = { id: 'cubes', stage: 'Powers and roots', title: 'Cubes: 1³ to 25³', teaches: ['pow'], cards: upTo(1, 25).map(cube) }
const cubes2: Deck = { id: 'cubes2', stage: 'Powers and roots', title: 'Cubes: 26³ to 50³', teaches: [], cards: upTo(26, 50).map(cube) }

const powers: Deck = {
  id: 'powers',
  stage: 'Powers and roots',
  title: 'Other powers: ^',
  teaches: [],
  cards: [
    c('2^{4}', '2 ^ 4 ='),
    c('2^{5}', '2 ^ 5 ='),
    c('2^{6}', '2 ^ 6 ='),
    c('2^{8}', '2 ^ 8 ='),
    c('2^{10}', '2 ^ 10 ='),
    c('2^{20}', '2 ^ 20 ='),
    c('3^{4}', '3 ^ 4 ='),
    c('3^{5}', '3 ^ 5 ='),
    c('5^{4}', '5 ^ 4 ='),
    c('10^{4}', '10 ^ 4 ='),
    c('10^{6}', '10 ^ 6 ='),
    c('10^{9}', '10 ^ 9 ='),
    c('7^{1}', '7 ^ 1 ='),
    c('9^{0}', '9 ^ 0 ='),
    c('1^{100}', '1 ^ 100 ='),
    c('2^{3} × 2^{2}', '2 ^ 3 * 2 ^ 2 ='),
    c('3^{2} + 4^{2}', '3 sq + 4 sq ='),
    c('(2 + 3)^{2}', '( 2 + 3 ) sq ='),
  ],
}

const ROOTS = [1, 4, 9, 16, 25, 36, 49, 64, 81, 100, 144, 400, 900, 10000]
const roots: Deck = {
  id: 'roots',
  stage: 'Powers and roots',
  title: 'Square roots: √',
  teaches: ['2nd sq'],
  cards: [...ROOTS.map((x) => c(`\\r{}{${x}}`, `sqrt ${x} =`)), c('\\r{}{2}', 'sqrt 2 ='), c('\\r{}{9} + \\r{}{16}', 'sqrt 9 ) + sqrt 16 ) ='), c('\\r{}{9 + 16}', 'sqrt 9 + 16 ) =')],
}

const otherRoots: Deck = {
  id: 'xroots',
  stage: 'Powers and roots',
  title: 'Other roots: ˣ√',
  teaches: ['2nd pow'],
  cards: [
    ...[8, 27, 64, 125, 1000, 1728, 8000, 10648].map((x) => c(`\\r{3}{${x}}`, `3 root ${x} =`)),
    c('\\r{4}{16}', '4 root 16 ='),
    c('\\r{4}{81}', '4 root 81 ='),
    c('\\r{4}{10000}', '4 root 10000 ='),
    c('\\r{5}{32}', '5 root 32 ='),
    c('\\r{10}{1024}', '10 root 1024 ='),
    c('\\r{2}{49}', '2 root 49 ='),
    c('\\r{3}{2}', '3 root 2 ='),
  ],
}

const oneOver: Deck = {
  id: 'inv',
  stage: 'Powers and roots',
  title: 'One over: x⁻¹',
  teaches: ['inv'],
  cards: [
    ...[2, 4, 5, 8, 10, 20, 25, 50, 100, 1000].map((x) => c(`\\f{1}{${x}}`, `${x} inv =`)),
    c('\\f{1}{3}', '3 inv ='),
    c('1 over \\f{1}{2}', '2 inv inv ='),
    c('1 over \\f{1}{10}', '10 inv inv ='),
    c('\\f{1}{4} + \\f{1}{4}', '4 inv + 4 inv ='),
    c('\\f{1}{2} + \\f{1}{4}', '2 inv + 4 inv ='),
    c('8 × \\f{1}{8}', '8 * 8 inv ='),
  ],
}

const below: Deck = {
  id: 'neg',
  stage: 'Below zero',
  title: 'Below zero: (−)',
  teaches: ['neg'],
  cards: [
    c('3 − 5', '3 - 5 ='),
    c('1 − 10', '1 - 10 ='),
    c('0 − 7', '0 - 7 ='),
    c('−3 + 12', '~ 3 + 12 ='),
    c('−5 + 5', '~ 5 + 5 ='),
    c('−2 − 2', '~ 2 - 2 ='),
    c('10 + −4', '10 + ~ 4 ='),
    c('10 − −4', '10 - ~ 4 ='),
    c('−3 × 4', '~ 3 * 4 ='),
    c('−3 × −4', '~ 3 * ~ 4 ='),
    c('−20 ÷ 5', '~ 20 / 5 ='),
    c('−20 ÷ −5', '~ 20 / ~ 5 ='),
    c('−5^{2}', '~ 5 sq ='),
    c('(−5)^{2}', '( ~ 5 ) sq ='),
    c('(−2)^{3}', '( ~ 2 ) ^ 3 ='),
    c('\\r{3}{−8}', '3 root ~ 8 ='),
  ],
}

const decimals: Deck = {
  id: 'decimals',
  stage: 'Parts of a number',
  title: 'The point',
  teaches: ['dot'],
  cards: [
    c('0.5', '.5 ='),
    c('2.5', '2.5 ='),
    c('0.5 + 0.5', '.5 + .5 ='),
    c('2.5 + 2.5', '2.5 + 2.5 ='),
    c('1.5 + 1.25', '1.5 + 1.25 ='),
    c('0.1 + 0.2', '.1 + .2 ='),
    c('0.7 + 0.5', '.7 + .5 ='),
    c('3.75 − 1.5', '3.75 - 1.5 ='),
    c('1 − 0.01', '1 - .01 ='),
    c('2.5 × 2', '2.5 * 2 ='),
    c('1.5 × 1.5', '1.5 * 1.5 ='),
    c('0.5 × 0.5', '.5 * .5 ='),
    c('0.1 × 0.1', '.1 * .1 ='),
    c('5 ÷ 2', '5 / 2 ='),
    c('1 ÷ 0.5', '1 / .5 ='),
    c('9.99 + 0.01', '9.99 + .01 ='),
    c('1.1^{2}', '1.1 sq ='),
    c('\\r{}{0.25}', 'sqrt .25 ='),
  ],
}

/** FIX: how many places after the point an answer is written to (and F, or the point, to let it float again). Each card ends floating. */
const places: Deck = {
  id: 'fix-places',
  stage: 'Parts of a number',
  title: 'Rounding: FIX',
  teaches: ['2nd dot'],
  cards: [
    c('2 ÷ 3, to 2 places', '2 / 3 = FIX 2 | FIX dot'),
    c('2 ÷ 3, to 0 places', '2 / 3 = FIX 0 | FIX dot'),
    c('2 ÷ 3, to 4 places', '2 / 3 = FIX 4 | FIX dot'),
    c('1 ÷ 3, to 1 place', '1 / 3 = FIX 1 | FIX dot'),
    c('1 ÷ 3, to 3 places', '1 / 3 = FIX 3 | FIX dot'),
    c('22 ÷ 7, to 2 places', '22 / 7 = FIX 2 | FIX dot'),
    c('12.345, to 2 places', '12.345 = FIX 2 | FIX dot'),
    c('12.345, to 1 place', '12.345 = FIX 1 | FIX dot'),
    c('0.147, to 2 places', '.147 = FIX 2 | FIX dot'),
    c('0.147, to 5 places', '.147 = FIX 5 | FIX dot'),
    c('7, to 2 places', '7 = FIX 2 | FIX dot'),
    c('9.99, to 0 places', '9.99 = FIX 0 | FIX dot'),
    c('\\r{}{2}, to 3 places', 'sqrt 2 = FIX 3 | FIX dot'),
    c('10 ÷ 4, to 0 places', '10 / 4 = FIX 0 | FIX dot'),
    c('2 ÷ 3, to 2 places (with the arrows)', '2 / 3 = FIX > > > = | FIX dot'),
    c('5 ÷ 9, to 1 place (with the arrows)', '5 / 9 = FIX > > = | FIX dot'),
  ],
}

const fractions: Deck = {
  id: 'fractions',
  stage: 'Parts of a number',
  title: 'Fractions: A b/c',
  teaches: ['abc'],
  cards: [
    c('\\f{1}{2}', '1 abc 2 ='),
    c('\\f{2}{4}', '2 abc 4 ='),
    c('\\f{5}{10}', '5 abc 10 ='),
    c('\\f{6}{8}', '6 abc 8 ='),
    c('\\f{1}{2} + \\f{1}{2}', '1 abc 2 + 1 abc 2 ='),
    c('\\f{1}{4} + \\f{1}{4}', '1 abc 4 + 1 abc 4 ='),
    c('\\f{1}{2} + \\f{1}{4}', '1 abc 2 + 1 abc 4 ='),
    c('\\f{1}{2} + \\f{1}{3}', '1 abc 2 + 1 abc 3 ='),
    c('\\f{3}{4} − \\f{1}{4}', '3 abc 4 - 1 abc 4 ='),
    c('\\f{5}{6} + \\f{1}{10}', '5 abc 6 + 1 abc 10 ='),
    c('\\f{1}{2} × \\f{1}{2}', '1 abc 2 * 1 abc 2 ='),
    c('\\f{2}{3} × 3', '2 abc 3 * 3 ='),
    c('\\f{1}{2} ÷ 2', '1 abc 2 / 2 ='),
    c('\\f{3}{4} + \\f{3}{4}', '3 abc 4 + 3 abc 4 ='),
    c('1\\f{1}{2}', '1 abc 1 abc 2 ='),
    c('1\\f{1}{2} + 1\\f{1}{2}', '1 abc 1 abc 2 + 1 abc 1 abc 2 ='),
    c('2\\f{1}{4} + 1\\f{1}{2}', '2 abc 1 abc 4 + 1 abc 1 abc 2 ='),
    c('4\\f{3}{8} + 2\\f{3}{4}', '4 abc 3 abc 8 + 2 abc 3 abc 4 ='),
  ],
}

const turns: Deck = {
  id: 'turns',
  stage: 'Parts of a number',
  title: 'Fraction or decimal',
  teaches: ['2nd prb', '2nd abc'],
  cards: [
    c('\\f{1}{2} as a decimal', '1 abc 2 FD ='),
    c('\\f{1}{4} as a decimal', '1 abc 4 FD ='),
    c('\\f{3}{4} as a decimal', '3 abc 4 FD ='),
    c('\\f{1}{8} as a decimal', '1 abc 8 FD ='),
    c('\\f{1}{3} as a decimal', '1 abc 3 FD ='),
    c('5\\f{3}{4} as a decimal', '5 abc 3 abc 4 FD ='),
    c('0.5 as a fraction', '.5 FD ='),
    c('0.25 as a fraction', '.25 FD ='),
    c('0.75 as a fraction', '.75 FD ='),
    c('0.1 as a fraction', '.1 FD ='),
    c('2.25 as a fraction', '2.25 FD ='),
    c('0.125 as a fraction', '.125 FD ='),
    c('3\\f{1}{2} top-heavy', '3 abc 1 abc 2 ABDE ='),
    c('1\\f{3}{4} top-heavy', '1 abc 3 abc 4 ABDE ='),
    c('\\f{7}{2} as a mixed number', '7 abc 2 ABDE ='),
    c('\\f{9}{4} as a mixed number', '9 abc 4 ABDE ='),
    c('3\\f{1}{2} top-heavy, and back', '3 abc 1 abc 2 ABDE = ABDE ='),
    c('\\f{1}{2} + \\f{1}{4} as a decimal', '1 abc 2 + 1 abc 4 = FD ='),
  ],
}

const percent: Deck = {
  id: 'percent',
  stage: 'Parts of a number',
  title: 'Percent: %',
  teaches: ['2nd lpar'],
  cards: [
    c('50%', '50 % ='),
    c('25%', '25 % ='),
    c('10%', '10 % ='),
    c('1%', '1 % ='),
    c('100%', '100 % ='),
    c('50% of 10', '50 % * 10 ='),
    c('50% of 100', '50 % * 100 ='),
    c('25% of 100', '25 % * 100 ='),
    c('25% of 8', '25 % * 8 ='),
    c('10% of 50', '10 % * 50 ='),
    c('10% of 250', '10 % * 250 ='),
    c('15% of 80', '15 % * 80 ='),
    c('75% of 40', '75 % * 40 ='),
    c('20% of 20', '20 % * 20 ='),
    c('1% of 1000', '1 % * 1000 ='),
    c('200% of 6', '200 % * 6 ='),
  ],
}

/** Memories: a number is kept under a letter (STO►), written into a sum by its name (MEMVAR) or by its value (RCL), and all are cleared together (CLRVAR). */
const memory: Deck = {
  id: 'memory',
  stage: 'Letters for numbers',
  title: 'Memories: STO► and MEMVAR',
  teaches: ['sto', 'memvar', '2nd sto', '2nd memvar'],
  cards: [
    c('A = 5, then A + 1', '5 sto = memvar = + 1 ='),
    c('A = 10, then A × A', '10 sto = memvar = * memvar = ='),
    c('A = 12, then A^{2}', '12 sto = memvar = sq ='),
    c('A = 7, then 2A', '7 sto = 2 memvar = ='),
    c('A = 100, then A ÷ 4', '100 sto = memvar = / 4 ='),
    c('A = 3 × 4, then A + A', '3 * 4 = sto = memvar = + memvar = ='),
    c('B = 6, then B × 7', '6 sto > = memvar > = * 7 ='),
    c('C = 9, then C^{2}', '9 sto > > = memvar > > = sq ='),
    c('A = 2, B = 3, then A + B', '2 sto = 3 sto > = memvar = + memvar > = ='),
    c('A = 2, B = 3, then A × B', '2 sto = 3 sto > = memvar = * memvar > = ='),
    c('A = 8, B = 2, then A ÷ B', '8 sto = 2 sto > = memvar = / memvar > = ='),
    c('A = 5, B = 4, then A^{2} + B^{2}', '5 sto = 4 sto > = memvar = sq + memvar > = sq ='),
    c('A = 25, then A + 1 (RCL)', '25 sto = RCL = + 1 ='),
    c('A = 1.5, then A × 4 (RCL)', '1.5 sto = RCL = * 4 ='),
    c('A = 9, clear, then A + 1', '9 sto = CLRVAR memvar = + 1 ='),
    c('A = 10, then A = A + 1, then A', '10 sto = memvar = + 1 = sto = memvar = ='),
  ],
}

/** K: a sum to put after every entry (× 3, + 5), so only the number changes. Each card ends with K off. */
const constant: Deck = {
  id: 'k',
  stage: 'Letters for numbers',
  title: 'The same again: K',
  teaches: ['2nd div'],
  cards: [
    c('K is × 2: 5', 'K * 2 = 5 = | K'),
    c('K is × 2: 5, then 8', 'K * 2 = 5 = 8 = | K'),
    c('K is × 2: 5, 8, then 50', 'K * 2 = 5 = 8 = 50 = | K'),
    c('K is + 10: 7', 'K + 10 = 7 = | K'),
    c('K is + 10: 7, then 90', 'K + 10 = 7 = 90 = | K'),
    c('K is − 1: 100', 'K - 1 = 100 = | K'),
    c('K is × 3: 4, then 12', 'K * 3 = 4 = 12 = | K'),
    c('K is ÷ 2: 64', 'K / 2 = 64 = | K'),
    c('K is ÷ 2: 64, and again, and again', 'K / 2 = 64 = = = | K'),
    c('K is × 2: 1, and again five times', 'K * 2 = 1 = = = = = = | K'),
    c('K is + 5: 5, and again three times', 'K + 5 = 5 = = = = | K'),
    c('K is × 10: 3, and again, and again', 'K * 10 = 3 = = = | K'),
    c('K is squared: 3, and again', 'K sq = 3 = = | K'),
    c('K is × 3.25: 16, then 12', 'K * 3.25 = 16 = 12 = | K'),
    c('K is + 1: counting on from 0', '0 = K + 1 = = = = = = | K'),
  ],
}

const pi: Deck = {
  id: 'pi',
  stage: 'Circles and angles',
  title: 'π',
  teaches: ['pi'],
  cards: [
    c('π', 'pi ='),
    c('2π', '2 pi ='),
    c('π × 2', 'pi * 2 ='),
    c('π + π', 'pi + pi ='),
    c('π × 10', 'pi * 10 ='),
    c('π × 100', 'pi * 100 ='),
    c('π ÷ 2', 'pi / 2 ='),
    c('π ÷ π', 'pi / pi ='),
    c('π − 3', 'pi - 3 ='),
    c('π^{2}', 'pi sq ='),
    c('2 × π × 1.5', '2 * pi * 1.5 ='),
    c('π × 4^{2}', 'pi * 4 sq ='),
    c('π × 10^{2}', 'pi * 10 sq ='),
    c('2 × π × 5', '2 * pi * 5 ='),
    c('π, to 2 places', 'pi = FIX 2 | FIX dot'),
    c('22 ÷ 7 − π', '22 / 7 - pi ='),
  ],
}

const trig: Deck = {
  id: 'trig',
  stage: 'Circles and angles',
  title: 'SIN, COS, TAN',
  teaches: ['sin', 'cos', 'tan'],
  cards: [
    c('sin 30°', 'sin 30 ) ='),
    c('sin 90°', 'sin 90 ) ='),
    c('sin 0°', 'sin 0 ) ='),
    c('cos 0°', 'cos 0 ) ='),
    c('cos 60°', 'cos 60 ) ='),
    c('cos 90°', 'cos 90 ) ='),
    c('cos 180°', 'cos 180 ) ='),
    c('tan 45°', 'tan 45 ) ='),
    c('tan 0°', 'tan 0 ) ='),
    c('sin 45°', 'sin 45 ) ='),
    c('cos 45°', 'cos 45 ) ='),
    c('tan 60°', 'tan 60 ) ='),
    c('sin 30° + cos 60°', 'sin 30 ) + cos 60 ) ='),
    c('2 × sin 30°', '2 * sin 30 ) ='),
    c('5 × cos 75°', '5 * cos 75 ) ='),
    c('78 ÷ tan 27°', '78 / tan 27 ) ='),
    c('sin^{2} 30° + cos^{2} 30°', 'sin 30 ) sq + cos 30 ) sq ='),
  ],
}

const arcs: Deck = {
  id: 'arcs',
  stage: 'Circles and angles',
  title: 'Back to the angle: SIN⁻¹',
  teaches: ['2nd sin', '2nd cos', '2nd tan'],
  cards: [
    c('sin^{−1} 0.5', 'asin .5 ) ='),
    c('sin^{−1} 1', 'asin 1 ) ='),
    c('sin^{−1} 0', 'asin 0 ) ='),
    c('cos^{−1} 0.5', 'acos .5 ) ='),
    c('cos^{−1} 1', 'acos 1 ) ='),
    c('cos^{−1} 0', 'acos 0 ) ='),
    c('cos^{−1} −1', 'acos ~ 1 ) ='),
    c('tan^{−1} 1', 'atan 1 ) ='),
    c('tan^{−1} 0', 'atan 0 ) ='),
    c('sin^{−1}(sin 30°)', 'asin sin 30 ) ) ='),
    c('cos^{−1}(cos 60°)', 'acos cos 60 ) ) ='),
    c('tan^{−1}(tan 45°)', 'atan tan 45 ) ) ='),
    c('sin^{−1}(13 ÷ 20)', 'asin 13 / 20 ) ='),
    c('cos^{−1}(453 ÷ 500)', 'acos 453 / 500 ) ='),
    c('tan^{−1}(600 ÷ 2500)', 'atan 600 / 2500 ) ='),
  ],
}

/** DRG: which measure angles are in (degrees, radians, grads). Each card ends back in degrees. */
const drg: Deck = {
  id: 'drg',
  stage: 'Circles and angles',
  title: 'Degrees, radians, grads: DRG',
  teaches: ['drg'],
  cards: [
    c('sin 30, in RAD', 'drg > = sin 30 ) = | drg < ='),
    c('sin 30, in GRD', 'drg > > = sin 30 ) = | drg > ='),
    c('sin π, in RAD', 'drg > = sin pi ) = | drg < ='),
    c('cos π, in RAD', 'drg > = cos pi ) = | drg < ='),
    c('cos 2π, in RAD', 'drg > = cos 2 pi ) = | drg < ='),
    c('sin(π ÷ 2), in RAD', 'drg > = sin pi / 2 ) = | drg < ='),
    c('sin(π ÷ 6), in RAD', 'drg > = sin pi / 6 ) = | drg < ='),
    c('tan(π ÷ 4), in RAD', 'drg > = tan pi / 4 ) = | drg < ='),
    c('sin 100, in GRD', 'drg > > = sin 100 ) = | drg > ='),
    c('cos 200, in GRD', 'drg > > = cos 200 ) = | drg > ='),
    c('tan 50, in GRD', 'drg > > = tan 50 ) = | drg > ='),
    c('sin^{−1} 1, in RAD', 'drg > = asin 1 ) = | drg < ='),
    c('sin^{−1} 1, in GRD', 'drg > > = asin 1 ) = | drg > ='),
    c('cos^{−1} −1, in RAD', 'drg > = acos ~ 1 ) = | drg < ='),
    c('sin 30, in DEG, then in RAD', 'sin 30 ) = drg > = = | drg < ='),
  ],
}

/** ° ′ ″: an angle in degrees, minutes and seconds (the menu's first three), and ►DMS (its last, one step left of the first) to write an answer that way. */
const dms: Deck = {
  id: 'dms',
  stage: 'Circles and angles',
  title: 'Degrees, minutes, seconds: ° ′ ″',
  teaches: ['dms'],
  cards: [
    c('2° 30′', '2 dms = 30 dms > = ='),
    c('1° 30′', '1 dms = 30 dms > = ='),
    c('0° 15′', '0 dms = 15 dms > = ='),
    c('10° 45′', '10 dms = 45 dms > = ='),
    c('3° 6′', '3 dms = 6 dms > = ='),
    c('1° 0′ 36″', '1 dms = 0 dms > = 36 dms > > = ='),
    c('2° 5′ + 1° 46′', '2 dms = 5 dms > = + 1 dms = 46 dms > = ='),
    c('1° 30′ + 1° 30′', '1 dms = 30 dms > = + 1 dms = 30 dms > = ='),
    c('2.5 as ° ′ ″', '2.5 dms < = ='),
    c('1.25 as ° ′ ″', '1.25 dms < = ='),
    c('3.85 as ° ′ ″', '3.85 dms < = ='),
    c('10.1 as ° ′ ″', '10.1 dms < = ='),
    c('\\f{2}{3} as ° ′ ″', '2 abc 3 dms < = ='),
    c('1.5 + 1.75 as ° ′ ″', '1.5 + 1.75 dms < = ='),
    c('sin 30°, in RAD', 'drg > = sin 30 dms = ) = | drg < ='),
  ],
}

/** R◄►P: a point as across-and-up (x, y) or as how-far-and-which-way (r, θ). */
const polar: Deck = {
  id: 'polar',
  stage: 'Circles and angles',
  title: 'Across and up, or far and turned: R◄►P',
  teaches: ['2nd dms', '2nd rpar'],
  cards: [
    c('(3, 4): how far', 'RP = 3 , 4 ) ='),
    c('(6, 8): how far', 'RP = 6 , 8 ) ='),
    c('(5, 12): how far', 'RP = 5 , 12 ) ='),
    c('(1, 1): how far', 'RP = 1 , 1 ) ='),
    c('(1, 1): which way', 'RP > = 1 , 1 ) ='),
    c('(0, 5): which way', 'RP > = 0 , 5 ) ='),
    c('(5, 0): which way', 'RP > = 5 , 0 ) ='),
    c('(−1, 0): which way', 'RP > = ~ 1 , 0 ) ='),
    c('10 far at 0°: across', 'RP > > = 10 , 0 ) ='),
    c('10 far at 90°: up', 'RP < = 10 , 90 ) ='),
    c('10 far at 60°: across', 'RP > > = 10 , 60 ) ='),
    c('10 far at 30°: up', 'RP < = 10 , 30 ) ='),
    c('7 far at 30°: across', 'RP > > = 7 , 30 ) ='),
    c('7 far at 30°: up', 'RP < = 7 , 30 ) ='),
    c('2 far at 180°: across', 'RP > > = 2 , 180 ) ='),
  ],
}

const hyp: Deck = {
  id: 'hyp',
  stage: 'Circles and angles',
  title: 'HYP',
  teaches: ['2nd pi'],
  cards: [
    c('sinh 0', 'HYP sin 0 ) ='),
    c('cosh 0', 'HYP cos 0 ) ='),
    c('tanh 0', 'HYP tan 0 ) ='),
    c('sinh 1', 'HYP sin 1 ) ='),
    c('cosh 1', 'HYP cos 1 ) ='),
    c('tanh 1', 'HYP tan 1 ) ='),
    c('sinh 2', 'HYP sin 2 ) ='),
    c('cosh 2', 'HYP cos 2 ) ='),
    c('sinh 5', 'HYP sin 5 ) ='),
    c('cosh 5', 'HYP cos 5 ) ='),
    c('tanh 5', 'HYP tan 5 ) ='),
    c('tanh 10', 'HYP tan 10 ) ='),
    c('cosh^{2} 1 − sinh^{2} 1', 'HYP cos 1 ) sq - HYP sin 1 ) sq ='),
    c('sinh 1 ÷ cosh 1', 'HYP sin 1 ) / HYP cos 1 ) ='),
    c('sinh^{−1}(sinh 2)', 'HYP asin HYP sin 2 ) ) ='),
  ],
}

const ee: Deck = {
  id: 'ee',
  stage: 'Very big, very small',
  title: 'Times ten to the: EE',
  teaches: ['2nd inv'],
  cards: [
    c('1 × 10^{3}', '1 EE 3 ='),
    c('2 × 10^{3}', '2 EE 3 ='),
    c('5 × 10^{2}', '5 EE 2 ='),
    c('1 × 10^{6}', '1 EE 6 ='),
    c('1.5 × 10^{6}', '1.5 EE 6 ='),
    c('1 × 10^{9}', '1 EE 9 ='),
    c('1 × 10^{12}', '1 EE 12 ='),
    c('1 × 10^{−1}', '1 EE ~ 1 ='),
    c('1 × 10^{−3}', '1 EE ~ 3 ='),
    c('5 × 10^{−2}', '5 EE ~ 2 ='),
    c('1 × 10^{3} + 1 × 10^{2}', '1 EE 3 + 1 EE 2 ='),
    c('2 × 10^{6} × 3', '2 EE 6 * 3 ='),
    c('7.783 × 10^{8} − 1.496 × 10^{8}', '7.783 EE 8 - 1.496 EE 8 ='),
    c('1 × 10^{6} × 1 × 10^{6}', '1 EE 6 * 1 EE 6 ='),
    c('3 × 10^{8} × 60', '3 EE 8 * 60 ='),
    c('1 × 10^{50} × 1 × 10^{49}', '1 EE 50 * 1 EE 49 ='),
  ],
}

/** SCI and ENG: every answer written as a number times a power of ten. Each card ends back in FLO. */
const sci: Deck = {
  id: 'sci',
  stage: 'Very big, very small',
  title: 'Every answer with a power of ten: SCI/ENG',
  teaches: ['2nd drg'],
  cards: [
    c('12543, in SCI', '12543 SCI > = = | SCI < ='),
    c('100, in SCI', '100 SCI > = = | SCI < ='),
    c('2026, in SCI', '2026 SCI > = = | SCI < ='),
    c('7, in SCI', '7 SCI > = = | SCI < ='),
    c('0.5, in SCI', '.5 SCI > = = | SCI < ='),
    c('1000000, in SCI', '1000000 SCI > = = | SCI < ='),
    c('25 × 4, in SCI', '25 * 4 SCI > = = | SCI < ='),
    c('1 ÷ 8, in SCI', '1 / 8 SCI > = = | SCI < ='),
    c('12543, in ENG', '12543 SCI < = = | SCI > ='),
    c('100, in ENG', '100 SCI < = = | SCI > ='),
    c('1000000, in ENG', '1000000 SCI < = = | SCI > ='),
    c('2026, in ENG', '2026 SCI < = = | SCI > ='),
    c('50000, in ENG', '50000 SCI < = = | SCI > ='),
    c('0.5, in ENG', '.5 SCI < = = | SCI > ='),
    c('12543, in SCI, to 2 places', '12543 SCI > = = FIX 2 | FIX dot SCI < ='),
  ],
}

const tens: Deck = {
  id: 'log',
  stage: 'Very big, very small',
  title: 'Ten to the, and back: 10ˣ and LOG',
  teaches: ['2nd log', 'log'],
  cards: [
    c('10^{2}', '10^ 2 ) ='),
    c('10^{3}', '10^ 3 ) ='),
    c('10^{6}', '10^ 6 ) ='),
    c('10^{0}', '10^ 0 ) ='),
    c('10^{1}', '10^ 1 ) ='),
    c('10^{−1}', '10^ ~ 1 ) ='),
    c('10^{0.5}', '10^ .5 ) ='),
    c('log 100', 'log 100 ) ='),
    c('log 1000', 'log 1000 ) ='),
    c('log 1000000', 'log 1000000 ) ='),
    c('log 10', 'log 10 ) ='),
    c('log 1', 'log 1 ) ='),
    c('log 0.1', 'log .1 ) ='),
    c('log 2', 'log 2 ) ='),
    c('log 23', 'log 23 ) ='),
    c('log(10^{5})', 'log 10^ 5 ) ) ='),
    c('10^{log 7}', '10^ log 7 ) ) ='),
    c('log 2 + log 5', 'log 2 ) + log 5 ) ='),
  ],
}

const natural: Deck = {
  id: 'ln',
  stage: 'Very big, very small',
  title: 'e to the, and back: eˣ and LN',
  teaches: ['2nd ln', 'ln'],
  cards: [
    c('e^{1}', 'e^ 1 ) ='),
    c('e^{0}', 'e^ 0 ) ='),
    c('e^{2}', 'e^ 2 ) ='),
    c('e^{3}', 'e^ 3 ) ='),
    c('e^{−1}', 'e^ ~ 1 ) ='),
    c('e^{0.5}', 'e^ .5 ) ='),
    c('e^{10}', 'e^ 10 ) ='),
    c('ln 1', 'ln 1 ) ='),
    c('ln 2', 'ln 2 ) ='),
    c('ln 10', 'ln 10 ) ='),
    c('ln 23', 'ln 23 ) ='),
    c('ln(e^{1})', 'ln e^ 1 ) ) ='),
    c('ln(e^{5})', 'ln e^ 5 ) ) ='),
    c('e^{ln 7}', 'e^ ln 7 ) ) ='),
    c('ln 2 + ln 3', 'ln 2 ) + ln 3 ) ='),
    c('ln 6', 'ln 6 ) ='),
  ],
}

/** PRB: a menu. ! is two steps right; nCr one; nPr is first; RAND three; RANDI one step left. */
const factorial: Deck = {
  id: 'factorial',
  stage: 'Chance and data',
  title: 'Factorial: !',
  teaches: ['prb'],
  cards: [
    ...[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 12, 13, 20].map((x) => c(`${x}!`, `${x} prb > > = =`)),
    c('0!', '0 prb > > = ='),
    c('5! ÷ 4!', '5 prb > > = / 4 prb > > = ='),
    c('3! + 3!', '3 prb > > = + 3 prb > > = ='),
    c('69!', '69 prb > > = ='),
  ],
}

const choose: Deck = {
  id: 'choose',
  stage: 'Chance and data',
  title: 'How many ways: nPr and nCr',
  teaches: [],
  cards: [
    c('4 nPr 2', '4 prb = 2 ='),
    c('3 nPr 2', '3 prb = 2 ='),
    c('3 nPr 3', '3 prb = 3 ='),
    c('5 nPr 2', '5 prb = 2 ='),
    c('5 nPr 5', '5 prb = 5 ='),
    c('10 nPr 2', '10 prb = 2 ='),
    c('10 nPr 3', '10 prb = 3 ='),
    c('26 nPr 2', '26 prb = 2 ='),
    c('4 nCr 2', '4 prb > = 2 ='),
    c('3 nCr 2', '3 prb > = 2 ='),
    c('5 nCr 2', '5 prb > = 2 ='),
    c('5 nCr 3', '5 prb > = 3 ='),
    c('5 nCr 5', '5 prb > = 5 ='),
    c('6 nCr 3', '6 prb > = 3 ='),
    c('10 nCr 2', '10 prb > = 2 ='),
    c('52 nCr 2', '52 prb > = 2 ='),
    c('52 nCr 5', '52 prb > = 5 ='),
  ],
}

const random: Deck = {
  id: 'random',
  stage: 'Chance and data',
  title: 'Any number: RAND and RANDI',
  teaches: [],
  cards: [
    c('any number from 1 to 6', 'prb < = 1 , 6 ) =', true),
    c('another, and another', 'prb < = 1 , 6 ) = = =', true),
    c('any number from 1 to 2', 'prb < = 1 , 2 ) =', true),
    c('any number from 1 to 10', 'prb < = 1 , 10 ) =', true),
    c('any number from 1 to 100', 'prb < = 1 , 100 ) =', true),
    c('any number from 2 to 10', 'prb < = 2 , 10 ) =', true),
    c('any number from 0 to 9', 'prb < = 0 , 9 ) =', true),
    c('any number from −5 to 5', 'prb < = ~ 5 , 5 ) =', true),
    c('any number from 1 to 1000', 'prb < = 1 , 1000 ) =', true),
    c('two dice', 'prb < = 1 , 6 ) + prb < = 1 , 6 ) =', true),
    c('any number from 0 to 1', 'prb > > > = =', true),
    c('another, and another', 'prb > > > = = = =', true),
    c('any number from 0 to 10', 'prb > > > = * 10 =', true),
    c('start from 1: the same every time', '1 sto < = = prb > > > = ='),
    c('start from 1: and the next', '1 sto < = = prb > > > = = ='),
    c('start from 2', '2 sto < = = prb > > > = ='),
  ],
}

/** One list of numbers: 2nd STAT (1-VAR), DATA to put them in (▼ after each number, and again past FRQ), STATVAR to read n, the mean x̄ (one step right) and Σx (four), and EXIT STAT to finish. */
const one = (sum: string, xs: number[], right: number) => c(sum, `STAT = data ${xs.map((x) => `${n(x)} down down`).join(' ')} statvar ${'> '.repeat(right)}| EXIT =`)
const stat1: Deck = {
  id: 'stat1',
  stage: 'Chance and data',
  title: 'A list of numbers: STAT, DATA, STATVAR',
  teaches: ['2nd data', 'data', 'statvar', '2nd statvar'],
  cards: [
    one('how many: 2, 4', [2, 4], 0),
    one('how many: 5, 6, 7', [5, 6, 7], 0),
    one('how many: 1, 1, 1, 1', [1, 1, 1, 1], 0),
    one('the mean of 2, 4', [2, 4], 1),
    one('the mean of 1, 3', [1, 3], 1),
    one('the mean of 10, 20', [10, 20], 1),
    one('the mean of 1, 2, 3', [1, 2, 3], 1),
    one('the mean of 5, 5, 5', [5, 5, 5], 1),
    one('the mean of 10, 20, 30, 40', [10, 20, 30, 40], 1),
    one('the mean of 1, 2, 3, 4, 5', [1, 2, 3, 4, 5], 1),
    one('the mean of 85, 97, 53, 77', [85, 97, 53, 77], 1),
    one('the sum of 2, 4', [2, 4], 4),
    one('the sum of 1, 2, 3, 4', [1, 2, 3, 4], 4),
    one('the sum of 10, 20, 30', [10, 20, 30], 4),
    one('the sum of the squares of 3, 4', [3, 4], 5),
    one('how spread out: 2, 4, 4, 4, 5, 5, 7, 9', [2, 4, 4, 4, 5, 5, 7, 9], 3),
  ],
}

/** Pairs of numbers: 2-VAR is one step right on the STAT menu, DATA takes x then y, and the line through them is at the end of STATVAR (y′, one step left of the first). */
const two2 = (sum: string, pts: [number, number][], tail: string) => c(sum, `STAT > = data ${pts.map(([x, y]) => `${n(x)} down ${n(y)} down`).join(' ')} statvar ${tail} | EXIT =`)
const stat2: Deck = {
  id: 'stat2',
  stage: 'Chance and data',
  title: 'Pairs of numbers: 2-VAR',
  teaches: [],
  cards: [
    two2('how many pairs: (1, 2), (2, 4)', [[1, 2], [2, 4]], ''),
    two2('how many pairs: (1, 1), (2, 2), (3, 3)', [[1, 1], [2, 2], [3, 3]], ''),
    two2('the mean x: (1, 2), (3, 4)', [[1, 2], [3, 4]], '>'),
    two2('the mean x: (10, 1), (20, 2), (30, 3)', [[10, 1], [20, 2], [30, 3]], '>'),
    two2('the mean y: (1, 2), (3, 4)', [[1, 2], [3, 4]], '> > > >'),
    two2('the mean y: (1, 10), (2, 20), (3, 30)', [[1, 10], [2, 20], [3, 30]], '> > > >'),
    two2('the line through (1, 2), (2, 4): y for x = 3', [[1, 2], [2, 4]], '< = 3 ) ='),
    two2('the line through (1, 2), (2, 4): y for x = 10', [[1, 2], [2, 4]], '< = 10 ) ='),
    two2('the line through (1, 3), (2, 5): y for x = 3', [[1, 3], [2, 5]], '< = 3 ) ='),
    two2('the line through (1, 3), (2, 5): y for x = 0', [[1, 3], [2, 5]], '< = 0 ) ='),
    two2('the line through (0, 10), (10, 0): y for x = 4', [[0, 10], [10, 0]], '< = 4 ) ='),
    two2('the line through (1, 1), (2, 4), (3, 9): y for x = 4', [[1, 1], [2, 4], [3, 9]], '< = 4 ) ='),
    two2('the line through (1, 2), (2, 4): x for y = 20', [[1, 2], [2, 4]], '< < = 20 ) ='),
    two2('the line through (1, 3), (2, 5): x for y = 11', [[1, 3], [2, 5]], '< < = 11 ) ='),
    two2('the line through (58, 35), (47, 28): y for x = 32', [[58, 35], [47, 28]], '< = 32 ) ='),
  ],
}

const reset: Deck = {
  id: 'reset',
  stage: 'Start again',
  title: 'OFF, ON and RESET',
  teaches: ['2nd on', '2nd 0'],
  cards: [
    c('off, on, then 1 + 1', 'OFF on 1 + 1 ='),
    c('off, on, then 9 × 9', 'OFF on 9 * 9 ='),
    c('2 + 2, off, on, and back to it', '2 + 2 = OFF on up ='),
    c('A = 5, off, on, then A', '5 sto = OFF on memvar = ='),
    c('reset? no', 'RESET = 4 + 4 ='),
    c('reset? yes', 'RESET > ='),
    c('A = 5, reset, then A', '5 sto = RESET > = memvar = ='),
    c('to 2 places, reset, then 1 ÷ 3', 'FIX 2 RESET > = 1 / 3 ='),
    c('RAD, reset, then sin 30°', 'drg > = RESET > = sin 30 ) ='),
    c('SCI, reset, then 1000', 'SCI > = RESET > = 1000 ='),
    c('K is × 2, reset, then 5', 'K * 2 = RESET > = 5 ='),
    c('7 × 7, reset, then ▲', '7 * 7 = RESET > = up 3 ='),
    c('to 0 places, RAD, SCI: reset, then 2 ÷ 3', 'FIX 0 drg > = SCI > = RESET > = 2 / 3 ='),
    c('reset, then π', 'RESET > = pi ='),
    c('reset, then 1 + 2 + 3 + 4', 'RESET > = 1 + 2 + 3 + 4 ='),
  ],
}

export const DECKS: Deck[] = [numbers, add, fix, take, times, divide, last, back, order, brackets, squares, squares2, cubes, cubes2, powers, roots, otherRoots, oneOver, below, decimals, places, fractions, turns, percent, memory, constant, pi, trig, arcs, drg, dms, polar, hyp, ee, sci, tens, natural, factorial, choose, random, stat1, stat2, reset]

// ── a card's answer ──────────────────────────────────────────────────────

/** The calculator after the first `count` of a card's keys, from `from`. */
export const after = (card: Card, count = card.keys.length, from: Calc = START) => card.keys.slice(0, count).reduce(press, from)

/** What the calculator shows where the card's answer is: the result line, or (when there is none, a line only typed) the entry. */
export function answerOf(card: Card, from: Calc = START): string {
  const v = view(after(card, card.at ?? card.keys.length, from))
  return v.bottom || v.top.join('')
}

/** The keys a card uses, by job: "sq", or "2nd sq" for the job printed above a key. */
export function jobsOf(keys: KeyId[]): string[] {
  const out: string[] = []
  for (let i = 0; i < keys.length; i++) {
    if (keys[i] === '2nd' && i + 1 < keys.length) out.push(`2nd ${keys[++i]}`)
    else out.push(keys[i])
  }
  return out
}
