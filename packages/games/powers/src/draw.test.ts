import { describe, expect, it } from 'vitest'
import { colourOf } from '@renderblocks/designer/shapes'
import { chunkOf, crownIn, crownOf, facesOf, frameOf, painterOf, place, standing } from './draw'
import { start, stepOf, times, type State } from './rules'

const go = (s: State, op: '×' | '÷', k = 1): State => {
  for (let i = 0; i < k; i++) s = stepOf(s, op)!.to
  return s
}
/** Every block a painter paints, in the order they are counted. */
function colours(s: State): string[] {
  const c = chunkOf(s)
  const out: string[] = []
  for (let row = 0; row < c.rows * c.fine; row++) for (let layer = 0; layer < c.deep * c.fine; layer++) for (let col = 0; col < c.cols * c.fine; col++) out.push(c.paint(col, row, layer).fill)
  return out
}

describe('colours', () => {
  it('are the Designer’s for the number, block by block', () => {
    const eight = go(start(2), '×', 3)
    expect(colours(eight)).toEqual(Array.from({ length: 8 }, (_, i) => colourOf(8n, BigInt(i)).fill))
    const nine = go(start(3), '×', 2)
    expect(colours(nine)).toEqual(Array.from({ length: 9 }, (_, i) => colourOf(9n, BigInt(i)).fill))
  })

  it('a block that is a cube of blocks is painted by the blocks in it: Sixteen is a ten and a six', () => {
    const sixteen = go(start(2), '×', 4)
    expect(chunkOf(sixteen)).toMatchObject({ cols: 1, rows: 2, deep: 1, fine: 2 })
    const all = colours(sixteen)
    expect(all).toHaveLength(16)
    const [ten, six] = [colourOf(16n, 0n).fill, colourOf(16n, 15n).fill]
    expect(ten).not.toBe(six)
    expect(all.filter((c) => c === ten)).toHaveLength(10)
    expect(all.filter((c) => c === six)).toHaveLength(6)
  })

  it('a cube keeps every colour when the zoom makes it one block', () => {
    for (const n of [2, 3, 4]) {
      const [zoom] = times(go(start(n), '×', 3))!
      const [cube, block] = [chunkOf(zoom.from), chunkOf(zoom.to)]
      expect(block.fine).toBe(n)
      for (let row = 0; row < n; row++) for (let layer = 0; layer < n; layer++) for (let col = 0; col < n; col++) expect(block.paint(col, row, layer)).toEqual(cube.paint(col, row, layer))
    }
  })

  it('a face too big to paint block by block keeps its bands: 484 is four hundreds, eight tens and four', () => {
    const s = go(start(22), '×', 2)
    const { front } = facesOf(chunkOf(s))
    // Every block of the face is in exactly one patch, and is the colour the Designer gives it.
    const seen = new Map<number, string>()
    for (const p of front) for (let row = p.line; row < p.line + p.span; row++) for (let col = p.a; col < p.b; col++) {
      expect(seen.has(row * 22 + col)).toBe(false)
      seen.set(row * 22 + col, p.fill)
    }
    expect(seen.size).toBe(484)
    for (const [i, fill] of seen) expect(fill).toBe(colourOf(484n, BigInt(i)).fill)
    // (The hundreds and the four units are both Four's green; the tens are pale.)
    expect(new Set(front.map((p) => p.fill))).toEqual(new Set([colourOf(484n, 0n).fill, colourOf(484n, 400n).fill, colourOf(484n, 480n).fill]))
    expect(colourOf(484n, 400n).fill).not.toBe(colourOf(484n, 0n).fill)
    // A million is one colour, and so one patch a face.
    const million = facesOf(chunkOf(go(start(100), '×', 3)))
    expect([million.front.length, million.side.length, million.top.length]).toEqual([1, 1, 1])
  })

  it('below one, every piece is One’s colour', () => {
    const one = colourOf(1n, 0n).fill
    expect(new Set(colours(go(start(3), '÷')))).toEqual(new Set([one]))
    expect(painterOf({ n: 2, e: 0, cube: true }).paint(1, 1, 1).fill).toBe(one)
  })
})

describe('the view', () => {
  it('is the same for every power of n, and holds the whole cube', () => {
    const f = frameOf(10)
    expect(f.x0).toBeLessThan(0)
    expect(f.x1).toBeGreaterThan(10 * 1.42)
    expect(f.y1).toBeGreaterThan(10 * 1.42)
  })

  it('copies come one after another, and go the same way back', () => {
    const grow = times(go(start(5), '×'))!.at(-1)!
    expect([0, 0.24, 0.26, 0.5, 0.76, 1].map((t) => standing(grow, t))).toEqual([1, 1, 2, 3, 4, 5])
    const shrink = stepOf(go(start(5), '×', 2), '÷')!.phases.at(-1)!
    expect([0, 0.26, 1].map((t) => standing(shrink, t))).toEqual([5, 3, 1])
  })
})

describe('the label on the shape', () => {
  it('is over the middle of the top, above the back edge, and above a hat', () => {
    const cube = go(start(3), '×', 3)
    expect(crownOf(cube, false)).toEqual({ x: 1.5 + (3 * 0.42) / 2, y: 3 + 3 * 0.42 })
    const column = go(start(3), '×')
    expect(crownOf(column, false).y).toBeCloseTo(3.42)
    expect(crownOf(column, true).y).toBeGreaterThan(crownOf(column, false).y)
  })

  it('stays on the shape through a zoom, and is not there while copies come', () => {
    const [zoom, grow] = times(go(start(4), '×', 3))!
    expect(crownIn(zoom, 0, false)).toEqual(crownOf(zoom.from, false))
    const end = crownIn(zoom, 1, false)!
    const block = crownOf(zoom.to, false)
    expect(end.x).toBeCloseTo(block.x)
    expect(end.y).toBeCloseTo(block.y)
    // With a hat too: it ends where the block wears it.
    expect(crownIn(zoom, 1, true)!.y).toBeCloseTo(crownOf(zoom.to, true).y)
    expect(crownIn(grow, 0.5, false)).toBeNull()
  })

  it('has room kept for it above the whole cube', () => {
    const { px, oy } = place(10, 1000, 600, 60)
    expect(px).toBe(Math.min(1000 / (frameOf(10).x1 - frameOf(10).x0), 540 / (frameOf(10).y1 - frameOf(10).y0)))
    // The top of the frame is no higher than the room kept.
    expect(oy - frameOf(10).y1 * px).toBeGreaterThanOrEqual(60 - 1e-9)
  })
})
