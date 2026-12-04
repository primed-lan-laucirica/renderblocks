import { describe, expect, it } from 'vitest'
import { boxAt, boxClips, boxWidth, charClips, allGaps, clearBox, cueAt, customPage, dateItems, DEFAULT_SETTINGS, doneFromV2, filled, fromV2, GAP_PAGES, levelFromV2, gapPages, isFull, itemClips, layoutOf, lineAt, lineClips, spokenOf, nextEmpty, pageOf, pathOf, pathPages, PATH_LENGTH, piecesOf, plainOf, PROMPT, promptAt, savedPage, shiftDone, showsExample, undo, type Settings, type Stroke } from './model'

const at = (box: number): Stroke => ({ box, pts: [0, 0, 1, 1] })
const level = (n: number): Settings => ({ ...DEFAULT_SETTINGS, level: n })
const rowsOf = (items: string[], perRow: number) => {
  const ys = layoutOf(items, perRow).boxes.map((b) => b.y)
  return [...new Set(ys)].map((y) => ys.filter((v) => v === y).length)
}
const words = (n: number) => [String(n)]

describe('the path', () => {
  const pages = pathPages(new Date(2026, 10, 13))
  it('after the gaps, begins again with one box, and the boxes only grow while the numbers go 1 to 10', () => {
    expect(pages[GAP_PAGES].items).toEqual(['1'])
    const counts = pages.slice(GAP_PAGES, GAP_PAGES + 8).map((p) => p.items.length)
    expect(counts).toEqual([1, 2, 3, 4, 5, 6, 8, 10])
  })

  it('has the chalkboard\'s two sets: 1–10 in two rows of five, A–H in two rows of four', () => {
    const ten = pages.find((p) => p.items.join('') === '12345678910')!
    expect(rowsOf(ten.items, ten.perRow)).toEqual([5, 5])
    expect(layoutOf(ten.items, ten.perRow).boxes[9].ch).toBe('10')
    const ah = pages.find((p) => p.items.join('') === 'ABCDEFGH')!
    expect(rowsOf(ah.items, ah.perRow)).toEqual([4, 4])
  })

  it('goes on to bigger numbers, words, sums and other things, in that order', () => {
    const stages = [...new Set(pages.map((p) => p.stage))]
    expect(stages).toEqual(['Missing letters', 'Missing numbers', 'Missing words', 'Powers', 'Numbers', 'Letters', 'Small letters', 'Bigger numbers', 'Words', 'Sums', 'Other things'])
    expect(pages.some((p) => p.items.includes('cat'))).toBe(true)
    expect(pages.some((p) => p.items.includes('2×3=6'))).toBe(true)
    expect(PATH_LENGTH).toBe(pages.length)
  })

  it('has today\'s date on it, as the chalkboard does', () => {
    expect(dateItems(new Date(2026, 10, 13))).toEqual(['Fri', '13', 'Nov', '2026'])
    expect(pages.some((p) => p.items.join(' ') === 'Fri 13 Nov 2026')).toBe(true)
  })

  it('stays on the last page past the end', () => {
    expect(pageOf(level(999)).items).toEqual(pageOf(level(PATH_LENGTH - 1)).items)
    expect(pageOf(level(-3)).items).toEqual(['c[a]t'])
  })

  it('a grown-up\'s own text is split into words, each one box', () => {
    expect(customPage('Fri 13 Nov').items).toEqual(['Fri', '13', 'Nov'])
    expect(customPage('a b c').perRow).toBe(5)
    expect(customPage('cat').perRow).toBe(8)
    expect(customPage('x'.repeat(40)).items[0].length).toBe(12)
  })
})

describe('the page', () => {
  it('each example sits directly above its own box: same left and right edges, just above it', () => {
    for (const p of pathPages()) {
      const lay = layoutOf(p.items, p.perRow, p.cue)
      for (const [i, b] of lay.boxes.entries()) {
        expect(promptAt(lay, b.x + b.w / 2, b.y - PROMPT / 2)).toBe(i)
        expect(promptAt(lay, b.x + b.w / 2, b.y + 0.5)).toBe(-1)
        expect(b.y - PROMPT).toBeGreaterThanOrEqual(0)
      }
    }
  })

  it('boxes do not overlap, examples do not run into the row above, and all sit inside the page', () => {
    for (const p of pathPages()) {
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
    for (const p of pathPages()) expect(layoutOf(p.items, p.perRow, p.cue).boxes.length).toBe(p.items.reduce((n, it) => n + (piecesOf(it)?.filter((q) => q.box).length ?? 1), 0))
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
    expect(names('7:30')).toEqual(['seven', 'three', 'zero'])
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

describe('gaps (Lan, Dec 4: c [a] t, 3 + [ ] = 7, 40³ over [40] × [40] × [40] = [64,000])', () => {
  const gaps = gapPages()
  it('come first on the path, one box to a page at the start, more boxes by the end', () => {
    expect(pathPages().slice(0, GAP_PAGES).map((p) => p.items)).toEqual(gaps.map((p) => p.items))
    const counts = gaps.map((p) => layoutOf(p.items, p.perRow, p.cue).boxes.length)
    expect(counts.slice(0, 8)).toEqual([1, 1, 1, 1, 1, 1, 1, 1])
    expect(counts[counts.length - 1]).toBe(4)
    expect(gaps[0].items).toEqual(['c[a]t'])
  })

  it('every gap page is one example: one line, and a power\'s heading is that line\'s own power', () => {
    for (const p of gaps) expect(p.items).toHaveLength(1)
    const powers = gaps.filter((p) => p.stage === 'Powers')
    expect(powers.map((p) => p.cue!.heading)).toEqual(['2²', '3²', '4²', '2³', '20³', '20³', '30³', '40³'])
    for (const p of powers) {
      const nums = p.items[0].replace(/[[\],]/g, '').split(/[×=]/).map(Number)
      const answer = nums.pop()!
      expect(nums.reduce((a, b) => a * b, 1)).toBe(answer)
      expect(p.cue!.reads).toBe(nums.join('×'))
      expect(new Set(nums).size).toBe(1)
    }
    expect(gaps[gaps.length - 1]).toMatchObject({ items: ['[40]×[40]×[40]=[64,000]'], cue: { heading: '40³', reads: '40×40×40' } })
  })

  it('has the third board\'s sum, every number a box, after the one-gap sums and before the powers', () => {
    const i = gaps.findIndex((p) => p.items[0] === '[3]+[8]=[11]')
    expect(gaps[i].stage).toBe('Missing numbers')
    expect(gaps[i + 1].stage).toBe('Missing words')
    expect(layoutOf(gaps[i].items, 8).boxes.map((b) => b.ch)).toEqual(['3', '8', '11'])
    expect(layoutOf(gaps[i].items, 8).texts.map((t) => t.s)).toEqual(['+', '='])
  })

  it('a sum that is all boxes is dictated: its numbers are said, and only the answer is "what"', () => {
    const names = (s: string) => lineClips(spokenOf(s), words).map((c) => (c.kind === 'number' ? c.name : c.kind === 'letter' ? c.letter : c.word))
    expect(names('[3]+[8]=[11]')).toEqual(['3', 'plus', '8', 'equals', 'what'])
    expect(names('[40]×[40]×[40]=[64,000]')).toEqual(['40', 'times', '40', 'times', '40', 'equals', 'what'])
    expect(names('2+[2]=4')).toEqual(['2', 'plus', 'what', 'equals', '4'])
    expect(spokenOf('c[a]t')).toBe('c[a]t')
    expect(allGaps('[40]×[40]×[40]=[64,000]')).toBe(true)
    expect(allGaps('20×20×20=[8,000]')).toBe(false)
    expect(allGaps('c[a]t')).toBe(false)
    expect(allGaps('cat')).toBe(false)
  })

  it('places and stars from v1.116.0 move to the same pages here', () => {
    expect(fromV2(0)).toBe(0)
    expect(fromV2(8)).toBeNull()
    expect(fromV2(9)).toBe(8)
    expect(fromV2(21)).toBeNull()
    expect(pathPages()[fromV2(17)!].items).toEqual(['I see a [cat]'])
    expect(pathPages()[fromV2(16)!].items).toEqual(['[8]÷2=4'])
    expect(fromV2(23)).toBe(GAP_PAGES)
    expect(pathPages()[fromV2(23)!].items).toEqual(['1'])
    expect(pathPages()[fromV2(9)!].items).toEqual(['1 2 [3] 4 5'])
    expect(pathPages()[levelFromV2(22)].stage).toBe('Powers')
    expect(doneFromV2({ 0: 1, 8: 2, 21: 1, 30: 3 })).toEqual({ 0: 1, [30 + GAP_PAGES - 23]: 3 })
  })

  it('a line is written-in parts and boxes; an item with no brackets is one box', () => {
    expect(piecesOf('c[a]t')).toEqual([{ text: 'c', box: false }, { text: 'a', box: true }, { text: 't', box: false }])
    expect(piecesOf('[20]×[20]=[400]')!.filter((p) => p.box).map((p) => p.text)).toEqual(['20', '20', '400'])
    expect(piecesOf('cat')).toBeNull()
    expect(piecesOf('a[b')).toBeNull()
    expect(plainOf('I see a [cat]')).toBe('I see a □')
  })

  it('a gap\'s box is as wide as what goes in it, and nothing is written above it unless the answers are shown', () => {
    const lay = layoutOf(['I see a [cat]'], 8)
    expect(lay.boxes).toHaveLength(1)
    expect(lay.boxes[0]).toMatchObject({ ch: 'cat', gap: true, w: boxWidth('cat') })
    expect(showsExample(lay.boxes[0], false)).toBe(false)
    expect(showsExample(lay.boxes[0], true)).toBe(true)
    expect(showsExample(layoutOf(['cat'], 8).boxes[0], false)).toBe(true)
    expect(lay.texts.map((t) => t.s)).toEqual(['I see a'])
  })

  it('on every gap page the written parts and boxes keep apart, in reading order, inside the page', () => {
    for (const p of gaps) {
      const lay = layoutOf(p.items, p.perRow, p.cue)
      for (let r = 0; r < p.items.length; r++) {
        const parts = [...lay.boxes.filter((b) => b.item === r).map((b) => ({ from: b.x, to: b.x + b.w, y: b.y + 0.5 })), ...lay.texts.filter((t) => t.item === r).map((t) => ({ from: t.x - t.w / 2, to: t.x + t.w / 2, y: t.y }))].sort((a, b) => a.from - b.from)
        for (let i = 1; i < parts.length; i++) expect(parts[i].from).toBeGreaterThanOrEqual(parts[i - 1].to - 1e-9)
        for (const q of parts) {
          expect(q.from).toBeGreaterThanOrEqual(0)
          expect(q.to).toBeLessThanOrEqual(lay.w + 1e-9)
        }
        expect(new Set(parts.map((q) => q.y.toFixed(6))).size).toBe(1)
      }
      // The picture or heading is above every row.
      if (lay.cue) for (const b of lay.boxes) expect(b.y - PROMPT).toBeGreaterThan(lay.cue.y)
    }
  })

  it('a tap on a line\'s written parts finds the line, and one on the picture finds the picture', () => {
    const lay = layoutOf(['c[a]t', '[c]at'], 8, { picture: '🐱', say: 'cat' })
    const t = lay.texts.find((t) => t.item === 1)!
    expect(lineAt(lay, t.x, t.y)).toBe(1)
    expect(lineAt(lay, lay.boxes[0].x + 0.5, lay.boxes[0].y + 0.5)).toBe(-1)
    expect(cueAt(lay, lay.cue!.x, lay.cue!.y)).toBe(true)
    expect(cueAt(lay, lay.cue!.x, lay.boxes[0].y + 0.5)).toBe(false)
  })

  it('a word is said whole, gap and all; in a sum a gap is said as "what"', () => {
    const names = (s: string) => lineClips(s, words).map((c) => (c.kind === 'number' ? c.name : c.kind === 'letter' ? c.letter : c.word))
    expect(names('c[a]t')).toEqual(['cat'])
    expect(names('I see a [cat]')).toEqual(['I', 'see', 'a', 'cat'])
    expect(names('3+[4]=7')).toEqual(['3', 'plus', 'what', 'equals', '7'])
    expect(names('10−3=[7]')).toEqual(['10', 'minus', '3', 'equals', 'what'])
    expect(names('1 2 [3] 4 5')).toEqual(['1', '2', 'what', '4', '5'])
    expect(names('20×20×20=[8,000]')).toEqual(['20', 'times', '20', 'times', '20', 'equals', 'what'])
    expect(names('[20]×[20]×[20]=[8,000]')).toEqual(['what', 'times', 'what', 'times', 'what', 'equals', 'what'])
  })

  it('every picture says a word', () => {
    for (const p of gaps) if (p.cue?.picture) expect(p.cue.say).toMatch(/^[a-z]+$/)
  })

  it('a grown-up can leave gaps in their own page with brackets', () => {
    expect(customPage('c[a]t 3+[4]=7').items).toEqual(['c[a]t', '3+[4]=7'])
    expect(layoutOf(customPage('c[a]t 3+[4]=7').items, 8).boxes.map((b) => b.ch)).toEqual(['a', '4'])
  })

  it('stars kept from before the gaps move on with their pages', () => {
    expect(shiftDone({ 0: 2, 5: 1 }, GAP_PAGES)).toEqual({ [GAP_PAGES]: 2, [GAP_PAGES + 5]: 1 })
  })
})
