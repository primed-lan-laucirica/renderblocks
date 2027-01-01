import { describe, expect, it } from 'vitest'
import { LAYER } from '@renderblocks/designer/draw'
import { DEFAULT_LOOK, toDesign, type Look } from '@renderblocks/designer/look'
import { shapesFor } from '@renderblocks/designer/shapes'
import { body, fromKey, fromShared, MAX_SIZE, standard } from './characters'
import { areaOf, cubeProfile, project } from './projection'
import { lineupFor } from './sets'

describe('Windy shapes', () => {
  it('keeps the full depth of every Cube Club member including one, sixth powers and giants', () => {
    const club = lineupFor('cubes', { from: 1, to: 1_000_000 })
    expect(club).toHaveLength(100)
    const large = lineupFor('cubes', { from: 1, to: 1_000_000_000_000 })
    expect(large).toEqual(Array.from({ length: 10_000 }, (_, i) => (i + 1) ** 3))
    for (const n of [...club.map(BigInt), ...large.filter((_, i) => i % 251 === 0 || i >= 9995).map(BigInt), 10n ** 30n]) {
      const c = standard(n)
      const k = c.shape.cols
      expect(k ** 3n).toBe(n)
      expect(c.shape).toEqual({ kind: 'cube', cols: k, rows: k, deep: k, left: 0n })
      expect(fromKey('n-' + n, [])?.shape).toEqual(c.shape)
      if (n > 1n) expect(shapesFor(n).find(s => s.kind === 'cube')).toEqual(c.shape)
      const geo = body(c)
      expect(geo.hull).toHaveLength(6)
      expect(Math.max(geo.x1, geo.y1) * geo.scale).toBeLessThanOrEqual(MAX_SIZE + 1e-9)
    }
    for (const n of [4n, 9n, 25n, 26n, 28n, 63n, 65n, 100n]) {
      expect(body(standard(n)).hull).toBeUndefined()
    }
  })

  it('preserves a saved square 64 alongside a standard cube 64, a dressed cube, steps and a moved leftover', () => {
    const look: Look = { eyes: 'star', mouth: 'grin', arms: 'up', legs: 'long', hat: 'crown' }
    const square = toDesign(64n, shapesFor(64n)[0], [], look)
    const cube = toDesign(27n, standard(27n).shape, [], look)
    const steps = toDesign(10n, shapesFor(10n).find(s => s.kind === 'steps')!, [], DEFAULT_LOOK)
    const moved = toDesign(13n, shapesFor(13n)[0], [6], look)
    const mine = fromShared(JSON.stringify({ 64: square, 27: cube, 10: steps, 13: moved }))
    expect(fromKey('mine-64', mine)).toMatchObject({ shape: { kind: 'square', cols: 8n, rows: 8n }, look })
    expect(fromKey('n-64', mine)).toMatchObject({ shape: { kind: 'cube', deep: 4n }, look: DEFAULT_LOOK })
    expect(fromKey('mine-27', mine)).toMatchObject({ shape: { kind: 'cube', deep: 3n }, look })
    expect(body(fromKey('mine-10', mine)!).rects.map(r => r.h)).toEqual([1, 2, 3, 4])
    expect(body(fromKey('mine-13', mine)!).rects[1]).toEqual({ x: 3, y: 1, w: 1, h: 1 })
    delete cube.shape.deep
    expect(body(fromShared(JSON.stringify({ 27: cube }))[0]).hull).toEqual(body(standard(27n)).hull)
  })

  it('centres the big cubes on their bases without changing saved characters or other shapes', () => {
    const look: Look = { eyes: 'wink', mouth: 'grin', hat: 'cap', arms: 'wave', legs: 'long' }
    for (const side of [5n, 13n, 15n, 17n, 10_000n]) {
      const n = side ** 3n
      const c = standard(n)
      expect(c.look).toMatchObject({ arms: 'none', legs: 'none' })
      const saved = toDesign(n, c.shape, [], look)
      const [mine] = fromShared(JSON.stringify({ [String(n)]: saved }))
      expect(mine).toMatchObject({ n, shape: c.shape, mine: true, look: { ...look, arms: 'none', legs: 'none' } })
      expect(saved.look).toMatchObject({ arms: 'wave', legs: 'long' })
    }
    const flat = toDesign(125n, shapesFor(125n)[0], [], look)
    expect(fromShared(JSON.stringify({ 125: flat }))[0].look).toEqual(look)
    expect(standard(64n).look).toEqual(DEFAULT_LOOK)
  })

  it('maps the Designer grid to the projected solid and keeps its outer corners above the ground', () => {
    const { hull, w, h } = cubeProfile(standard(64n).shape)
    for (const x of [0, 4]) for (const y of [0, 4]) for (const z of [0, 4]) {
      const p = project(x, y, z)
      const face = project(x + z * LAYER, y + z * LAYER, 0)
      expect(face.x).toBeCloseTo(p.x)
      expect(face.y).toBeCloseTo(p.y)
      expect(p.x).toBeGreaterThanOrEqual(0)
      expect(p.x).toBeLessThanOrEqual(w)
      expect(p.y).toBeGreaterThanOrEqual(0)
      expect(p.y).toBeLessThanOrEqual(h)
    }
    expect(hull.slice(0, 2)).toEqual([{ x: 0, y: 0 }, { x: 4, y: 0 }])
    expect(hull[5]).toEqual({ x: 0, y: 4 })
    expect(Math.min(...hull.map(p => p.y))).toBeCloseTo(0)
    expect(areaOf(hull, 1)).toBeGreaterThan(16)
    expect(areaOf(hull, 1)).toBeLessThan(w * h)
    expect(areaOf(hull, 0.5)).toBeCloseTo(areaOf(hull, 1) / 4)
  })
})
