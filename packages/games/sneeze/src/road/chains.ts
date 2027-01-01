/**
 * The sneeze chains (Lan, Nov 12 2026). Sneeze² works because of four things
 * together: what pops out is the same kind of thing, so it sneezes again, all
 * the way down; what stays behind is a shape that shows the difference;
 * putting it back undoes it exactly; and the slider picks among the smaller
 * ones that could pop out. Each chain here keeps all four:
 *
 *   corner   a square pops a smaller square from its corner; an L stays (25 − 9 = 16)
 *   steps    a staircase pops a smaller staircase; its tallest columns stay (15 − 5 = 10)
 *   cubes    a cube pops a smaller cube from its corner; three walls stay (27 − 19 = 8)
 *   factors  a rectangle splits into equal copies and one pops out (60 ÷ 2 = 30); a prime can't
 *   powers   the same, with the number's own base (64 ÷ 2, 100 ÷ 10), down to 1
 *   rect     a rectangle keeps its biggest square and pops the rest (40 − 25 = 15, in blocks), down to a square
 *   sums     a number, in tens and ones, pops a smaller number (47 − 24 = 23, and back 23 + 24 = 47)
 *   table    a rectangle pops a smaller rectangle from its corner (144 − 88 = 56; it is labelled 7 × 8)
 *
 * The last two are for the number facts (Lan, Dec 13: the chains "have proven
 * to be a powerful tool for memorizing math facts"; one progression for adding
 * and subtracting, one for multiplying and dividing), and they have two
 * sliders, one along the bottom and one up the side, so that two numbers pick
 * what pops out and every fact can be reached.
 *
 * The foundation, kept so that geometry, curves, algebra and calculus can be
 * built on it later (Lan, Dec 13):
 *   - A shape is the heights of its columns, left to right: that is also a
 *     graph, the tops of the columns its curve (a staircase is a straight
 *     line; 1, 4, 9, 16 a parabola).
 *   - A number is always a count of blocks, an area. Sentences are in blocks.
 *   - The two sliders are the two axes: from the bottom-left corner, across
 *     to the right and up, small to big.
 *   - Smaller cells (`k`) are how steps will become smooth.
 *   - What stays is the difference, and putting back is the sum: the two
 *     undo each other.
 *
 * Below one they go on into decimals, as Sneeze² does (Lan, Nov 12: a chain
 * from a low start is over too soon): a shape is then counted in smaller
 * cells, each worth 10^-k (`k` decimal places, to 0.0001), and drawn smaller
 * to match. A one on the corner chain is a 10 × 10 of hundredths
 * (1 − 0.19 = 0.81); on the steps a staircase of four tenths (1 − 0.4 = 0.6);
 * on the cubes a 10 × 10 × 10 of thousandths (1 − 0.271 = 0.729, to 0.001);
 * on powers it is divided again (1 ÷ 2 = 0.5, 1 ÷ 10 = 0.1). Factors still
 * end at a prime and the rectangles at a square: that is what they are for.
 *
 * Pure rules: what a shape becomes, the sentence, and what "Guess first" asks.
 * Sneeze² itself (rules.ts, sim.ts) is the first window on the path, unchanged.
 */

/**
 * A shape of blocks standing on the floor: the height of each column, left to
 * right. `deep`: seen from the front, and as many blocks deep as it is wide
 * (the cubes chain): a square is then a cube, and an L is a cube with a
 * smaller cube gone from its top right front corner (a floor and two walls).
 */
export type Shape = number[] & { deep?: true }

/** The smallest cell is a ten-thousandth, as in Sneeze². */
export const MAX_K = 4
/** What `cells` cells are worth when each is 10^-k. */
export const valueOf = (cells: number, k: number) => cells / 10 ** k
/** How wide a cell is, in blocks: a hundredth is a tenth of a block across, so areas stay true. */
export const unitOf = (k: number) => 10 ** (-k / 2)
/** The same for this shape: a deep one's cell is a cube, so a thousandth is a tenth of a block across. */
export const cellOf = (s: Shape, k: number) => (s.deep ? 10 ** (-k / 3) : unitOf(k))
/** How far up and to the right each block of depth is drawn, in blocks. */
export const DEPTH = 0.3
const tidy = (x: number) => Number(x.toFixed(MAX_K))

/** How many blocks: a deep shape is its whole cube less the cube gone from its corner. */
export const count = (s: Shape) => (s.deep ? s.length ** 3 - (s.length - s[s.length - 1]) ** 3 : s.reduce((a, b) => a + b, 0))
export const high = (s: Shape) => s.reduce((a, b) => (b > a ? b : a), 0)
/** `rows` rows of `cols`. */
export const rect = (rows: number, cols: number): Shape => Array.from({ length: cols }, () => rows)
/** A staircase down from `n`: its tallest column at the left. */
export const stairs = (n: number): Shape => Array.from({ length: n }, (_, i) => n - i)
export const isRect = (s: Shape) => s.every((h) => h === s[0])
export const same = (a: Shape, b: Shape) => a.length === b.length && !a.deep === !b.deep && a.every((h, i) => h === b[i])
const deep = (s: Shape): Shape => Object.assign(s, { deep: true as const })
/** A cube `n` each way. */
export const cube = (n: number): Shape => deep(rect(n, n))
/** A cube `n` each way with a cube of `out` gone from its corner. */
export const shell = (n: number, out: number): Shape => deep([...rect(n, n - out), ...rect(n - out, out)])
export const isCube = (s: Shape) => !!s.deep && isRect(s) && s[0] === s.length
/** A number as tens and ones: columns of ten, then its ones (47: four columns of ten and one of seven). */
export const tens = (n: number): Shape => [...rect(10, Math.floor(n / 10)), ...(n % 10 ? [n % 10] : [])]
/** Two numbers as one pick (rows and columns), or as a rectangle's key. */
const PAIR = 100000
export const pairOf = (rows: number, cols: number) => rows * PAIR + cols
const isStairs = (s: Shape) => s.every((h, i) => h === s.length - i)
const triangle = (k: number) => (k * (k + 1)) / 2

export const CHAINS = ['corner', 'steps', 'cubes', 'factors', 'powers', 'rect', 'sums', 'table'] as const
export type ChainId = (typeof CHAINS)[number]

/** A piece of a sneeze: where its bottom-left corner is, in blocks from the sneezer's, and whether it flies. */
export interface Part {
  shape: Shape
  x: number
  y: number
  fly: boolean
}

/** A number sentence, token by token: numbers and the signs + − × ÷ =. */
export type Says = (number | string)[]

/** One fact for the progress log, written as the drills write theirs (7+3, 10−3, 3×4, 12÷4). */
export interface Fact {
  concept: string
  item: string
}

export interface Outcome {
  says: Says
  /** Guess first: the sentence with a ? in it, and the number that goes there. */
  ask: Says
  answer: number
  /** The decimal places the numbers are counted in (Guess first makes its near misses in those). */
  k: number
  fact?: Fact
}

export interface Sneezed extends Outcome {
  /** The shape it stands in to do this (its copies side by side or stacked; a one as its smaller cells), if not as it stands now. */
  as?: Shape
  /** The ones that stay, then the one that flies: that one sneezes next. */
  parts: Part[]
  /** Putting the one that flew back: the opposite sentence. */
  back: Outcome
  /** Factors and powers: what it was divided by. */
  factor?: number
  /** Factors and powers, when most of the copies stay as one block: every copy, to be marked off on the shape so he still sees what it is made of. */
  marks?: Part[]
}

const ADD = '2.OA.B.2'
const TIMES = '3.OA.C.7'
/** Only the sums the drills ask count as facts for the progress log. */
const minus = (whole: number, off: number): Fact | undefined => (whole <= 20 ? { concept: ADD, item: `${whole}−${off}` } : undefined)
const plus = (a: number, b: number): Fact | undefined => (a + b <= 20 ? { concept: ADD, item: `${a}+${b}` } : undefined)
const table = (a: number, b: number, item: string): Fact | undefined => (a <= 10 && b <= 10 ? { concept: TIMES, item } : undefined)

/** whole − stays = out, counted in cells of 10^-k. */
function taking(wholeCells: number, staysCells: number, k: number): Pick<Sneezed, 'says' | 'ask' | 'answer' | 'k' | 'fact' | 'back'> {
  const [whole, stays, out] = [wholeCells, staysCells, wholeCells - staysCells].map((c) => valueOf(c, k))
  return {
    says: [whole, '−', stays, '=', out],
    ask: [whole, '−', stays, '=', '?'],
    answer: out,
    k,
    fact: k ? undefined : minus(whole, stays),
    back: { says: [out, '+', stays, '=', whole], ask: [out, '+', stays, '=', '?'], answer: whole, k, fact: k ? undefined : plus(out, stays) },
  }
}

export function divisors(n: number): number[] {
  const [lo, hi]: number[][] = [[], []]
  for (let d = 1; d * d <= n; d++)
    if (n % d === 0) {
      lo.push(d)
      if (d * d < n) hi.unshift(n / d)
    }
  return [...lo, ...hi]
}

/** Never divided by more than this in one sneeze (a million ÷ 1,000 would be a thousand copies). */
export const MOST_COPIES = 100
/**
 * The most copies that come apart as pieces of their own. Divided by more than that, only the one that pops out
 * comes away and the rest stay as one block (Lan, Dec 13: 10,000 ÷ 100 stood as 99 separate hundreds in a stack,
 * and the tablet slowed to a crawl). Twelve, so that the twelve times table still comes apart.
 */
export const MOST_LOOSE = 12

/** What n is a power of, smallest first (64: 2, 4, 8, 64; 12: only itself). */
export function basesOf(n: number): number[] {
  const out: number[] = []
  for (let e = Math.floor(Math.log2(n)) + 1; e >= 1; e--) {
    const b = Math.round(n ** (1 / e))
    if (b >= 2 && b ** e === n && !out.includes(b)) out.push(b)
  }
  return out
}

/** How many more decimal places `n` cells need before they divide by f (null: more than there are). */
function placesFor(n: number, k: number, f: number): number | null {
  for (let j = 0; k + j <= MAX_K; j++) if ((n * 10 ** j) % f === 0) return j
  return null
}

/**
 * What a number can be divided by here. Factors: anything between 1 and
 * itself (a prime: nothing). Powers: its bases (64: 2, 4, 8); at one and
 * below, whatever still comes out even within four decimal places.
 */
export function factorsOf(chain: ChainId, n: number, k = 0): number[] {
  if (chain === 'factors') return k ? [] : divisors(n).filter((d) => d > 1 && d < n && d <= MOST_COPIES)
  if (chain !== 'powers') return []
  if (k > 0 || n === 1) return [2, 4, 5, 8, 10].filter((f) => placesFor(n, k, f) !== null)
  const bases = basesOf(n)
  return bases.length > 1 ? bases.filter((b) => b < n && (b <= MOST_COPIES || b === bases[0])) : bases
}

/**
 * How n stands to be divided by f: f copies of one piece (`r` rows of `c`),
 * `a` of them up and `b` across. The squarest whole there is, a little wider
 * rather than taller, and plain stacks or rows of copies before grids.
 */
export function arrange(n: number, f: number): { r: number; c: number; a: number; b: number } {
  const m = n / f
  let best = { r: 1, c: m, a: f, b: 1 }
  let least = Infinity
  for (const r of divisors(m))
    for (const a of divisors(f)) {
      const [c, b] = [m / r, f / a]
      const [h, w] = [a * r, b * c]
      const score = Math.abs(Math.log(h / w)) + (h > w ? 0.2 : 0) + (a > 1 && b > 1 ? 0.3 : 0) + 0.05 * Math.abs(Math.log(r / c))
      if (score < least - 1e-9) [best, least] = [{ r, c, a, b }, score]
    }
  return best
}

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, Math.round(v)))

/** The rows and columns of the rectangle a pick pops from a `rows` × `cols` one: at least one block, never all of it. */
function tableSides(pick: number, rows: number, cols: number): [number, number] {
  let [j, i] = [clamp(Math.floor(pick / PAIR), 1, rows), clamp(pick % PAIR, 1, cols)]
  if (j === rows && i === cols) {
    if (rows > 1) j--
    else i--
  }
  return [j, i]
}

/**
 * The most squares a rectangle keeps as squares of their own. More than that stay as one block (Lan, Dec 13: a column
 * of 40 keeping 37 squares stood as 37 separate ones in a tower, which fell over and slowed the tablet to a crawl).
 */
export const MOST_SQUARES = 4
/** The most squares a rectangle can keep and still pop something out. */
const mostSquares = (short: number, long: number) => (long % short ? Math.floor(long / short) : long / short - 1)

/**
 * What this shape sneezes on this chain (null: it can't). `pick` is what he
 * chose on the slider: the side of the square or staircase that pops out, the
 * number to divide by, or how many squares the rectangle keeps. Without it,
 * the first thing on the slider: the biggest one out, the smallest factor
 * (below one: `last`, what it was divided by before). `k`: the decimal
 * places its cells are counted in; the answer's may be more (`.k`, with `.as`
 * the shape in those cells).
 */
export function sneezeOf(chain: ChainId, s: Shape, pick?: number, k = 0, last?: number): Sneezed | null {
  const n = count(s)
  switch (chain) {
    case 'corner': {
      if (!isRect(s) || s[0] !== s.length) return null
      // A single cell is a 10 × 10 of cells a hundredth of it.
      const fine = s.length === 1
      if (fine && k + 2 > MAX_K) return null
      const side = fine ? 10 : s.length
      const out = clamp(pick ?? side - 1, 1, side - 1)
      // The L that stays: full columns, then the ones under the square that left.
      const stays = [...rect(side, side - out), ...rect(side - out, out)]
      return {
        as: fine ? rect(10, 10) : undefined,
        parts: [
          { shape: stays, x: 0, y: 0, fly: false },
          { shape: rect(out, out), x: side - out, y: side - out, fly: true },
        ],
        ...taking(side * side, side * side - out * out, fine ? k + 2 : k),
      }
    }
    case 'steps': {
      if (!isStairs(s)) return null
      // A single cell is ten tenths: a staircase of four.
      const fine = s.length === 1
      if (fine && k + 1 > MAX_K) return null
      const whole = fine ? stairs(4) : s
      const top = whole.length
      const out = clamp(pick ?? top - 1, 1, top - 1)
      return {
        as: fine ? whole : undefined,
        parts: [
          { shape: whole.slice(0, top - out), x: 0, y: 0, fly: false },
          { shape: stairs(out), x: top - out, y: 0, fly: true },
        ],
        ...taking(triangle(top), triangle(top) - triangle(out), fine ? k + 1 : k),
      }
    }
    case 'cubes': {
      if (!isCube(s)) return null
      // A single cell is a 10 × 10 × 10 of cells a thousandth of it.
      const fine = s.length === 1
      if (fine && k + 3 > MAX_K) return null
      const side = fine ? 10 : s.length
      const out = clamp(pick ?? side - 1, 1, side - 1)
      return {
        as: fine ? cube(10) : undefined,
        parts: [
          { shape: shell(side, out), x: 0, y: 0, fly: false },
          { shape: cube(out), x: side - out, y: side - out, fly: true },
        ],
        ...taking(side ** 3, side ** 3 - out ** 3, fine ? k + 3 : k),
      }
    }
    case 'factors':
    case 'powers': {
      if (!isRect(s)) return null
      const fs = factorsOf(chain, n, k)
      if (!fs.length) return null
      // Below one it goes on by what it was divided by, for as long as that comes out even (thirds never do: 9 ends at one).
      const below = k > 0 || n === 1
      const f = pick !== undefined && fs.includes(pick) ? pick : below && last !== undefined ? last : fs[0]
      if (!fs.includes(f)) return null
      // In as many more decimal places as it takes to come out even.
      const more = placesFor(n, k, f) ?? 0
      const [cells, k2] = [n * 10 ** more, k + more]
      const m = cells / f
      const { r, c, a, b } = arrange(cells, f)
      const as = rect(a * r, b * c)
      const copies: Part[] = []
      for (let i = 0; i < a; i++) for (let j = 0; j < b; j++) copies.push({ shape: rect(r, c), x: j * c, y: i * r, fly: i === a - 1 && j === b - 1 })
      // Many copies: all but the one that flies (the top right one) stay together, the whole with that corner gone.
      const loose = f <= MOST_LOOSE
      const parts: Part[] = loose
        ? copies
        : [
            { shape: [...rect(a * r, (b - 1) * c), ...(a > 1 ? rect((a - 1) * r, c) : [])], x: 0, y: 0, fly: false },
            { shape: rect(r, c), x: (b - 1) * c, y: (a - 1) * r, fly: true },
          ]
      const [whole, each] = [valueOf(cells, k2), valueOf(m, k2)]
      return {
        as: more === 0 && same(as, s) ? undefined : as,
        parts,
        marks: loose ? undefined : copies,
        factor: f,
        says: [whole, '÷', f, '=', each],
        ask: [whole, '÷', f, '=', '?'],
        answer: each,
        k: k2,
        fact: k2 ? undefined : table(f, m, `${n}÷${f}`),
        back: { says: [f, '×', each, '=', whole], ask: [f, '×', each, '=', '?'], answer: whole, k: k2, fact: k2 ? undefined : table(f, m, `${f}×${m}`) },
      }
    }
    case 'rect': {
      const [rows, cols] = [s[0], s.length]
      if (!isRect(s) || rows === cols) return null
      const [short, long] = [Math.min(rows, cols), Math.max(rows, cols)]
      const keep = clamp(pick ?? 1, 1, mostSquares(short, long))
      const wide = cols > rows
      const off = keep * short
      return {
        parts: [
          ...(keep <= MOST_SQUARES
            ? Array.from({ length: keep }, (_, i) => ({ shape: rect(short, short), x: wide ? i * short : 0, y: wide ? 0 : i * short, fly: false }))
            : [{ shape: wide ? rect(rows, off) : rect(off, cols), x: 0, y: 0, fly: false }]),
          { shape: wide ? rect(rows, cols - off) : rect(rows - off, cols), x: wide ? off : 0, y: wide ? 0 : off, fly: true },
        ],
        // Said in blocks, as every other chain is (Lan, Dec 13: "the total amounts of the rectangle subtracted, not the single dimension"):
        // 5 × 8 loses its 5 × 5: 40 − 25 = 15, and back together 15 + 25 = 40.
        ...taking(rows * cols, off * short, 0),
      }
    }
    case 'sums': {
      // Any number of blocks in columns of no more than ten. It stands as the two numbers it is about to be, side by side; `pick` is how many pop out (half, without one).
      if (s.deep || k > 0 || n < 2 || high(s) > 10) return null
      const out = clamp(pick ?? Math.floor(n / 2), 1, n - 1)
      const [stays, flies] = [tens(n - out), tens(out)]
      const as: Shape = [...stays, ...flies]
      return {
        as: same(as, s) ? undefined : as,
        parts: [
          { shape: stays, x: 0, y: 0, fly: false },
          { shape: flies, x: stays.length, y: 0, fly: true },
        ],
        ...taking(n, n - out, 0),
      }
    }
    case 'table': {
      // A rectangle pops a smaller one from its top right corner: `pick` is its rows and columns (pairOf). Without one, a row less of the same width: down the times table of its columns.
      if (s.deep || k > 0 || n < 2 || !isRect(s)) return null
      const [rows, cols] = [s[0], s.length]
      const [j, i] = tableSides(pick ?? (rows > 1 ? pairOf(rows - 1, cols) : pairOf(1, cols - 1)), rows, cols)
      const stays: Shape = i === cols ? rect(rows - j, cols) : j === rows ? rect(rows, cols - i) : [...rect(rows, cols - i), ...rect(rows - j, i)]
      const out = j * i
      return {
        parts: [
          { shape: stays, x: 0, y: 0, fly: false },
          { shape: rect(j, i), x: cols - i, y: rows - j, fly: true },
        ],
        // The sentence is what the sneeze did, in blocks, as on every chain (Lan, Dec 13: "the operation that was just performed during
        // the sneeze", not a description of the block that came out): 144 − 88 = 56. Its times fact is the label it wears: 7 × 8 over 56.
        ...taking(rows * cols, rows * cols - out, 0),
      }
    }
  }
}

/**
 * The slider, as in Sneeze² (Lan, Nov 12: it is how he chooses what the
 * sneeze will be): everything this shape could pop out, the biggest at the
 * left. `at` is where the thumb rests: what a tap would do now. Null: there
 * is nothing to choose.
 */
export interface Slider {
  values: number[]
  at: number
  labels: string[]
}

export function sliderOf(chain: ChainId, s: Shape, k = 0, last?: number): Slider | null {
  const now = sneezeOf(chain, s, undefined, k, last)
  const n = count(s)
  const down = (from: number) => Array.from({ length: from }, (_, i) => from - i)
  const make = (values: number[], label: (v: number) => string, at = values[0]): Slider | null => (values.length < 2 ? null : { values, at, labels: values.map(label) })
  // Powers below one: he can still pick another number to divide by when the one it was going by no longer comes out even (the thumb is then on none).
  if (chain === 'powers' && isRect(s)) return make(factorsOf(chain, n, k), (f) => `÷ ${f}`, now?.factor ?? -1)
  if (!now) return null
  if (chain === 'sums' || chain === 'table') return slidersOf(chain, s, k, last)?.x ?? null
  // What would pop out, as it will be written: in the cells the sneeze is counted in.
  const whole = now.as ?? s
  switch (chain) {
    case 'corner':
      return make(down(whole.length - 1), (v) => fmt(valueOf(v * v, now.k)))
    case 'steps':
      return make(down(whole.length - 1), (v) => fmt(valueOf(triangle(v), now.k)))
    case 'cubes':
      return make(down(whole.length - 1), (v) => fmt(valueOf(v ** 3, now.k)))
    case 'factors':
    case 'powers':
      return make(factorsOf(chain, n, k), (f) => `÷ ${f}`, now.factor)
    case 'rect': {
      const [short, long] = [Math.min(s[0], s.length), Math.max(s[0], s.length)]
      return make(Array.from({ length: mostSquares(short, long) }, (_, i) => i + 1), (k) => `− ${fmt(k * short * short)}`)
    }
    default:
      return null
  }
}

/**
 * Both sliders (Lan, Dec 13: "another slider on the vertical to control
 * second variable selection"): `x` along the bottom and `y` up the side, as
 * the two axes are, small to big. `pickOf` is the pick their two thumbs make
 * together, and `partsOf` where the thumbs stand for a pick. The chains with
 * one thing to choose have only `x`.
 */
export interface Sliders {
  x: Slider | null
  y: Slider | null
  pickOf: (x: number, y: number) => number
  partsOf: (pick: number) => { x: number; y: number }
}
export function slidersOf(chain: ChainId, s: Shape, k = 0, last?: number): Sliders | null {
  const upTo = (to: number, step = 1, from = 0) => Array.from({ length: Math.floor((to - from) / step) + 1 }, (_, i) => from + i * step)
  const axis = (values: number[], at: number): Slider | null => (values.length < 2 ? null : { values, at, labels: values.map((v) => fmt(v)) })
  if (chain === 'sums') {
    const n = count(s)
    if (!sneezeOf(chain, s, undefined, k)) return null
    // How many pop out: its ones along the bottom and its tens up the side (above a hundred, tens and hundreds; above a thousand, hundreds and thousands).
    const u = n <= 100 ? 1 : n <= 1000 ? 10 : 100
    const within = (v: number) => Math.min(n - 1, Math.max(1, v))
    const partsOf = (pick: number) => {
      const v = within(pick)
      const y = Math.floor(v / (10 * u)) * 10 * u
      return { x: Math.floor((v - y) / u) * u, y }
    }
    const at = partsOf(Math.floor(n / 2))
    if (n <= 10) return { x: axis(upTo(n - 1, 1, 1), at.x), y: null, pickOf: (x) => within(x), partsOf: (pick) => ({ x: within(pick), y: 0 }) }
    return { x: axis(upTo(9 * u, u), at.x), y: axis(upTo(Math.floor((n - 1) / (10 * u)) * 10 * u, 10 * u), at.y), pickOf: (x, y) => within(x + y), partsOf }
  }
  if (chain === 'table') {
    if (!sneezeOf(chain, s, undefined, k) || !isRect(s)) return null
    const [rows, cols] = [s[0], s.length]
    // The rectangle that pops out: its columns along the bottom, its rows up the side.
    const partsOf = (pick: number) => {
      const [j, i] = tableSides(pick, rows, cols)
      return { x: i, y: j }
    }
    const at = partsOf(rows > 1 ? pairOf(rows - 1, cols) : pairOf(1, cols - 1))
    return { x: axis(upTo(cols, 1, 1), at.x), y: axis(upTo(rows, 1, 1), at.y), pickOf: (x, y) => pairOf(...tableSides(pairOf(y || 1, x || 1), rows, cols)), partsOf }
  }
  const x = sliderOf(chain, s, k, last)
  return x ? { x, y: null, pickOf: (v) => v, partsOf: (pick) => ({ x: pick, y: 0 }) } : null
}

/** What is written over a shape: its number, how many blocks it is (Lan, Nov 12: on every one, never only a sum). */
export function labelOf(_chain: ChainId, s: Shape, k = 0): Says {
  return [valueOf(count(s), k)]
}

/** Written small with the number: a rectangle's sides on the rectangle chain (5 × 8), a whole cube's on the cubes (3 × 3 × 3). */
export function sidesOf(chain: ChainId, s: Shape, k = 0): Says | null {
  if (chain === 'cubes') return isCube(s) && !k && s.length > 1 ? [s.length, '×', s.length, '×', s.length] : null
  // A number in tens and ones: 47 is 40 + 7.
  if (chain === 'sums') return count(s) > 10 && count(s) % 10 ? [count(s) - (count(s) % 10), '+', count(s) % 10] : null
  return (chain === 'rect' || chain === 'table') && isRect(s) ? [s[0], '×', s.length] : null
}

/** Something to start from: `key` is how it is remembered, `title` and `sub` what its card says. */
export interface Start {
  key: number
  shape: Shape
  title: string
  sub: string
}

const RECTS: [number, number][] = [[2, 3], [3, 5], [5, 8], [8, 13], [13, 21], [4, 6], [6, 9], [6, 10], [8, 12], [3, 7], [4, 10], [5, 12], [21, 34], [34, 55], [12, 20], [15, 25], [16, 24], [9, 24], [20, 30], [7, 20], [10, 26], [18, 48]]
/** Sides 2 to 20, as the Square Club's are in Sneeze² (Lan, Nov 12: bigger numbers in every chain's set). */
const SIDES = Array.from({ length: 19 }, (_, i) => i + 2)
/** The big ones, in round numbers, as Sneeze²'s Rounds are (Lan, Nov 13: much higher, and any number he types). */
const BIG_SIDES = [25, 30, 40, 50, 100, 200, 500, 1000, 2000, 5000, 10000]
const BIG_RECTS: [number, number][] = [[55, 89], [89, 144], [144, 233], [233, 377], [100, 160], [30, 100], [100, 250], [120, 200], [360, 1000], [610, 987], [1000, 1600], [1000, 1001], [2584, 4181], [6000, 10000]]

/** The biggest side a shape can have (a square of 100,000,000; a cube of 1,000,000,000,000), and the biggest number to divide. */
export const MAX_SIDE = 10000
export const MOST: Record<ChainId, number> = { corner: MAX_SIDE ** 2, steps: triangle(MAX_SIDE), cubes: MAX_SIDE ** 3, factors: 10000, powers: 10 ** 9, rect: MAX_SIDE, sums: 1000, table: 1000 }
/** Numbers to add and subtract: every one to 20 (all the facts), then bigger ones. */
const SUMS = [5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 24, 30, 36, 47, 50, 60, 75, 99, 100]
const BIG_SUMS = [120, 150, 200, 250, 365, 500, 750, 1000]
/** Times tables: ten rows of 2 to 10, and the twelves. */
const TABLES: [number, number][] = [[10, 2], [10, 3], [10, 4], [10, 5], [10, 6], [10, 7], [10, 8], [10, 9], [10, 10], [12, 11], [12, 12]]
const BIG_TABLES: [number, number][] = [[15, 15], [20, 20], [25, 25], [30, 30], [12, 25], [20, 50], [40, 40], [50, 50], [100, 100]]

/** A number with its thousands apart: 1,000,000. */
export const fmt = (n: number) => n.toLocaleString('en-US', { maximumFractionDigits: MAX_K })

/** A rectangle's two sides as one key (the ones saved before Nov 13 were rows × 100 + columns). */
const RECT_KEY = PAIR
const rectKey = pairOf
const sidesOfKey = (key: number): [number, number] => (key >= RECT_KEY ? [Math.floor(key / RECT_KEY), key % RECT_KEY] : [Math.floor(key / 100), key % 100])

const whole = (x: number) => Number.isSafeInteger(x) && x > 0
const squareStart = (k: number): Start => ({ key: k * k, shape: rect(k, k), title: fmt(k * k), sub: `${fmt(k)} × ${fmt(k)}` })
const stairsStart = (k: number): Start => ({ key: triangle(k), shape: stairs(k), title: fmt(triangle(k)), sub: k <= 4 ? stairs(k).reverse().join(' + ') : `1 + 2 + … + ${fmt(k)}` })
const cubeStart = (k: number): Start => ({ key: k ** 3, shape: cube(k), title: fmt(k ** 3), sub: `${fmt(k)} × ${fmt(k)} × ${fmt(k)}` })
const rectStart = (r: number, c: number): Start => ({ key: rectKey(r, c), shape: rect(r, c), title: `${fmt(r)} × ${fmt(c)}`, sub: fmt(r * c) })
const sumStart = (n: number): Start => ({ key: n, shape: tens(n), title: fmt(n), sub: n > 10 && n % 10 ? `${fmt(n - (n % 10))} + ${n % 10}` : n > 10 ? `${fmt(n / 10)} × 10` : '' })
function dividingStart(chain: ChainId, n: number): Start {
  const shape = sneezeOf(chain, [n])?.as ?? [n]
  return { key: n, shape, title: fmt(n), sub: `${fmt(shape[0])} × ${fmt(shape.length)}` }
}

const STARTS: Record<ChainId, Start[]> = {
  corner: SIDES.map(squareStart),
  steps: SIDES.map(stairsStart),
  cubes: SIDES.map(cubeStart),
  factors: [12, 16, 18, 20, 24, 30, 36, 48, 60, 72, 100, 120, 144, 180, 200, 240, 360, 400].map((n) => dividingStart('factors', n)),
  powers: [4, 8, 16, 32, 64, 9, 27, 81, 25, 125, 100, 128, 256, 512, 1024, 243, 729, 625, 1000, 10000].map((n) => dividingStart('powers', n)),
  rect: RECTS.map(([r, c]) => rectStart(r, c)),
  sums: SUMS.map(sumStart),
  table: TABLES.map(([r, c]) => rectStart(r, c)),
}
const BIG: Record<ChainId, Start[]> = {
  corner: BIG_SIDES.map(squareStart),
  steps: BIG_SIDES.map(stairsStart),
  cubes: BIG_SIDES.map(cubeStart),
  factors: [500, 600, 720, 840, 1000, 1200, 2000, 2520, 3600, 5000, 5040, 7200, 10000].map((n) => dividingStart('factors', n)),
  powers: [2048, 4096, 65536, 1048576, 2187, 6561, 59049, 3125, 15625, 100000, 1000000, 100000000, 1000000000].map((n) => dividingStart('powers', n)),
  rect: BIG_RECTS.map(([r, c]) => rectStart(r, c)),
  sums: BIG_SUMS.map(sumStart),
  table: BIG_TABLES.map(([r, c]) => rectStart(r, c)),
}
/** The one each chain opens on the first time. */
const FIRST: Record<ChainId, number> = { corner: 25, steps: 15, cubes: 64, factors: 24, powers: 16, rect: rectKey(5, 8), sums: 10, table: rectKey(10, 5) }

export const startsOf = (chain: ChainId) => STARTS[chain]
/** The big ones, in round numbers. */
export const bigStartsOf = (chain: ChainId) => BIG[chain]

/** The side of the square, staircase or cube that `n` blocks make here, if they make one. */
function sideFor(chain: ChainId, n: number): number | null {
  const k = chain === 'corner' ? Math.round(Math.sqrt(n)) : chain === 'cubes' ? Math.round(Math.cbrt(n)) : Math.round((Math.sqrt(8 * n + 1) - 1) / 2)
  const back = chain === 'corner' ? k * k : chain === 'cubes' ? k ** 3 : triangle(k)
  return back === n && k >= 2 && k <= MAX_SIDE ? k : null
}

/**
 * Any number he types (Lan, Nov 13), if it is one of this chain's: a square,
 * a staircase number, a cube, a number that divides, a power, or (`b`) the
 * two sides of a rectangle that isn't a square. Null: it isn't one.
 */
export function typedStart(chain: ChainId, a: number, b?: number): Start | null {
  if (!whole(a)) return null
  if (chain === 'rect') return b !== undefined && whole(b) && a !== b && Math.max(a, b) <= MAX_SIDE ? rectStart(a, b) : null
  // Any two numbers make a rectangle to take times facts from (a square too); any number from 2 can be added and subtracted.
  if (chain === 'table') return b !== undefined && whole(b) && a * b >= 2 && Math.max(a, b) <= MOST.table ? rectStart(a, b) : null
  if (chain === 'sums') return a >= 2 && a <= MOST.sums ? sumStart(a) : null
  if (a > MOST[chain]) return null
  if (chain === 'factors') return factorsOf(chain, a).length ? dividingStart(chain, a) : null
  if (chain === 'powers') return basesOf(a).some((x) => x < a && x <= MOST_COPIES) ? dividingStart(chain, a) : null
  const k = sideFor(chain, a)
  return k === null ? null : chain === 'corner' ? squareStart(k) : chain === 'cubes' ? cubeStart(k) : stairsStart(k)
}

/** When what he typed isn't one of the chain's: the nearest below and above that are. */
export function nearStarts(chain: ChainId, n: number): Start[] {
  if (!whole(n) || chain === 'rect' || chain === 'table' || chain === 'sums') return []
  const ok = (x: number) => typedStart(chain, x)
  let found: (Start | null)[]
  if (chain === 'factors') {
    const seek = (d: number) => {
      for (let x = n + d; x >= 4 && x <= MOST.factors; x += d) if (ok(x)) return ok(x)
      return null
    }
    found = [seek(-1), seek(1)]
  } else if (chain === 'powers') {
    // The powers either side, of any base up to a hundred.
    let [lo, hi] = [0, Infinity]
    for (let e = 2; e <= 30; e++) {
      const base = Math.floor(n ** (1 / e))
      for (const x of [base - 1, base, base + 1, base + 2]) {
        const v = x ** e
        if (x < 2 || x > MOST_COPIES || v > MOST.powers) continue
        if (v < n && v > lo) lo = v
        if (v > n && v < hi) hi = v
      }
    }
    found = [lo ? ok(lo) : null, hi < Infinity ? ok(hi) : null]
  } else {
    const root = chain === 'corner' ? Math.sqrt(n) : chain === 'cubes' ? Math.cbrt(n) : (Math.sqrt(8 * n + 1) - 1) / 2
    const k = Math.min(MAX_SIDE - 1, Math.max(1, Math.floor(root + 1e-9)))
    const make = chain === 'corner' ? squareStart : chain === 'cubes' ? cubeStart : stairsStart
    found = [k >= 2 ? make(k) : null, make(k + 1)]
  }
  return found.filter((s): s is Start => !!s && s.key !== n)
}

/** The picker lists every valid starting number. Store just keys here.
 * A 10,000³ start alone has 10,000 columns, so only build the visible
 * cards. One is the end of a split, hence the first splittable side is 2. */
export function sequenceKeys(chain: ChainId): number[] {
  const range = (lo: number, hi: number) => Array.from({ length: hi - lo + 1 }, (_, i) => lo + i)
  switch (chain) {
    case 'corner': return range(2, MAX_SIDE).map(k => k * k)
    case 'cubes': return range(2, MAX_SIDE).map(k => k ** 3)
    case 'steps': return range(2, MAX_SIDE).map(triangle)
    case 'sums': return range(2, MOST.sums)
    case 'factors': return range(4, MOST.factors).filter(n => factorsOf('factors', n).length > 0)
    case 'powers': {
      const powers = new Set<number>()
      for (let base = 2; base <= MOST_COPIES; base++) {
        for (let v = base * base; v <= MOST.powers; v *= base) powers.add(v)
      }
      return [...powers].sort((a, b) => a - b)
    }
    // These are two independent sides, not a sequence of scalar values.
    case 'rect': case 'table': return []
  }
}

const PAGE_SIZE = 20
export function startPage(chain: ChainId, keys: number[], index: number) {
  const pages = Math.ceil(keys.length / PAGE_SIZE)
  const page = Math.max(0, Math.min(pages - 1, Math.trunc(index)))
  const starts = keys.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE).map(n => startOf(chain, n))
  return { page, pages, starts }
}

export function pageContaining(keys: number[], key: number | null) {
  return key === null ? 0 : Math.max(0, Math.floor(keys.indexOf(key) / PAGE_SIZE))
}

/** What a remembered key starts: one of the cards, or a number he typed; else the chain's first. */
export function startOf(chain: ChainId, key: number): Start {
  const card = [...STARTS[chain], ...BIG[chain]].find((s) => s.key === key)
  if (card) return card
  const typed = chain === 'rect' || chain === 'table' ? typedStart(chain, ...sidesOfKey(key)) : typedStart(chain, key)
  return typed ?? startOf(chain, FIRST[chain])
}

/** The most blocks across or up that a shape can reach on this chain (the stage is scaled to it). */
export function spanOf(chain: ChainId, s: Shape): number {
  const n = count(s)
  const forms = factorsOf(chain, n).map((f) => arrange(n, f))
  if (s.deep) return s.length * (1 + DEPTH)
  // A number stands as two numbers side by side: a column or two wider.
  if (chain === 'sums') return Math.max(Math.ceil(n / 10) + 2, high(s))
  return Math.max(s.length, high(s), ...forms.map((q) => Math.max(q.a * q.r, q.b * q.c)))
}

/** Guess first for an answer counted in 10^-k: its near misses are in those too (0.81: 0.82, 0.8). */
export function choicesFor(answer: number, k: number, seed: number): number[] {
  return optionsFor(Math.round(answer * 10 ** k), seed).map((c) => valueOf(c, k))
}

/** Guess first: the answer and two near misses, shuffled by a seed so it's the same each time. */
export function optionsFor(answer: number, seed: number): number[] {
  const near = [...new Set([answer + 1, answer - 1, answer + 2, answer - 2, answer * 2, answer + 10])].filter((x) => x >= 1 && x !== answer)
  const k = Math.abs(seed) % 3
  const out = [answer, near[k % near.length], near[(k + 1) % near.length]]
  let x = Math.abs(seed) * 9301 + 49297
  for (let i = out.length - 1; i > 0; i--) {
    x = (x * 9301 + 49297) % 233280
    const j = Math.floor((x / 233280) * (i + 1))
    ;[out[i], out[j]] = [out[j], out[i]]
  }
  return out
}

/** What is on the stage, as one sentence: 25 = 9 + 7 + 5 + 3 + 1, or 16 = 8 × 2 when there are many alike. Null for one piece. */
export function sumOf(values: number[]): Says | null {
  if (values.length < 2) return null
  const ns = [...values].sort((a, b) => b - a)
  const total = tidy(ns.reduce((a, b) => a + b, 0))
  if (ns.length > 3 && ns.every((x) => x === ns[0])) return [total, '=', ns.length, '×', ns[0]]
  if (ns.length > 8) return null
  return [total, '=', ...ns.flatMap((x, i) => (i ? ['+', x] : [x]))]
}

/** A piece on a dividing chain, as what it has been divided by on the way: 60 = 2 × 2 × 15. Null before the first sneeze. */
export function trailOf(path: number[], n: number): Says | null {
  if (!path.length) return null
  const whole = tidy(path.reduce((a, b) => a * b, n))
  // Down at one, the ones it was divided by are all of it: 32 = 2 × 2 × 2 × 2 × 2.
  return n === 1 ? [whole, '=', ...path.flatMap((f, i) => (i ? ['×', f] : [f]))] : [whole, '=', ...path.flatMap((f) => [f, '×']), n]
}

export const written = (s: Says) => s.map((t) => (typeof t === 'number' ? fmt(t) : t)).join(' ')

/**
 * Stars: a chain's star is earned by guessing right first time, on more than
 * one day (as the Progress tile counts a fact secure). `days` are the days
 * (YYYY-MM-DD) of each right-first-time guess.
 */
export const STAR_RIGHT = 3
export const hasStar = (days: string[]) => days.length >= STAR_RIGHT && new Set(days).size >= 2

/** An answer quicker than this (ms) is a mash, not a guess: it counts for nothing, either way (Render is two and a half). */
export const MASH_MS = 600
