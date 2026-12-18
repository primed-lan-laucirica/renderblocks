import { describe, expect, it } from 'vitest'
import { colourOf } from '@renderblocks/designer/shapes'
import { chunkOf, frameOf, painterOf, standing } from './draw'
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
