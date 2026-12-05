import { describe, expect, it } from 'vitest'
import { allGaps, boxAt, boxClips, boxWidth, charClips, clearBox, cueAt, customPage, dateItems, filled, isFull, itemClips, layoutOf, lineAt, lineClips, nextEmpty, pathOf, piecesOf, plainOf, PROMPT, promptAt, rub, RUBBER, savedPage, showsExample, spokenOf, undo, type PageDef, type Stroke } from './model'
import { pathTiles, problemAt, tileFromOld } from './tiles'

const at = (box: number): Stroke => ({ box, pts: [0, 0, 1, 1] })
const tiles = pathTiles(new Date(2026, 10, 13))
const every: PageDef[] = tiles.flatMap((t) => t.problems)
const gaps = tiles.filter((t) => t.id.startsWith('gap-') || t.stage === 'Powers')
const plain = tiles.filter((t) => !gaps.includes(t))
const tileOf = (id: string) => tiles.find((t) => t.id === id)!
const rowsOf = (items: string[], perRow: number) => {
  const ys = layoutOf(items, perRow).boxes.map((b) => b.y)
  return [...new Set(ys)].map((y) => ys.filter((v) => v === y).length)
}
const words = (n: number) => [String(n)]

describe('the page', () => {
  it('each example sits directly above its own box: same left and right edges, just above it', () => {
    for (const p of every) {
      const lay = layoutOf(p.items, p.perRow, p.cue)
      for (const [i, b] of lay.boxes.entries()) {
        expect(promptAt(lay, b.x + b.w / 2, b.y - PROMPT / 2)).toBe(i)
        expect(promptAt(lay, b.x + b.w / 2, b.y + 0.5)).toBe(-1)
        expect(b.y - PROMPT).toBeGreaterThanOrEqual(0)
      }
    }
  })

  it('boxes do not overlap, examples do not run into the row above, and all sit inside the page', () => {
    for (const p of every) {
      const lay = layoutOf(p.items, p.perRow, p.cue)
      for (const [i, a] of lay.boxes.entries()) {
        expect(a.x).toBeGreaterThanOrEqual(0)
        expect(a.x + a.w).toBeLessThanOrEqual(lay.w + 1e-9)
        expect(a.y + 1).toBeLessThanOrEqual(lay.h + 1e-9)
        for (const b of lay.boxes.slice(i + 1)) expect(b.x >= a.x + a.w || a.x >= b.x + b.w || Math.abs(a.y - b.y) >= 1 + PROMPT).toBe(true)
      }
    }
  })

  it('a box holds a whole string: 10, cat, 1000 and a sum are one box each, wider as they are longer', () => {
    for (const items of [['10'], ['cat'], ['1000'], ['12÷4=3'], ['run', 'hop', 'jump']]) {
      const lay = layoutOf(items, 8)
      expect(lay.boxes.map((b) => b.ch)).toEqual(items)
    }
    expect(boxWidth('7')).toBe(1)
    expect(boxWidth('cat')).toBeGreaterThan(boxWidth('10'))
    expect(boxWidth('1,000,000')).toBeGreaterThan(boxWidth('cat'))
    for (const p of every) expect(layoutOf(p.items, p.perRow, p.cue).boxes.length).toBe(p.items.reduce((n, it) => n + (piecesOf(it)?.filter((q) => q.box).length ?? 1), 0))
  })

  it('a stroke belongs to the box it starts in, a little outside the edge included', () => {
    const lay = layoutOf(['1', 'cat', '3'], 5)
    const b = lay.boxes[1]
    expect(boxAt(lay, b.x + b.w - 0.1, b.y + 0.5)).toBe(1)
    expect(boxAt(lay, b.x - 0.05, b.y + 0.5)).toBe(1)
    expect(boxAt(lay, b.x + 0.5, b.y - PROMPT / 2)).toBe(-1)
  })
})

describe('whose turn it is', () => {
  it('a box is filled once he has written in it, whatever he wrote', () => {
    expect(filled([at(1)], 3)).toEqual([false, true, false])
    expect(isFull([at(0), at(1), at(2)], 3)).toBe(true)
    expect(isFull([at(0), at(0)], 2)).toBe(false)
    expect(isFull([], 0)).toBe(false)
  })

  it('the turn passes to the next empty box, going round, and stops when all are filled', () => {
    expect(nextEmpty([at(0)], 3, 0)).toBe(1)
    expect(nextEmpty([at(2), at(1)], 3, 2)).toBe(0)
    expect(nextEmpty([at(0), at(1), at(2)], 3, 2)).toBe(-1)
  })

  it('the eraser takes off the chalk under it: a stroke rubbed in the middle is left as its two ends', () => {
    const line: Stroke = { box: 0, pts: Array.from({ length: 21 }, (_, i) => [i * 0.05, 0.5]).flat() }
    const other: Stroke = { box: 1, pts: [2, 2, 2.1, 2.1] }
    const ink = [line, other]
    expect(rub(ink, 0.5, 2)).toBe(ink)
    const cut = rub(ink, 0.5, 0.5)
    expect(cut).toHaveLength(3)
    expect(cut.filter((k) => k.box === 0)).toHaveLength(2)
    for (const k of cut.filter((k) => k.box === 0)) for (let i = 0; i < k.pts.length; i += 2) expect(Math.abs(k.pts[i] - 0.5)).toBeGreaterThan(RUBBER)
    expect(cut[2]).toBe(other)
    // Rubbed along its whole length, it is gone, and its box is empty again.
    let all = ink
    for (let x = 0; x <= 1; x += 0.05) all = rub(all, x, 0.5)
    expect(all).toEqual([other])
    expect(filled(all, 2)).toEqual([false, true])
    // A long straight stroke of two points is cut where the eraser crosses it, though neither point is under it.
    expect(rub([{ box: 0, pts: [0, 0, 1, 0, 2, 0] }], 0.5, 0.05)).toEqual([{ box: 0, pts: [1, 0, 2, 0] }])
  })

  it('undo takes off his last stroke and clear empties one box', () => {
    expect(undo([at(0), at(1)])).toEqual([at(0)])
    expect(clearBox([at(0), at(1), at(0)], 0)).toEqual([at(1)])
  })
})

describe('what is said and drawn', () => {
  it('each box says its digit, letter or sign', () => {
    expect(charClips('7')).toEqual([{ kind: 'number', name: 'seven' }])
    expect(charClips('b')).toEqual([{ kind: 'letter', letter: 'B' }])
    expect(charClips('÷')).toEqual([{ kind: 'number', name: 'dividedBy' }])
    expect(charClips(':')).toEqual([])
    expect(charClips('10', (n) => [String(n)])).toEqual([{ kind: 'number', name: '10' }])
  })

  it('a box is said whole: the number, the word, the sum; else character by character', () => {
    const names = (s: string) => boxClips(s, words).map((c) => (c.kind === 'number' ? c.name : c.kind === 'letter' ? c.letter : c.word))
    expect(names('7')).toEqual(['seven'])
    expect(names('10')).toEqual(['10'])
    expect(names('1,000,000')).toEqual(['1000000'])
    expect(names('cat')).toEqual(['cat'])
    expect(names('A')).toEqual(['A'])
    expect(names('12÷4=3')).toEqual(['12', 'dividedBy', '4', 'equals', '3'])
    expect(names('7:30')).toEqual(['7', '30'])
    expect(names('3:00')).toEqual(['3'])
    expect(names('7;3')).toEqual(['seven', 'three'])
    expect(itemClips('7', words)).toBeNull()
  })

  it('a stroke of one point is a dot, and a longer one a path through all of it', () => {
    expect(pathOf([1, 2])).toContain('M1.000 2.000')
    expect(pathOf([0, 0, 1, 0, 1, 1, 2, 1]).match(/Q/g)!.length).toBe(2)
  })

  it('reads pages saved when every character had its own box', () => {
    expect(savedPage({ id: '1', at: 0, ink: [], perRow: 5, tokens: ['1', '2', ''] } as never).items).toEqual(['1', '2', ' '])
    expect(savedPage({ id: '1', at: 0, ink: [], perRow: 8, items: ['cat', 'dog'] }).items).toEqual(['c', 'a', 't', 'd', 'o', 'g'])
    expect(savedPage({ id: '1', at: 0, ink: [], perRow: 5, items: ['9', '10'], whole: true } as never).items).toEqual(['9', '10'])
    expect(savedPage({ id: '1', at: 0, ink: [], perRow: 8, items: ['cat'], v: 2 }).items).toEqual(['cat'])
  })
})


describe('the tiles (Lan, Dec 4: each window a series of problems of one kind, fifteen to twenty or more)', () => {
  it('every tile has a series of at least fifteen problems, and no problem twice', () => {
    for (const t of tiles) {
      expect(t.problems.length, t.id).toBeGreaterThanOrEqual(15)
      const keys = t.problems.map((p) => `${p.cue?.heading ?? p.cue?.say ?? ''}|${p.items.join(' ')}`)
      expect(new Set(keys).size, t.id).toBe(keys.length)
    }
    expect(new Set(tiles.map((t) => t.id)).size).toBe(tiles.length)
  })

  it('the stretches come in order, the gaps first', () => {
    expect([...new Set(tiles.map((t) => t.stage))]).toEqual(['Missing letters', 'Missing numbers', 'Missing words', 'Powers', 'Numbers', 'Letters', 'Small letters', 'Bigger numbers', 'Words', 'Sums', 'Other things'])
    expect(tiles[0].problems[0]).toMatchObject({ items: ['c[a]t'], cue: { picture: '🐱', say: 'cat' } })
  })

  it('a gap tile\'s problems are one line each, all of one shape', () => {
    for (const t of gaps) {
      for (const p of t.problems) expect(p.items, t.id).toHaveLength(1)
      const shapes = new Set(t.problems.map((p) => plainOf(p.items[0]).replace(/[\d,]+/g, 'n').replace(/[a-z]/gi, 'x').replace(/x+/g, 'x')))
      // (Counting on moves its gap along the row, and a number inside a sum is first or second; signs differ in the mixed tiles.)
      if (!['gap-count', 'gap-inside', 'gap-all'].includes(t.id)) expect(shapes.size, `${t.id}: ${[...shapes].join(' | ')}`).toBe(1)
    }
  })

  it('the three letter tiles take the same words, the chalkboard\'s cat, hat and car first', () => {
    expect(tileOf('gap-middle').problems.slice(0, 3).map((p) => p.items[0])).toEqual(['c[a]t', 'h[a]t', 'c[a]r'])
    expect(tileOf('gap-first').problems.slice(0, 3).map((p) => p.items[0])).toEqual(['[c]at', '[h]at', '[c]ar'])
    expect(tileOf('gap-last').problems.slice(0, 3).map((p) => p.items[0])).toEqual(['ca[t]', 'ha[t]', 'ca[r]'])
    for (const id of ['gap-middle', 'gap-first', 'gap-last', 'gap-word']) for (const p of tileOf(id).problems) expect(p.items[0].replace(/[[\]]/g, '')).toContain(p.cue!.say)
  })

  it('every sum is right, and the answers are whole numbers', () => {
    for (const p of every) {
      for (const it of p.items) {
        const m = /^(\d+)([+−×÷])(\d+)(?:[+−×÷](\d+))?=([\d,]+)$/.exec(it.replace(/[[\]]/g, ''))
        if (!m) continue
        const [a, b, c] = [Number(m[1]), Number(m[3]), Number(m[5].replace(/,/g, ''))]
        if (m[4]) expect(a * b * Number(m[4]), it).toBe(c)
        else expect(m[2] === '+' ? a + b : m[2] === '−' ? a - b : m[2] === '×' ? a * b : a / b, it).toBe(c)
      }
    }
  })

  it('squares and cubes work up to 40, one power to a page under its own heading', () => {
    for (const id of ['squares', 'squares-all', 'cubes', 'cubes-all']) {
      const t = tileOf(id)
      const bases = t.problems.map((p) => parseInt(p.cue!.heading!))
      expect(bases[0]).toBe(1)
      expect(bases[bases.length - 1]).toBe(40)
      expect([...bases].sort((a, b) => a - b)).toEqual(bases)
      for (const p of t.problems) expect(p.cue!.reads!.split('×').every((b) => b === String(parseInt(p.cue!.heading!)))).toBe(true)
    }
    expect(tileOf('cubes-all').problems.at(-1)).toMatchObject({ items: ['[40]×[40]×[40]=[64,000]'], cue: { heading: '40³', reads: '40×40×40' } })
    expect(tileOf('squares').problems[3]).toMatchObject({ items: ['4×4=[16]'], cue: { heading: '4²' } })
  })

  it('the third board\'s sum is there, every number a box, and is dictated', () => {
    const p = tileOf('gap-all').problems.find((p) => p.items[0] === '[3]+[8]=[11]')!
    expect(layoutOf(p.items, p.perRow).boxes.map((b) => b.ch)).toEqual(['3', '8', '11'])
    expect(layoutOf(p.items, p.perRow).texts.map((t) => t.s)).toEqual(['+', '='])
    const names = (s: string) => lineClips(spokenOf(s), words).map((c) => (c.kind === 'number' ? c.name : c.kind === 'letter' ? c.letter : c.word))
    expect(names('[3]+[8]=[11]')).toEqual(['3', 'plus', '8', 'equals', 'what'])
    expect(names('[40]×[40]×[40]=[64,000]')).toEqual(['40', 'times', '40', 'times', '40', 'equals', 'what'])
    expect(names('2+[2]=4')).toEqual(['2', 'plus', 'what', 'equals', '4'])
    expect(allGaps('20×20×20=[8,000]')).toBe(false)
  })

  it('the chalkboard\'s own pages are still there: 1–10 in two rows of five, A–H in two rows of four, the date', () => {
    const ten = tileOf('number-rows').problems.find((p) => p.items.join('') === '12345678910')!
    expect(rowsOf(ten.items, ten.perRow)).toEqual([5, 5])
    const ah = tileOf('letter-rows').problems.find((p) => p.items.join('') === 'ABCDEFGH')!
    expect(rowsOf(ah.items, ah.perRow)).toEqual([4, 4])
    expect(dateItems(new Date(2026, 10, 13))).toEqual(['Fri', '13', 'Nov', '2026'])
    expect(tileOf('date').problems[0].items).toEqual(['Fri', '13', 'Nov', '2026'])
    for (const t of plain) for (const p of t.problems) expect(p.items.some((it) => piecesOf(it))).toBe(false)
  })

  it('where he is in a tile is kept within its series', () => {
    const t = tileOf('gap-add')
    expect(problemAt(t, {})).toBe(0)
    expect(problemAt(t, { 'gap-add': 4 })).toBe(4)
    expect(problemAt(t, { 'gap-add': 999 })).toBe(t.problems.length - 1)
    expect(problemAt(t, { 'gap-add': -2 })).toBe(0)
  })

  it('a place kept as a page number on an older path opens the first tile of its stretch', () => {
    expect(tileFromOld(1, 0, tiles)).toBe('number')
    expect(tileFromOld(1, 9, tiles)).toBe('letter')
    expect(tileFromOld(1, 48, tiles)).toBe('date')
    expect(tileFromOld(1, 999, tiles)).toBe('date')
    expect(tileFromOld(2, 0, tiles)).toBe('gap-middle')
    expect(tileFromOld(2, 10, tiles)).toBe('gap-count')
    expect(tileFromOld(2, 23, tiles)).toBe('number')
    expect(tileFromOld(3, 20, tiles)).toBe('gap-word')
    expect(tileFromOld(3, 25, tiles)).toBe('squares')
    expect(tileFromOld(3, 37, tiles)).toBe('number')
  })

  it('a gap\'s box has nothing above it unless the answers are shown, and the written parts keep clear of the boxes', () => {
    for (const p of gaps.flatMap((t) => t.problems)) {
      const lay = layoutOf(p.items, p.perRow, p.cue)
      for (const b of lay.boxes) expect(showsExample(b, false)).toBe(false)
      const parts = [...lay.boxes.map((b) => ({ from: b.x, to: b.x + b.w })), ...lay.texts.map((t) => ({ from: t.x - t.w / 2, to: t.x + t.w / 2 }))].sort((a, b) => a.from - b.from)
      for (let i = 1; i < parts.length; i++) expect(parts[i].from, p.items[0]).toBeGreaterThanOrEqual(parts[i - 1].to - 1e-9)
      expect(parts[0].from).toBeGreaterThanOrEqual(0)
      expect(parts[parts.length - 1].to).toBeLessThanOrEqual(lay.w + 1e-9)
      if (lay.cue) for (const b of lay.boxes) expect(b.y - PROMPT).toBeGreaterThan(lay.cue.y)
    }
  })

  it('a line is written-in parts and boxes; taps find the line and the picture', () => {
    expect(piecesOf('c[a]t')).toEqual([{ text: 'c', box: false }, { text: 'a', box: true }, { text: 't', box: false }])
    expect(piecesOf('cat')).toBeNull()
    expect(plainOf('I see a [cat]')).toBe('I see a □')
    const lay = layoutOf(['c[a]t'], 8, { picture: '🐱', say: 'cat' })
    expect(lineAt(lay, lay.texts[0].x, lay.texts[0].y)).toBe(0)
    expect(cueAt(lay, lay.cue!.x, lay.cue!.y)).toBe(true)
    expect(showsExample(lay.boxes[0], true)).toBe(true)
    expect(lineClips('I see a [cat]', words).map((c) => (c.kind === 'word' ? c.word : ''))).toEqual(['I', 'see', 'a', 'cat'])
    expect(customPage('c[a]t 3+[4]=7').items).toEqual(['c[a]t', '3+[4]=7'])
  })
})
