import { dateItems, page, type Cue, type PageDef } from './model'

/**
 * The tiles of Scribble's path (Lan, Dec 4): each window is one kind of
 * problem and holds a series of them, fifteen to twenty or more, easiest
 * first; one problem is on the board at a time. The gaps come first (a word
 * or a sum with a box where something is missing), then the chalkboard's
 * plain boxes with their examples above.
 *
 * A tile's id is kept with his place and his stars, so tiles can be added
 * and moved without losing them. Every word here has a voice clip (the Words
 * tile's); every picture is an emoji old enough for the tablet.
 */
export interface Tile {
  id: string
  /** The stretch of the road it is on. */
  stage: string
  /** The kind of problem, for grown-ups. */
  title: string
  problems: PageDef[]
}

const tile = (id: string, stage: string, title: string, perRow: number, problems: (string[] | [string[], Cue])[]): Tile => ({
  id,
  stage,
  title,
  problems: problems.map((p) => (Array.isArray(p[0]) ? page(stage, p[0] as string[], perRow, p[1] as Cue) : page(stage, p as string[], perRow))),
})

/** Three-letter words he can see and hear, the chalkboard's three first (cat, hat, car). */
const PICTURES: [string, string][] = [
  ['cat', '🐱'],
  ['hat', '🎩'],
  ['car', '🚗'],
  ['dog', '🐶'],
  ['pig', '🐷'],
  ['sun', '☀️'],
  ['bus', '🚌'],
  ['bed', '🛏️'],
  ['hen', '🐔'],
  ['fox', '🦊'],
  ['bat', '🦇'],
  ['bug', '🐛'],
  ['box', '📦'],
  ['van', '🚐'],
  ['web', '🕸️'],
  ['cup', '🥤'],
  ['map', '🗺️'],
  ['pen', '🖊️'],
]
/** Things to see, for a whole missing word: short words first. */
const SEEN: [string, string][] = [...PICTURES.slice(0, 5), ['bus', '🚌'], ['bed', '🛏️'], ['fox', '🦊'], ['box', '📦'], ['fish', '🐟'], ['frog', '🐸'], ['duck', '🦆'], ['bird', '🐦'], ['tree', '🌳'], ['star', '⭐'], ['boat', '⛵'], ['bell', '🔔'], ['cake', '🍰']]
const pic = (picture: string, say: string): Cue => ({ picture, say })
/** A word with the letter at `at` a gap: c[a]t. */
const gapAt = (w: string, at: number) => `${w.slice(0, at)}[${w[at]}]${w.slice(at + 1)}`

type Op = '+' | '−' | '×' | '÷'
type Sum = [number, Op, number]
const fmt = (n: number) => n.toLocaleString('en-US')
const answer = ([a, op, b]: Sum) => (op === '+' ? a + b : op === '−' ? a - b : op === '×' ? a * b : a / b)
const sums = (op: Op, pairs: [number, number][]): Sum[] => pairs.map(([a, b]) => [a, op, b])
/** A sum written out, with these of its three numbers as gaps. */
const written = (s: Sum, gaps: ('a' | 'b' | 'c')[] = []) => {
  const box = (k: 'a' | 'b' | 'c', n: number) => (gaps.includes(k) ? `[${fmt(n)}]` : fmt(n))
  return `${box('a', s[0])}${s[1]}${box('b', s[2])}=${box('c', answer(s))}`
}

const ADD = sums('+', [[1, 1], [2, 1], [1, 2], [2, 2], [3, 1], [3, 2], [2, 3], [4, 1], [3, 3], [4, 2], [5, 1], [4, 3], [4, 4], [5, 3], [5, 4], [5, 5], [6, 4], [3, 8]])
const TAKE = sums('−', [[2, 1], [3, 1], [3, 2], [4, 1], [4, 2], [5, 1], [5, 2], [5, 3], [6, 2], [6, 3], [7, 3], [8, 4], [9, 4], [10, 3], [10, 5], [10, 7], [12, 4], [11, 3]])
const TIMES = sums('×', [[1, 2], [2, 2], [2, 3], [3, 2], [3, 3], [2, 4], [4, 2], [2, 5], [5, 2], [3, 4], [4, 4], [3, 5], [5, 5], [2, 10], [3, 10], [6, 6], [7, 7], [10, 10]])
const DIVIDE = sums('÷', [[2, 1], [2, 2], [4, 2], [6, 2], [6, 3], [8, 2], [8, 4], [9, 3], [10, 2], [10, 5], [12, 3], [12, 4], [15, 3], [15, 5], [16, 4], [20, 4], [20, 5], [100, 10]])
/** One number missing, anywhere but the answer: first or second, turn about, through all four signs. */
const INSIDE: [Sum, 'a' | 'b'][] = [
  [[1, '+', 1], 'b'], [[2, '+', 1], 'a'], [[2, '+', 2], 'b'], [[3, '+', 4], 'a'], [[3, '+', 2], 'b'], [[4, '+', 4], 'a'],
  [[5, '−', 2], 'b'], [[5, '−', 1], 'a'], [[10, '−', 3], 'b'], [[8, '−', 4], 'a'],
  [[2, '×', 3], 'b'], [[2, '×', 2], 'a'], [[3, '×', 3], 'b'], [[5, '×', 2], 'a'], [[4, '×', 4], 'b'],
  [[8, '÷', 2], 'a'], [[6, '÷', 3], 'b'], [[10, '÷', 5], 'a'], [[12, '÷', 4], 'b'], [[9, '÷', 3], 'a'],
]
/** Every number a box (the board's [3] + [8] = [11]); dictated. */
const ALL: Sum[] = [...sums('+', [[1, 1], [2, 1], [2, 3], [3, 8], [4, 4], [5, 5], [6, 4]]), ...sums('−', [[3, 1], [5, 2], [10, 3], [8, 4]]), ...sums('×', [[2, 2], [2, 3], [3, 3], [5, 2]]), ...sums('÷', [[4, 2], [6, 3], [8, 2], [10, 5], [12, 4]])]

/** Counting on, one number missing: by ones, twos, fives, tens and hundreds. */
const ROWS: [number[], number][] = [
  [[1, 2, 3, 4, 5], 2], [[1, 2, 3, 4, 5], 3], [[2, 3, 4, 5, 6], 3], [[3, 4, 5, 6, 7], 0], [[5, 6, 7, 8, 9], 2], [[6, 7, 8, 9, 10], 3], [[8, 9, 10, 11, 12], 2], [[11, 12, 13, 14, 15], 3], [[16, 17, 18, 19, 20], 2],
  [[2, 4, 6, 8, 10], 2], [[4, 6, 8, 10, 12], 3], [[5, 10, 15, 20, 25], 2], [[10, 20, 30, 40, 50], 2], [[30, 40, 50, 60, 70], 3], [[60, 70, 80, 90, 100], 2], [[100, 200, 300, 400, 500], 2],
]

/** Powers work up to 40 (Lan, Dec 4: "don't start with 40, work up to that"). */
const SQUARED = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 15, 20, 30, 40]
const CUBED = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 20, 30, 40]
const SUP = ['', '', '²', '³']
/** A power as the heading (20³, read as 20×20×20) over its one sum: only the answer a box, or every number. */
const power = (base: number, n: 2 | 3, all: boolean): [string[], Cue] => {
  const by = Array<string>(n).fill(all ? `[${base}]` : String(base)).join('×')
  return [[`${by}=[${fmt(base ** n)}]`], { heading: `${base}${SUP[n]}`, reads: Array(n).fill(base).join('×') }]
}

const ABC = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'
const range = (from: number, to: number, step = 1) => Array.from({ length: Math.floor((to - from) / step) + 1 }, (_, i) => String(from + i * step))
const letters = (from: string, to: string) => [...ABC.slice(ABC.indexOf(from), ABC.indexOf(to) + 1)]
/** Rows of letters: the chalkboard's A–H in two rows of four is the fifth. */
const LETTER_ROWS = [letters('A', 'B'), letters('A', 'C'), letters('A', 'D'), letters('A', 'F'), letters('A', 'H'), letters('E', 'H'), letters('I', 'L'), letters('M', 'P'), letters('Q', 'T'), letters('U', 'X'), letters('X', 'Z'), letters('I', 'P'), letters('Q', 'X'), letters('L', 'P'), letters('R', 'T'), letters('S', 'Z')]

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

/** The path: every tile in order. */
export function pathTiles(now = new Date()): Tile[] {
  return [
    tile('gap-middle', 'Missing letters', 'The middle letter', 8, PICTURES.map(([w, p]) => [[gapAt(w, 1)], pic(p, w)])),
    tile('gap-first', 'Missing letters', 'The first letter', 8, PICTURES.map(([w, p]) => [[gapAt(w, 0)], pic(p, w)])),
    tile('gap-last', 'Missing letters', 'The last letter', 8, PICTURES.map(([w, p]) => [[gapAt(w, 2)], pic(p, w)])),
    tile('gap-count', 'Missing numbers', 'Counting on', 8, ROWS.map(([row, at]) => [row.map((n, i) => (i === at ? `[${n}]` : String(n))).join(' ')])),
    tile('gap-add', 'Missing numbers', 'Adding', 8, ADD.map((s) => [written(s, ['c'])])),
    tile('gap-take', 'Missing numbers', 'Taking away', 8, TAKE.map((s) => [written(s, ['c'])])),
    tile('gap-times', 'Missing numbers', 'Times', 8, TIMES.map((s) => [written(s, ['c'])])),
    tile('gap-divide', 'Missing numbers', 'Dividing', 8, DIVIDE.map((s) => [written(s, ['c'])])),
    tile('gap-inside', 'Missing numbers', 'A number inside the sum', 8, INSIDE.map(([s, k]) => [written(s, [k])])),
    tile('gap-all', 'Missing numbers', 'Every number', 8, ALL.map((s) => [written(s, ['a', 'b', 'c'])])),
    tile('gap-word', 'Missing words', 'I see a …', 8, SEEN.map(([w, p]) => [[`I see a [${w}]`], pic(p, w)])),
    tile('squares', 'Powers', 'Squares', 8, SQUARED.map((b) => power(b, 2, false))),
    tile('squares-all', 'Powers', 'Squares, every number', 8, SQUARED.map((b) => power(b, 2, true))),
    tile('cubes', 'Powers', 'Cubes', 8, CUBED.map((b) => power(b, 3, false))),
    tile('cubes-all', 'Powers', 'Cubes, every number', 8, CUBED.map((b) => power(b, 3, true))),

    tile('number', 'Numbers', 'One number', 5, range(1, 20).map((n) => [n])),
    tile('number-rows', 'Numbers', 'Numbers in a row', 5, [range(1, 2), range(1, 3), range(1, 4), range(1, 5), range(1, 6), range(1, 8), range(1, 10), range(2, 4), range(3, 6), range(4, 8), range(5, 10), range(6, 10), range(10, 12), range(11, 15), range(16, 20), range(10, 50, 10)]),
    tile('letter', 'Letters', 'One letter', 4, [...ABC].map((c) => [c])),
    tile('letter-rows', 'Letters', 'Letters in a row', 4, LETTER_ROWS),
    tile('small', 'Small letters', 'One small letter', 4, [...ABC.toLowerCase()].map((c) => [c])),
    tile('small-rows', 'Small letters', 'Small letters in a row', 4, LETTER_ROWS.map((r) => r.map((c) => c.toLowerCase()))),
    tile('teens', 'Bigger numbers', 'Tens and teens', 8, [...range(10, 20), ...range(30, 100, 10)].map((n) => [n])),
    tile('bigger-rows', 'Bigger numbers', 'Bigger numbers in a row', 8, [['11', '12'], ['13', '14', '15'], ['10', '20', '30'], ['20', '30', '40', '50'], ['15', '16', '17'], ['18', '19', '20'], ['21', '22', '23'], ['30', '40', '50'], ['60', '70', '80'], ['90', '100'], ['100', '200', '300'], ['200', '300', '400'], ['500', '600', '700'], ['800', '900', '1000'], ['25', '50', '75', '100'], ['1000', '2000', '3000']]),
    tile('hundreds', 'Bigger numbers', 'Hundreds and thousands', 8, [...range(100, 1000, 100), ...range(2000, 10000, 1000)].map((n) => [n])),
    tile('word', 'Words', 'One word', 8, ['go', 'up', 'cat', 'dog', 'red', 'hat', 'big', 'pig', 'sun', 'bus', 'run', 'hop', 'fish', 'frog', 'duck', 'jump', 'tree', 'star'].map((w) => [w])),
    tile('words', 'Words', 'Two words', 8, ['cat dog', 'red hat', 'big pig', 'frog duck', 'run hop', 'big dog', 'red bus', 'big bed', 'the sun', 'my hat', 'a fox', 'the box', 'my cup', 'big fish', 'red car', 'the star'].map((w) => w.split(' '))),
    tile('sum-add', 'Sums', 'Adding sums', 8, ADD.map((s) => [written(s)])),
    tile('sum-take', 'Sums', 'Taking-away sums', 8, TAKE.map((s) => [written(s)])),
    tile('sum-times', 'Sums', 'Times sums', 8, TIMES.map((s) => [written(s)])),
    tile('sum-divide', 'Sums', 'Dividing sums', 8, DIVIDE.map((s) => [written(s)])),
    tile('date', 'Other things', 'The date', 8, [dateItems(now), ...DAYS.map((d) => [d]), ...MONTHS.map((m) => [m])]),
    tile('sentence', 'Other things', 'Sentences', 8, ['I can run', 'I can hop', 'I can jump', 'I see a cat', 'I see a dog', 'we can run', 'I like my hat', 'the dog is big', 'the hat is red', 'look at the pig', 'I am in bed', 'we like to play', 'he can hop', 'she can jump', 'the cat is on the bed', 'you and I can run'].map((w) => w.split(' '))),
    tile('time', 'Other things', 'Times of day', 8, ['1:00', '2:00', '3:00', '6:00', '9:00', '12:00', '7:30', '1:30', '2:30', '5:30', '8:30', '10:30', '3:15', '6:15', '4:45', '9:45'].map((t) => [t])),
    tile('big', 'Other things', 'Big numbers', 8, ['1,000', '2,000', '5,000', '10,000', '20,000', '50,000', '100,000', '200,000', '500,000', '1,000,000', '2,000,000', '5,000,000', '10,000,000', '100,000,000', '1,000,000,000', '1,000,000,000,000'].map((n) => [n])),
  ]
}

/** How many pages each stretch had on the paths before the tiles, by `pathV` (1: v1.106.0; 2: v1.116.0; 3: v1.117.0). */
const CLASSIC: [string, number][] = [['Numbers', 8], ['Letters', 6], ['Small letters', 2], ['Bigger numbers', 7], ['Words', 10], ['Sums', 11], ['Other things', 5]]
const OLD: Record<number, [string, number][]> = {
  1: CLASSIC,
  2: [['Missing letters', 9], ['Missing numbers', 8], ['Missing words', 3], ['Powers', 3], ...CLASSIC],
  3: [['Missing letters', 8], ['Missing numbers', 11], ['Missing words', 3], ['Powers', 8], ...CLASSIC],
}
/** The tile to open on for a place kept as a page number on an older path: the first tile of the stretch he was on. */
export function tileFromOld(pathV: number, level: number, tiles = pathTiles()): string {
  let left = Math.max(0, level)
  const stretches = OLD[pathV] ?? CLASSIC
  let stage = stretches[stretches.length - 1][0]
  for (const [name, count] of stretches) {
    if (left < count) {
      stage = name
      break
    }
    left -= count
  }
  return (tiles.find((t) => t.stage === stage) ?? tiles[0]).id
}

/** Which problem of a tile he is on: kept within the series. */
export const problemAt = (t: Tile, progress: Record<string, number>) => Math.max(0, Math.min(t.problems.length - 1, Math.floor(progress[t.id] ?? 0)))
