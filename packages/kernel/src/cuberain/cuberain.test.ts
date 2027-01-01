import { describe, expect, it } from 'vitest'
import { bandParts, bands, colourOf, NB_BRIGHT, NB_PALE, wearCountForValue } from './nbColor'
import { buildCustomRange, buildRewardPlaylist, characterForNumber, RAIN_SET_BY_ID, RAIN_SETS } from './series'

describe('Cube Raining — Designer place-value colour progression', () => {
  it('colours 512,000 as pale cyan 500k + bright red 10k + pale orange 2k (never all red)', () => {
    const bs = bands(512000n)
    expect(bs.map((b) => [b.place, b.digit, b.count])).toEqual([
      [5, 5, 500000n],
      [4, 1, 10000n],
      [3, 2, 2000n],
    ])
    expect(colourOf(512000n, 0n)).toEqual({ fill: NB_PALE[5], edge: NB_BRIGHT[5] })
    expect(colourOf(512000n, 500000n)).toEqual({ fill: NB_BRIGHT[1], edge: NB_BRIGHT[1] })
    expect(colourOf(512000n, 511999n)).toEqual({ fill: NB_PALE[2], edge: NB_BRIGHT[2] })
  })

  it('alternates bright / pale cleanly across powers of 10 up to 1 trillion', () => {
    expect(colourOf(1n, 0n).fill).toBe(NB_BRIGHT[1])
    expect(colourOf(10n, 0n)).toEqual({ fill: NB_PALE[1], edge: NB_BRIGHT[1] })
    expect(colourOf(100n, 0n)).toEqual({ fill: NB_BRIGHT[1], edge: NB_BRIGHT[1] })
    expect(colourOf(1000n, 0n)).toEqual({ fill: NB_PALE[1], edge: NB_BRIGHT[1] })
    expect(colourOf(10000n, 0n)).toEqual({ fill: NB_BRIGHT[1], edge: NB_BRIGHT[1] })
    expect(colourOf(1000000n, 0n)).toEqual({ fill: NB_BRIGHT[1], edge: NB_BRIGHT[1] })
    expect(colourOf(1000000000n, 0n)).toEqual({ fill: NB_PALE[1], edge: NB_BRIGHT[1] })
    expect(colourOf(1000000000000n, 0n)).toEqual({ fill: NB_BRIGHT[1], edge: NB_BRIGHT[1] })
  })

  it('splits 7s into 7 rainbow sub-bands (e.g. 6! = 720 -> 700 rainbow + 20 pale orange)', () => {
    const bs = bands(720n)
    const parts = bs.flatMap((b) => bandParts(b))
    expect(parts).toHaveLength(8)
    for (let u = 0; u < 7; u++) {
      expect(parts[u].fill).toBe(NB_BRIGHT[u + 1])
      expect(parts[u].count).toBe(100n)
    }
    expect(parts[7].fill).toBe(NB_PALE[2])
    expect(parts[7].edge).toBe(NB_BRIGHT[2])
    expect(parts[7].count).toBe(20n)
  })

  it('maps decimal values to their underlying Sneeze-style block counts', () => {
    expect(wearCountForValue(0.36, 2)).toBe(36n)
    expect(wearCountForValue(0.008, 3)).toBe(8n)
    expect(wearCountForValue(0.125, 3)).toBe(125n)
    expect(wearCountForValue(0.001, 3)).toBe(1n)
    expect(wearCountForValue(0.5, 1)).toBe(5n)
  })
})

describe('Cube Raining — mathematically exact block counts across all 7 sets', () => {
  it('plays every requested cube in a custom range, including the old gaps after 20', () => {
    const cubes = buildCustomRange('cubes', 10_000, 1)!.characters
    expect(cubes).toHaveLength(10_000)
    expect(cubes.every((c, i) => c.value === (i + 1) ** 3 && c.cols === i + 1 &&
      c.rows === c.cols && c.depth === c.cols)).toBe(true)
    expect(cubes.at(-1)?.value).toBe(1_000_000_000_000)
  })

  it('keeps every term in the large cube presets, square and step runs and custom ranges', () => {
    for (const family of ['cubes', 'squares', 'steps'] as const) {
      for (const range of RAIN_SET_BY_ID[family].ranges) {
        const match = /:(\d+)-(\d+)$/.exec(range.id)
        if (!match) continue
        const lo = Number(match[1]), hi = Number(match[2])
        expect(range.characters).toHaveLength(hi - lo + 1)
        expect(range.characters.every((c, i) => c.cols === lo + i)).toBe(true)
      }
    }
    const squares = buildCustomRange('squares', 101, 18)!.characters
    expect(squares.map(c => c.value)).toEqual(Array.from({ length: 84 }, (_, i) => (i + 18) ** 2))
    const stairs = buildCustomRange('steps', 1, 100)!.characters
    expect(stairs.map(c => c.value)).toEqual(Array.from({ length: 100 }, (_, i) => (i + 1) * (i + 2) / 2))
    expect(buildCustomRange('rects', 2, 100)!.characters.map(c => c.rows)).toEqual(Array.from({ length: 99 }, (_, i) => i + 2))
    expect(buildCustomRange('factors', 13, 13)).toBeNull()
    expect(buildCustomRange('factors', 10, 20)!.characters.map(c => c.value)).toEqual([10, 12, 14, 15, 16, 18, 20])
  })
  it('includes the odd exponents, exact halves, consecutive Fibonacci sides and ordered rewards', () => {
    const powers = RAIN_SET_BY_ID.powers.ranges
    expect(powers.find(r => r.id === 'powers:2:10-30')!.characters.map(c => c.value)).toEqual(Array.from({ length: 21 }, (_, i) => 2 ** (10 + i)))
    expect(buildCustomRange('powers', 0, 30)!.characters.map(c => c.value)).toEqual(Array.from({ length: 31 }, (_, i) => 2 ** i))
    expect(powers.find(r => r.id === 'powers:tiny-halves')!.characters.at(-1)).toMatchObject({ label: '0.00390625', value: 1 / 256 })
    const fib = RAIN_SET_BY_ID.rects.ranges.find(r => r.id === 'rects:fib')!.characters
    expect(fib.every((c, i) => !i || (c.rows === fib[i - 1].cols && c.cols === c.rows + fib[i - 1].rows))).toBe(true)
    expect(buildRewardPlaylist(undefined, 0).characters.map(c => c.value)).toEqual([1, 8, 27, 64, 125])
  })

  it('gives factorials exact block counts (3! = 2×3 = 6, 4! = 4×6 = 24, 5! = 10×12 = 120, 6! = 24×30 = 720)', () => {
    const factRange = RAIN_SET_BY_ID.factorials.ranges[0].characters
    const byNotation = Object.fromEntries(factRange.map((c) => [c.notation, c]))
    expect(byNotation['3!']).toMatchObject({ value: 6, cols: 2, rows: 3, depth: 1 })
    expect(byNotation['4!']).toMatchObject({ value: 24, cols: 4, rows: 6, depth: 1 })
    expect(byNotation['5!']).toMatchObject({ value: 120, cols: 10, rows: 12, depth: 1 })
    expect(byNotation['6!']).toMatchObject({ value: 720, cols: 24, rows: 30, depth: 1 })
  })

  it('matches exact block volume for EVERY whole-number character across all 7 sets', () => {
    for (const set of RAIN_SETS) {
      for (const range of set.ranges) {
        for (const ch of range.characters) {
          if (ch.decimalPlaces || ch.value < 1) continue
          if (ch.shapeKind === 'stairs') {
            expect((ch.cols * (ch.cols + 1)) / 2, `${range.id} ${ch.notation}`).toBe(ch.value)
          } else {
            expect(ch.cols * ch.rows * ch.depth, `${range.id} ${ch.notation}`).toBe(ch.value)
          }
        }
      }
    }
  })

  it('keeps 80³ = 512,000 as an exact 80×80×80 cube with pale cyan primary colour', () => {
    const bigCubes = RAIN_SET_BY_ID.cubes.ranges.find((r) => r.id === 'cubes:25-100')!
    const c80 = bigCubes.characters.find((c) => c.value === 512000)!
    expect(c80).toMatchObject({ cols: 80, rows: 80, depth: 80, color: NB_PALE[5], faceStyle: 'standard' })
  })

  it('builds exact custom ranges and ad-hoc numbers without phantom extra blocks', () => {
    const customFact = buildCustomRange('factorials', 1, 6)!
    expect(customFact.characters.find((c) => c.notation === '3!')).toMatchObject({ cols: 2, rows: 3, depth: 1, value: 6 })
    const thirteen = characterForNumber(13)
    expect(thirteen.cols * thirteen.rows).toBeGreaterThanOrEqual(13)
    expect(thirteen.depth).toBe(1)
  })
})
