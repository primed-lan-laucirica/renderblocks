/**
 * Scribble (Lan, Nov 13 2026; "Scribble MVP spec" in Drive RenderBlocks/Scribble/):
 * the chalkboard on a screen. Empty boxes, one character to write in each;
 * the example of what goes in a box is written directly above that box,
 * never in it (Lan, Nov 13: "the key here is that the example character
 * should be directly above the box"); he writes freehand. No tracing, no
 * guides, no recognition, nothing marked wrong: a box is filled when he has
 * written in it. A full page earns a star and is kept in the gallery.
 *
 * The pages go along a path (Lan, Nov 13): one box first, then more and
 * more, then bigger numbers, words, sums and other things. A box holds a
 * string (Lan, Nov 13): 10, cat, 1000 and 2+3=5 are each one box.
 *
 * The path begins with gaps (Lan, Dec 4, from two chalkboards: c [a] t /
 * [c] a t / c a [t] under drawings of a cat, a hat and a car; and 40³ over
 * [20] × [20] × [20] = [8,000] …): a word or a sum written out with a box
 * where a letter, a number or a word is missing. Nothing is written above
 * those boxes (he works it out from the picture, the voice or the sum);
 * a grown-up can have the answers shown above them instead. In an item,
 * [a] is a box for a: c[a]t, 3+[4]=7, I see a [cat].
 *
 * Pure rules: the path, where the boxes sit, whose turn it is.
 */

export type PromptMode = 'shown' | 'spoken' | 'both'
/** How the turn passes to the next box: by itself a moment after he stops writing, or with the Next button. */
export type Advance = 'pause' | 'button'
export type Mode = 'path' | 'custom'

export interface Settings {
  /** Along the path, or what a grown-up typed. */
  mode: Mode
  /** Where he is on the path. */
  level: number
  /** What a grown-up typed (a date, a word, a sum): words apart, one character a box. */
  custom: string
  prompt: PromptMode
  advance: Advance
  /** The answer written above a gap's box too (off: he works it out). */
  answers: boolean
  /** Which path `level` counts along (2: with the gap pages at the start, v1.116.0; 3: one sum to a page, v1.117.0 on). */
  pathV: number
}
export const PATH_V = 3
export const DEFAULT_SETTINGS: Settings = { mode: 'path', level: 0, custom: '', prompt: 'both', advance: 'pause', answers: false, pathV: PATH_V }

/** What tells him what a page is about: a picture (and the word it says when tapped), or a heading such as 40³. */
export interface Cue {
  picture?: string
  say?: string
  heading?: string
  /** What a heading means, to be said: 20×20×20 for 20³. */
  reads?: string
}

/** One page: what to write, as items (a number, a word, a sum, or a line with gaps), at most how many boxes to a row, and its cue. */
export interface PageDef {
  stage: string
  items: string[]
  perRow: number
  cue?: Cue
}

const upTo = (n: number, f: (i: number) => string) => Array.from({ length: n }, (_, i) => f(i))
const ABC = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'
const page = (stage: string, items: string[], perRow = 8, cue?: Cue): PageDef => (cue ? { stage, items, perRow, cue } : { stage, items, perRow })
const pic = (picture: string, say: string): Cue => ({ picture, say })
/** A power as a heading (20³), read as what it means (20×20×20). */
const SUP = ['', '', '²', '³']
const power = (base: number, n: 2 | 3): Cue => ({ heading: `${base}${SUP[n]}`, reads: Array(n).fill(base).join('×') })

/**
 * The gaps, at the start of the path (Lan, Dec 4: "introductory levels to
 * incentivize single character/entry"): one missing letter in a word he can
 * see and hear, then one missing number, one missing word, and last the
 * powers of the 40³ chalkboard. Each power is its own page (Lan, Dec 4: the
 * board had three examples, one after another, 40³ only the last): the power
 * as the heading and its one sum below, first with only the answer a box,
 * then every number. A sum with every number a box (Lan, Dec 4, a third
 * board: [3] + [8] = [11]) is dictated: three plus eight equals what. Every
 * word has a voice clip (the Words tile's), "what" included.
 */
export function gapPages(): PageDef[] {
  return [
    page('Missing letters', ['c[a]t'], 8, pic('🐱', 'cat')),
    page('Missing letters', ['[c]at'], 8, pic('🐱', 'cat')),
    page('Missing letters', ['ca[t]'], 8, pic('🐱', 'cat')),
    page('Missing letters', ['[h]at'], 8, pic('🎩', 'hat')),
    page('Missing letters', ['ca[r]'], 8, pic('🚗', 'car')),
    page('Missing letters', ['[d]og'], 8, pic('🐶', 'dog')),
    page('Missing letters', ['p[i]g'], 8, pic('🐷', 'pig')),
    page('Missing letters', ['s[u]n'], 8, pic('☀️', 'sun')),
    page('Missing numbers', ['1 2 [3] 4 5']),
    page('Missing numbers', ['1+1=[2]']),
    page('Missing numbers', ['2+[2]=4']),
    page('Missing numbers', ['[3]+4=7']),
    page('Missing numbers', ['10−3=[7]']),
    page('Missing numbers', ['2×[3]=6']),
    page('Missing numbers', ['10 20 [30] 40 50']),
    page('Missing numbers', ['[8]÷2=4']),
    page('Missing numbers', ['[1]+[1]=[2]']),
    page('Missing numbers', ['[2]+[3]=[5]']),
    page('Missing numbers', ['[3]+[8]=[11]']),
    page('Missing words', ['I see a [cat]'], 8, pic('🐱', 'cat')),
    page('Missing words', ['I see a [dog]'], 8, pic('🐶', 'dog')),
    page('Missing words', ['a big [pig]'], 8, pic('🐷', 'pig')),
    page('Powers', ['2×2=[4]'], 8, power(2, 2)),
    page('Powers', ['3×3=[9]'], 8, power(3, 2)),
    page('Powers', ['[4]×[4]=[16]'], 8, power(4, 2)),
    page('Powers', ['2×2×2=[8]'], 8, power(2, 3)),
    page('Powers', ['20×20×20=[8,000]'], 8, power(20, 3)),
    page('Powers', ['[20]×[20]×[20]=[8,000]'], 8, power(20, 3)),
    page('Powers', ['[30]×[30]×[30]=[27,000]'], 8, power(30, 3)),
    page('Powers', ['[40]×[40]×[40]=[64,000]'], 8, power(40, 3)),
  ]
}
/** How many pages the gaps put before the rest of the path. */
export const GAP_PAGES = gapPages().length

/**
 * A page of v1.116.0's path on this one (it had 23 gap pages: a page of three
 * cat lines, and three "ladder" pages of three sums each, all gone); null: gone.
 */
const firstOf = (stage: string) => gapPages().findIndex((p) => p.stage === stage)
export const fromV2 = (i: number): number | null => (i >= 23 ? i + GAP_PAGES - 23 : i >= 20 ? null : i >= 17 ? i - 17 + firstOf('Missing words') : i >= 9 ? i - 1 : i === 8 ? null : i)
/** Where he is, from v1.116.0: his page, or the nearest that is left. */
export const levelFromV2 = (i: number) => fromV2(i) ?? (i >= 20 ? firstOf('Powers') : 7)
export const doneFromV2 = (done: Record<number, number>) => Object.fromEntries(Object.entries(done).flatMap(([k, v]) => (fromV2(Number(k)) === null ? [] : [[fromV2(Number(k))!, v]]))) as Record<number, number>

/** Stars kept by page number from before the gap pages: each moves on by as many pages as came in front of it. */
export const shiftDone = (done: Record<number, number>, by: number) => Object.fromEntries(Object.entries(done).map(([k, v]) => [Number(k) + by, v]))
/** The date, as written at the top of the chalkboard: Fri 13 Nov 2026. */
export const dateItems = (d: Date) => [d.toLocaleDateString('en-GB', { weekday: 'short' }).slice(0, 3), String(d.getDate()), d.toLocaleDateString('en-GB', { month: 'short' }).slice(0, 3), String(d.getFullYear())]

/**
 * The path. The gaps first (gapPages); then one box, two, three … ten (two
 * rows of five, as on the chalkboard); letters the same way to A–H (two rows
 * of four); then numbers of more than one digit, words, sums, and other
 * things. Every word here has a voice clip (the Words tile's).
 */
export function pathPages(now = new Date()): PageDef[] {
  return [
    ...gapPages(),
    ...[1, 2, 3, 4, 5, 6, 8, 10].map((n) => page('Numbers', upTo(n, (i) => String(i + 1)), 5)),
    ...[1, 2, 3, 4, 6, 8].map((n) => page('Letters', upTo(n, (i) => ABC[i]), 4)),
    ...[4, 8].map((n) => page('Small letters', upTo(n, (i) => ABC[i].toLowerCase()), 4)),
    page('Bigger numbers', ['10']),
    page('Bigger numbers', ['11', '12']),
    page('Bigger numbers', ['13', '14', '15']),
    page('Bigger numbers', ['20', '30', '40', '50']),
    page('Bigger numbers', ['100']),
    page('Bigger numbers', ['100', '200', '300']),
    page('Bigger numbers', ['1000']),
    page('Words', ['go']),
    page('Words', ['up']),
    page('Words', ['cat']),
    page('Words', ['dog']),
    page('Words', ['cat', 'dog']),
    page('Words', ['red', 'hat']),
    page('Words', ['big', 'pig']),
    page('Words', ['fish']),
    page('Words', ['frog', 'duck']),
    page('Words', ['run', 'hop', 'jump']),
    page('Sums', ['1+1=2']),
    page('Sums', ['2+2=4']),
    page('Sums', ['3+4=7']),
    page('Sums', ['1+2=3', '2+1=3']),
    page('Sums', ['5−2=3']),
    page('Sums', ['10−3=7']),
    page('Sums', ['5+5=10']),
    page('Sums', ['2×3=6']),
    page('Sums', ['3×3=9']),
    page('Sums', ['8÷2=4']),
    page('Sums', ['12÷4=3']),
    page('Other things', dateItems(now)),
    page('Other things', ['I', 'can', 'run']),
    page('Other things', ['I', 'see', 'a', 'cat']),
    page('Other things', ['7:30']),
    page('Other things', ['1,000,000']),
  ]
}
export const PATH_LENGTH = pathPages().length

/** How long after his last stroke a box counts as done (ms), when the turn passes by itself. */
export const DONE_PAUSE_MS = 1600

/** A grown-up's own: each word (or number, or sum) its own box; single characters in rows of five, anything longer in rows of eight. */
export const MOST_CUSTOM = 12
export const LONGEST = 12
export function customPage(text: string): PageDef {
  const items = text
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, MOST_CUSTOM)
    .map((w) => (piecesOf(w) ? w.slice(0, 2 * LONGEST) : [...w].slice(0, LONGEST).join('')))
  return page('My own', items, items.every((w) => [...w].length === 1) ? 5 : 8)
}

/** The page for these settings (the path's last page goes on being the last). */
export function pageOf(s: Settings, now = new Date()): PageDef {
  if (s.mode === 'custom') return customPage(s.custom)
  const all = pathPages(now)
  return all[Math.max(0, Math.min(all.length - 1, s.level))]
}

/** Layout, in units of one box's height. */
export const GAP = 0.18
/** The band above each box where its example is written. */
export const PROMPT = 0.62
const ROW_GAP = 0.2
/** The band at the top for a picture or a heading. */
export const CUE = 1.2
/** How big the written-in parts of a line are (c and t of c [ ] t, the + and = of a sum). */
export const TEXT = 0.72
/** Room between the parts of a line. */
const PIECE_GAP = 0.12

/** One part of a line: written in, or a box (for what is in brackets). */
export interface Piece {
  text: string
  box: boolean
}
/** The parts of a line with gaps (c[a]t: c, a box for a, t); null for an item with no gap, which is one box. */
export function piecesOf(item: string): Piece[] | null {
  if (!/\[[^[\]]+\]/.test(item)) return null
  return item
    .split(/(\[[^[\]]+\])/)
    .filter(Boolean)
    .map((part) => {
      const m = /^\[([^[\]]+)\]$/.exec(part)
      return m ? { text: m[1], box: true } : { text: part, box: false }
    })
}
/** An item as a grown-up reads it, each gap a □. */
export const plainOf = (item: string) => item.replace(/\[[^[\]]+\]/g, '□')

/** How wide written text is, in ems of Nunito ExtraBold (measured: digits and signs are all 0.6). */
const charW = (c: string) => (/[\d+−×÷=-]/.test(c) ? 0.6 : c === ' ' ? 0.28 : /[,.:;]/.test(c) ? 0.27 : /[ij]/.test(c) ? 0.27 : /[I|]/.test(c) ? 0.3 : c === 'l' ? 0.33 : /[ftr]/.test(c) ? 0.41 : /[mw]/.test(c) ? 0.88 : /[csz]/.test(c) ? 0.49 : /[A-Z]/.test(c) ? 0.72 : 0.58)
export const textWidth = (s: string, size = TEXT) => [...s].reduce((w, c) => w + charW(c) * size, 0)

/**
 * How wide a box is for a string (Lan, Nov 13: "think of the box as
 * representing a string"): one character, a square; 10 a little wider;
 * cat, 1000 or 2+3=5 wider still, so the whole of it fits.
 */
export const boxWidth = (s: string) => {
  const n = [...s].length
  return n <= 1 ? 1 : 0.25 + 0.55 * n
}

/** A box: its string, which item it is, its top-left corner and its width (its height is 1); `gap`: a box in a line, with nothing above it unless the answers are shown. */
export interface Cell {
  ch: string
  item: number
  x: number
  y: number
  w: number
  gap?: boolean
}
/** Written-in text of a line: centred on x, y; w wide. */
export interface Written {
  s: string
  item: number
  x: number
  y: number
  w: number
}
export interface Layout {
  items: string[]
  boxes: Cell[]
  texts: Written[]
  cue?: Cue & { x: number; y: number }
  w: number
  h: number
}

/** Whether a box has its example written above it: always, but for a gap only when the answers are shown. */
export const showsExample = (b: Cell, answers: boolean) => !!b.ch.trim() && (!b.gap || answers)

/**
 * Where the boxes go: one box per item, in rows at most about `perRow`
 * squares wide (1–10 in two rows of five, A–H in two rows of four), each row
 * centred, each box with the band for its example just above it.
 */
export function layoutOf(items: string[], perRow: number, cue?: Cue): Layout {
  const top = GAP + (cue ? CUE : 0)
  const cueW = cue ? (cue.heading ? textWidth(cue.heading, 0.9) : 1.2) : 0
  if (items.some((it) => piecesOf(it))) return linesOf(items, top, cue, cueW)
  const rows: number[][] = []
  let used = 0
  items.forEach((it, i) => {
    const w = boxWidth(it)
    if (!rows.length || (used > 0 && used + w > perRow + 0.5)) {
      rows.push([])
      used = 0
    }
    rows[rows.length - 1].push(i)
    used += w
  })
  const widthOf = (row: number[]) => row.reduce((w, i) => w + boxWidth(items[i]), 0) + (row.length - 1) * GAP
  const wide = Math.max(1, cueW, ...rows.map(widthOf))
  const boxes: Cell[] = []
  rows.forEach((row, r) => {
    let x = GAP + (wide - widthOf(row)) / 2
    const y = top + PROMPT + r * (PROMPT + 1 + ROW_GAP)
    for (const i of row) {
      const w = boxWidth(items[i])
      boxes.push({ ch: items[i], item: i, x, y, w })
      x += w + GAP
    }
  })
  return { items, boxes, texts: [], cue: cue && { ...cue, x: GAP + wide / 2, y: GAP + CUE / 2 }, w: wide + 2 * GAP, h: top + rows.length * (PROMPT + 1) + (rows.length - 1) * ROW_GAP + GAP }
}

/**
 * A page of lines with gaps, one line to a row, each centred: the written
 * parts in chalk, each gap a box as wide as what goes in it, and the band
 * above each row kept for the answers when a grown-up has them shown.
 */
function linesOf(items: string[], top: number, cue: Cue | undefined, cueW: number): Layout {
  const rows = items.map((it) => (piecesOf(it) ?? [{ text: it, box: true }]).map((p) => ({ ...p, w: p.box ? boxWidth(p.text) : textWidth(p.text) })))
  const widthOf = (row: (Piece & { w: number })[]) => row.reduce((w, p) => w + p.w, 0) + (row.length - 1) * PIECE_GAP
  const wide = Math.max(1, cueW, ...rows.map(widthOf))
  const boxes: Cell[] = []
  const texts: Written[] = []
  rows.forEach((row, r) => {
    let x = GAP + (wide - widthOf(row)) / 2
    const y = top + PROMPT + r * (PROMPT + 1 + ROW_GAP)
    const gaps = !!piecesOf(items[r])
    for (const p of row) {
      if (p.box) boxes.push({ ch: p.text, item: r, x, y, w: p.w, ...(gaps ? { gap: true } : {}) })
      else {
        // Spaces at either end make room but are not drawn: the text is centred on what is.
        const lead = textWidth(p.text.match(/^ */)![0])
        const core = p.text.trim()
        if (core) texts.push({ s: core, item: r, x: x + lead + textWidth(core) / 2, y: y + 0.5, w: textWidth(core) })
      }
      x += p.w + PIECE_GAP
    }
  })
  return { items, boxes, texts, cue: cue && { ...cue, x: GAP + wide / 2, y: GAP + CUE / 2 }, w: wide + 2 * GAP, h: top + rows.length * (PROMPT + 1) + (rows.length - 1) * ROW_GAP + GAP }
}

/** The box a stroke that starts at x, y is written in (a little outside its edge still counts), or -1. */
export function boxAt(lay: Layout, x: number, y: number): number {
  const m = GAP / 2
  return lay.boxes.findIndex((b) => x >= b.x - m && x <= b.x + b.w + m && y >= b.y - m && y <= b.y + 1 + m)
}

/** The line whose written-in text is at x, y, or -1. */
export const lineAt = (lay: Layout, x: number, y: number) => lay.texts.find((t) => Math.abs(y - t.y) <= 0.5 && Math.abs(x - t.x) <= t.w / 2 + 0.1)?.item ?? -1
/** Whether x, y is on the picture or heading at the top. */
export const cueAt = (lay: Layout, x: number, y: number) => !!lay.cue && y < GAP + CUE && Math.abs(x - lay.cue.x) < 1.2

/** The box whose example is at x, y (the band above it), or -1. */
export const promptAt = (lay: Layout, x: number, y: number) => lay.boxes.findIndex((b) => x >= b.x && x <= b.x + b.w && y >= b.y - PROMPT && y < b.y - GAP / 2)

/** One stroke of his: the box it was begun in, and its points in page units (x, y, x, y …). */
export interface Stroke {
  box: number
  pts: number[]
}

export const filled = (ink: Stroke[], count: number) => Array.from({ length: count }, (_, i) => ink.some((k) => k.box === i))
export const isFull = (ink: Stroke[], count: number) => count > 0 && filled(ink, count).every(Boolean)

/** The next empty box after `from`, going round; -1 when every box is written in. */
export function nextEmpty(ink: Stroke[], count: number, from: number): number {
  const has = filled(ink, count)
  for (let d = 1; d <= count; d++) if (!has[(from + d) % count]) return (from + d) % count
  return -1
}

/** Undo: his last stroke comes off. */
export const undo = (ink: Stroke[]) => ink.slice(0, -1)
/** Clear: the writing in one box comes off. */
export const clearBox = (ink: Stroke[], box: number) => ink.filter((k) => k.box !== box)

/** A stroke as an SVG path: through the middles of its points, so it is round, not cornered. */
export function pathOf(pts: number[]): string {
  const n = pts.length / 2
  const f = (v: number) => v.toFixed(3)
  if (n === 1) return `M${f(pts[0])} ${f(pts[1])}l0.001 0`
  let d = `M${f(pts[0])} ${f(pts[1])}`
  for (let i = 1; i < n - 1; i++) d += `Q${f(pts[2 * i])} ${f(pts[2 * i + 1])} ${f((pts[2 * i] + pts[2 * i + 2]) / 2)} ${f((pts[2 * i + 1] + pts[2 * i + 3]) / 2)}`
  return `${d}L${f(pts[2 * n - 2])} ${f(pts[2 * n - 1])}`
}

const ONES = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine']
const SIGNS: Record<string, string> = { '+': 'plus', '−': 'minus', '-': 'minus', '×': 'times', '÷': 'dividedBy', '=': 'equals' }

/** A clip to play: a number word, a letter's name, or a whole word. */
export type Clip = { kind: 'number'; name: string } | { kind: 'letter'; letter: string } | { kind: 'word'; word: string }

/** What is said for one box: a digit (or a whole number in one box), a letter's name, a sign; nothing for anything else (: , /). */
export function charClips(ch: string, numberWords: (n: number) => string[] = (n) => [ONES[n]]): Clip[] {
  if (/^\d$/.test(ch)) return [{ kind: 'number', name: ONES[Number(ch)] }]
  if (/^\d+$/.test(ch)) return numberWords(Number(ch)).map((name) => ({ kind: 'number', name }))
  if (/^[a-z]$/i.test(ch)) return [{ kind: 'letter', letter: ch.toUpperCase() }]
  return SIGNS[ch] ? [{ kind: 'number', name: SIGNS[ch] }] : []
}

/**
 * What is said for a box of more than one character, whole: the number (one
 * thousand), the word (cat), the sum (two plus two equals four). Null: a
 * single character, or nothing that can be said whole.
 */
export function itemClips(item: string, numberWords: (n: number) => string[]): Clip[] | null {
  if ([...item].length < 2) return null
  const plain = item.replace(/,/g, '')
  if (/^\d+$/.test(plain)) return numberWords(Number(plain)).map((name) => ({ kind: 'number', name }))
  if (/^[a-z]+$/i.test(item)) return [{ kind: 'word', word: item === 'I' ? 'I' : item.toLowerCase() }]
  const parts = item.match(/\d+|[^\d]/g) ?? []
  if (!parts.every((p) => /^\d+$/.test(p) || SIGNS[p])) return null
  return parts.flatMap((p) => (SIGNS[p] ? [{ kind: 'number' as const, name: SIGNS[p] }] : numberWords(Number(p)).map((name) => ({ kind: 'number' as const, name }))))
}

/** What is said for a box: the whole of it (cat, ten, two plus two equals four), or else each character it has (seven three zero). */
export function boxClips(s: string, numberWords: (n: number) => string[]): Clip[] {
  return itemClips(s, numberWords) ?? [...s].flatMap((c) => charClips(c, numberWords))
}

/**
 * What is said for a line with gaps. Words are said whole, gap and all (he
 * hears cat and writes the missing a); in a sum or a row of numbers a gap is
 * said as "what" (three plus what equals seven).
 */
export function lineClips(item: string, numberWords: (n: number) => string[]): Clip[] {
  const pieces = piecesOf(item)
  if (!pieces) return boxClips(item, numberWords)
  const whole = pieces.map((p) => p.text).join('')
  if (/^[a-z ]+$/i.test(whole)) return whole.split(/\s+/).filter(Boolean).map((w) => ({ kind: 'word' as const, word: w === 'I' ? 'I' : w.toLowerCase() }))
  return pieces.flatMap((p): Clip[] => {
    if (p.box) return [{ kind: 'word', word: 'what' }]
    return (p.text.match(/\d[\d,]*|[^\d\s,]/g) ?? []).flatMap((t): Clip[] => {
      if (/^\d/.test(t)) return numberWords(Number(t.replace(/,/g, ''))).map((name) => ({ kind: 'number', name }))
      return SIGNS[t] ? [{ kind: 'number', name: SIGNS[t] }] : []
    })
  })
}

/** Whether a line is all gaps and signs, with nothing written in to say (□ × □ × □ = □). */
export const allGaps = (item: string) => !!piecesOf(item)?.every((p) => p.box || !/[\da-z]/i.test(p.text))
/**
 * A line as it is said. A sum that is all boxes is dictated, as a grown-up at
 * the chalkboard would: its numbers up to the equals sign are said, and only
 * the answer is "what" ([3]+[8]=[11]: three plus eight equals what).
 */
export function spokenOf(item: string): string {
  if (!allGaps(item) || !item.includes('=')) return item
  const at = item.indexOf('=')
  return item.slice(0, at).replace(/[[\]]/g, '') + item.slice(at)
}

/** A finished page in the gallery. `v` 2: a box a string (v1.106.0 on). */
export interface Saved {
  id: string
  /** When it was finished (ms). */
  at: number
  items: string[]
  perRow: number
  /** Which page of the path it was (none for a grown-up's own). */
  level?: number
  v?: 2
  /** The page's picture or heading (gap pages, v1.116.0 on). */
  cue?: Cue
  ink: Stroke[]
}
export const GALLERY_MAX = 60

/** A page saved before v1.106.0, when every character had its own box: read as one item a character, so his writing stays in its boxes. */
export function savedPage(s: Saved & { tokens?: string[]; whole?: boolean }): Saved {
  if (s.v === 2) return s
  if (!s.items) return { ...s, items: (s.tokens ?? []).map((t) => t || ' '), perRow: s.perRow ?? 5, v: 2 }
  return { ...s, items: s.whole ? s.items : s.items.flatMap((i) => [...i]), perRow: s.whole ? s.perRow : Math.max(5, s.perRow), v: 2 }
}
