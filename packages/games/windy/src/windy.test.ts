import { describe, expect, it } from 'vitest'
import { body, fromKey, fromShared, mass, MAX_SIZE, STANDARD, standard } from './characters'
import { CHUNK, chunk, START } from './course'
import { BREEZE, gustNow, push, windAt } from './wind'

describe('characters', () => {
  it('stands the Numberblocks as usual, and any number at all', () => {
    expect(STANDARD.slice(0, 10).map((c) => `${c.shape.cols}x${c.shape.rows}`)).toEqual(['1x1', '1x2', '1x3', '2x2', '1x5', '2x3', '1x7', '2x2', '3x3', '2x5'])
    expect(STANDARD[7].shape).toMatchObject({ kind: 'cube', deep: 2n })
    expect(STANDARD).toHaveLength(20)
    expect(standard(13n).shape).toMatchObject({ cols: 2n, rows: 6n, left: 1n })
    expect(standard(13n).leftovers).toEqual([0])
    expect(standard(10n ** 30n).n).toBe(10n ** 30n)
    expect(fromKey('n-123456789012345678901234567890', [])?.n).toBe(123456789012345678901234567890n)
    expect(fromKey('n-0', [])).toBeNull()
    expect(fromKey('mine-14', [])).toBeNull()
  })
  it('builds the body from the design, leftovers and all', () => {
    const c = { key: 'x', n: 13n, shape: { kind: 'nearly' as const, cols: 3n, rows: 4n, left: 1n }, leftovers: [3 + 2 * 1 + 1], look: standard(1n).look, mine: true }
    const b = body(c)
    expect(b.rects).toHaveLength(2)
    expect(b.rects[1]).toEqual({ x: 3, y: 1, w: 1, h: 1 }) // beside the right column, second row
    expect(b.x1 - b.x0).toBe(4)
    expect(b.scale).toBe(1)
  })
  it('shrinks giants to fit the town, but keeps them heavy', () => {
    const big = { key: 'm', n: 1_000_000n, shape: { kind: 'square' as const, cols: 1000n, rows: 1000n, left: 0n }, leftovers: [], look: standard(1n).look, mine: true }
    const b = body(big)
    expect((b.x1 - b.x0) * b.scale).toBeCloseTo(MAX_SIZE)
    expect(mass(1_000_000n)).toBeGreaterThan(mass(1000n))
    expect(mass(10n)).toBe(10)
    expect(mass(10n ** 40n)).toBeLessThan(50_000) // heavy, but the physics stays steady
  })
  it('reads his Designer characters from shared storage', () => {
    const raw = JSON.stringify({ '14': { n: '14', shape: { kind: 'nearly', cols: '3', rows: '4', left: '2' }, leftovers: [0, 1], look: { eyes: 'star', mouth: 'grin', arms: 'up', legs: 'long', hat: 'helmet' } } })
    const mine = fromShared(raw)
    expect(mine).toHaveLength(1)
    expect(mine[0]).toMatchObject({ n: 14n, mine: true, leftovers: [0, 1] })
    expect(mine[0].look.hat).toBe('helmet')
    expect(fromShared('nonsense')).toEqual([])
  })
})

describe('the town', () => {
  it('starts with the lineup rooftop and is the same every time', () => {
    const c0 = chunk(0)
    expect(c0.pieces[0]).toEqual({ kind: 'building', x: START.x, w: START.w, h: START.h })
    expect(chunk(3)).toEqual(chunk(3))
    expect(chunk(3)).not.toEqual(chunk(4))
  })
  it('keeps every piece inside its chunk, with buildings not overlapping', () => {
    for (let i = 0; i < 30; i++) {
      const { pieces, zones } = chunk(i)
      const buildings = pieces.filter((p) => p.kind === 'building') as { x: number; w: number }[]
      for (let k = 1; k < buildings.length; k++) expect(buildings[k].x).toBeGreaterThan(buildings[k - 1].x + buildings[k - 1].w)
      for (const p of pieces) if (!(i === 0 && p.kind === 'building' && p.x === START.x)) expect(p.x).toBeGreaterThanOrEqual(i * CHUNK)
      expect(zones.length).toBeGreaterThan(0)
    }
  })
})

describe('the wind', () => {
  it('is a breeze, stronger in a windy stretch, plus a gust when asked', () => {
    const zones = [{ x0: 10, x1: 40, strength: 10 }]
    expect(windAt(0, 0, zones)).toBeCloseTo(BREEZE * (1 + 0.25 * Math.sin(1.3)))
    expect(windAt(25, 0, zones)).toBeGreaterThan(windAt(0, 0, zones) * 2)
    expect(windAt(0, 0, zones, gustNow(0))).toBeGreaterThan(windAt(0, 0, zones) + 15)
    expect(gustNow(10)).toBe(0)
  })
  it('pushes a tall character harder than a flat one, and nothing already going faster than the wind', () => {
    expect(push(10, 0, 7)).toBeGreaterThan(push(10, 0, 1))
    expect(push(10, 12, 7)).toBe(0)
  })
})

import { memberKey, numberLabel, restoreLineup } from './characters'
import { columnColours } from './stairs'
import { ALL_SETS, lineupFor, lineupRanges, rangeForSet } from './sets'

describe('LavaBlocks sets as lineups', () => {
  it('offers every set, with positive ranges', () => {
    expect(ALL_SETS).toHaveLength(39)
    for (const { id } of ALL_SETS) {
      const options = lineupRanges(id)
      expect(options).toContainEqual(rangeForSet(id, { from: 1, to: 1e12 }))
      for (const r of options) {
        expect(r.from).toBeGreaterThanOrEqual(1)
        expect(lineupFor(id, r).length).toBeGreaterThan(0)
      }
    }
  })
  it('adds every member of a small set', () => {
    expect(lineupFor('mult7', { from: 1, to: 84 })).toEqual([7, 14, 21, 28, 35, 42, 49, 56, 63, 70, 77, 84])
    expect(lineupFor('squares', { from: 1, to: 100 })).toEqual([1, 4, 9, 16, 25, 36, 49, 64, 81, 100])
    expect(lineupFor('integers', { from: 1, to: 100 })).toHaveLength(100)
  })
  it('keeps every cube, adjusts dense sets and makes skip counting explicit', () => {
    const trillion = { from: 1, to: 1e12 }
    expect(lineupRanges('cubes')).toContainEqual(trillion)
    expect(lineupFor('cubes', trillion)).toEqual(Array.from({ length: 10000 }, (_, i) => (i + 1) ** 3))
    expect(lineupFor('cubes100', trillion)).toEqual(Array.from({ length: 100 }, (_, i) => (100 * (i + 1)) ** 3))
    expect(lineupRanges('integers').at(-1)).toEqual({ from: 1, to: 10000 })
    expect(lineupRanges('primes').at(-1)).toEqual({ from: 1, to: 104729 })
    expect(lineupRanges('squares').at(-1)).toEqual({ from: 1, to: 100000000 })
    expect(lineupFor('pow10', trillion)).toEqual(Array.from({ length: 13 }, (_, i) => 10 ** i))
    expect(() => lineupFor('integers', trillion)).toThrow(RangeError)
  })
  it('keeps the exact value and cube equation on the same label', () => {
    expect(numberLabel(1n).full).toBe('1 = 1³')
    expect(numberLabel(27n).full).toBe('27 = 3³')
    expect(numberLabel(64n).full).toBe('64 = 4³')
    expect(numberLabel(1_000_000_000_000n).full).toBe('1,000,000,000,000 = 10,000³')
    expect(numberLabel(10n ** 30n).full).toBe('1,000,000,000,000,000,000,000,000,000,000 = 10,000,000,000³')
    expect(numberLabel(100n).full).toBe('100')
  })
  it('skips zero and negatives', () => {
    expect(lineupFor('evens', { from: -3, to: 10 })).toEqual([2, 4, 6, 8, 10])
  })
})

describe('Step Squad', () => {
  it('keeps all 10,000 triangular numbers as staircases through selection, saving and play', () => {
    const range = lineupRanges('triangular').at(-1)!
    expect(range).toEqual({ from: 1, to: 50_005_000 })
    const keys = lineupFor('triangular', range).map(n => memberKey('triangular', n))
    const saved = restoreLineup(JSON.parse(JSON.stringify(keys)), [], false)
    expect(saved).toHaveLength(10000)
    expect(saved.every((key, i) => {
      const c = fromKey(key, [])!
      const k = BigInt(i + 1)
      return c.key === key && c.n === k * (k + 1n) / 2n && c.shape.kind === 'steps' &&
        c.shape.cols === k && c.shape.rows === k && !c.shape.left
    })).toBe(true)
    expect(numberLabel(fromKey(saved.at(-1)!, [])!).full).toBe('50,005,000 = T(10,000)')
  })

  it('keeps each selection independent even where the numbers coincide', () => {
    const ten = fromKey(memberKey('triangular', '10'), [])!
    expect(body(ten).rects.map(r => r.h)).toEqual([1, 2, 3, 4])
    expect(numberLabel(ten).full).toBe('10 = T(4)')
    expect(numberLabel(fromKey(memberKey('triangular', 1), [])!).full).toBe('1 = T(1)')
    expect(numberLabel(fromKey(memberKey('cubes', 1), [])!).full).toBe('1 = 1³')
    expect(fromKey(memberKey('triangular', 36), [])!.shape).toMatchObject({ kind: 'steps', cols: 8n })
    expect(fromKey(memberKey('squares', 36), [])!.shape.kind).toBe('square')
    expect(fromKey(memberKey('integers', 10), [])!.shape.kind).toBe('rectangle')
    expect(memberKey('triangular', '11')).toBe('n-11')
    expect(restoreLineup(['steps-0', 'steps-7', 'steps-36', 'n-36', 'steps-36'], [], false))
      .toEqual(['steps-36', 'n-36', 'steps-36'])
  })

  it('recognizes complete pre-update presets once, leaving other arrangements alone', () => {
    const preset = lineupFor('triangular', { from: 1, to: 100 })
    const before = ['std-1', 'n-4', ...preset.map(n => 'n-' + n), 'n-36', 'n-1', 'n-3', 'n-6']
    const after = ['n-1', 'n-4', ...preset.map(n => 'steps-' + n), 'n-36', 'n-1', 'n-3', 'n-6']
    expect(restoreLineup(before, [], true)).toEqual(after)
    expect(restoreLineup(after, [], false)).toEqual(after)
    expect(restoreLineup(['n-1', 'n-3', 'n-6', 'n-10'], [], false)).toEqual(['n-1', 'n-3', 'n-6', 'n-10'])
  })

  it('shows each column in its own number colours with the rainbow at seven', () => {
    for (const k of [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 17, 100, 512]) {
      expect(columnColours(k).reduce((sum, p) => sum + p.count, 0n)).toBe(BigInt(k))
    }
    expect(new Set(columnColours(7).map(p => p.fill)).size).toBe(7)
    expect(new Set([1, 2, 3, 4].map(k => columnColours(k)[0].fill)).size).toBe(4)
  })
})
