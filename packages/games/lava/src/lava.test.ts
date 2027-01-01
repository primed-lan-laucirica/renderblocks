import { beforeAll, describe, expect, it } from 'vitest'
import { DEFAULTS } from './config'
import { ALL_SETS, defaultRange, enumerate, isMember, isPrime, keepsSequence, MAX_MEMBERS, notation, rangesFor, selectionFor, setLabel, spawnNumbers, type SetId } from './sets'
import { fallSeconds, pickScream, type ScreamClip } from './screams'
import { getCubeColor, getCubeOutlineColor } from '@renderblocks/blocks/cubeLayout'
import { bigSide, blockShape } from './shapes'
import { initPhysics, Sim } from './sim'

const trialPrime = (n: number) => {
  if (n < 2) return false
  for (let d = 2; d * d <= n; d++) if (n % d === 0) return false
  return true
}

describe('isPrime', () => {
  it('matches trial division below 20,000 and at sampled points up to 10^9', () => {
    for (let n = -5; n < 20_000; n++) expect(isPrime(n)).toBe(trialPrime(n))
    for (let n = 999_999_000; n < 999_999_400; n++) expect(isPrime(n)).toBe(trialPrime(n))
  })

  it('is exact near 10^12, including strong pseudoprimes', () => {
    expect(isPrime(999_999_999_989)).toBe(true) // largest prime below 10^12
    expect(isPrime(1_000_000_000_039)).toBe(true) // smallest prime above 10^12
    expect(isPrime(1_000_000_000_000)).toBe(false)
    expect(isPrime(999_999_999_999)).toBe(false)
    expect(isPrime(3_215_031_751)).toBe(false) // strong pseudoprime to bases 2, 3, 5 and 7
    expect(isPrime(1_000_000_007)).toBe(true)
  })
})

describe('set membership', () => {
  it('classifies each set', () => {
    expect([-3, -2, 0, 7].map((n) => isMember('odds', n))).toEqual([true, false, false, true])
    expect([-2, 0, 3].map((n) => isMember('evens', n))).toEqual([true, true, false])
    expect([0, 1, 4, 8, 1_000_000_000_000].map((n) => isMember('squares', n))).toEqual([false, true, true, false, true])
    expect([1, 3, 6, 7, 10, 500_000_500_000].map((n) => isMember('triangular', n))).toEqual([true, true, true, false, true, true])
  })

  it('classifies cubes and multiples', () => {
    expect([1, 8, 27, 1000, 1_000_000_000_000, 0, 9, 26].map((n) => isMember('cubes', n))).toEqual([
      true, true, true, true, true, false, false, false,
    ])
    expect([0, 7, -14, 700, 8].map((n) => isMember('mult7', n))).toEqual([true, true, true, true, false])
    expect(isMember('mult1', 13)).toBe(true)
  })

  it('classifies powers of 10 and 2 exactly', () => {
    expect([1, 10, 100, 1_000_000_000_000, 0, 20, 110, 999].map((n) => isMember('pow10', n))).toEqual([
      true, true, true, true, false, false, false, false,
    ])
    expect([1, 2, 1024, 549_755_813_888, 0, 6, 1000].map((n) => isMember('pow2', n))).toEqual([
      true, true, true, true, false, false, false,
    ])
  })

  it('gives club and power blocks their notation', () => {
    expect(notation('squares', 49)).toEqual({ base: '7', sup: '2' })
    expect(notation('squares', 1_000_000_000_000)).toEqual({ base: '1,000,000', sup: '2' })
    expect(notation('triangular', 10)).toEqual({ base: 'T', sub: '4' })
    expect(notation('pow10', 1000)).toEqual({ base: '10', sup: '3' })
    expect(notation('pow10', 1)).toEqual({ base: '10', sup: '0' })
    expect(notation('pow2', 32)).toEqual({ base: '2', sup: '5' })
    expect(notation('pow3', 81)).toEqual({ base: '3', sup: '4' })
    expect(notation('pow7', 1)).toEqual({ base: '7', sup: '0' })
    expect(notation('pow3', 27)).toEqual({ base: '3', sup: '3' })
    expect(notation('pow3', 28)).toBeNull()
    // Common logs: the number as a power of 10; the decimal repeats each decade.
    expect([1, 2, 3, 9, 10, 20, 300, 1000, 1_000_000_000_000].map((n) => notation('logs', n)?.sup)).toEqual([
      '0',
      '0.30',
      '0.48',
      '0.95',
      '1',
      '1.30',
      '2.48',
      '3',
      '12',
    ])
    expect(notation('logs', 11)).toBeNull()
    expect(notation('cubes', 27)).toEqual({ base: '3', sup: '3' })
    expect(notation('cubes', 1_000_000_000_000)).toEqual({ base: '10,000', sup: '3' })
    // Times tables show the multiplication, so skipped steps can't mislead.
    expect(notation('mult7', 28)).toEqual({ base: '7 × 4' })
    expect(notation('mult7', 1001)).toEqual({ base: '7 × 143' })
    expect(notation('mult7', -14)).toEqual({ base: '7 × -2' })
    expect(notation('mult7', 0)).toEqual({ base: '7 × 0' })
    expect(notation('mult1', 1000)).toEqual({ base: '1 × 1,000' })
    expect(notation('mult12', 1_000_000_000_008)).toEqual({ base: '12 × 83,333,333,334' })
    expect(notation('squares', 50)).toBeNull()
    expect(notation('integers', 49)).toBeNull()
  })

  it('enumerates small ranges and gives up past the limit', () => {
    expect(enumerate('primes', 1, 30, 30)).toEqual([2, 3, 5, 7, 11, 13, 17, 19, 23, 29])
    expect(enumerate('squares', -10, 50, 30)).toEqual([1, 4, 9, 16, 25, 36, 49])
    expect(enumerate('integers', 1, 100, 30)).toBeNull()
  })
})

describe('complete number sets', () => {
  const trillion = { from: 1, to: 1_000_000_000_000 }
  const terms = (count: number, formula: (i: number) => number) => Array.from({ length: count }, (_, i) => formula(i + 1))

  it('keeps every cube and gives deliberately larger steps their own rules', () => {
    expect(spawnNumbers('cubes', trillion)).toEqual(terms(10000, i => i ** 3))
    expect(spawnNumbers('cubes100', trillion)).toEqual(terms(100, i => (i * 100) ** 3))
    expect(spawnNumbers('cubes100', { from: 1_000_001, to: 27_000_000 })).toEqual([8_000_000, 27_000_000])
    expect(notation('cubes10', 27)).toBeNull()
    expect(notation('cubes10', 27000)).toEqual({ base: '30', sup: '3' })
    expect(setLabel('cubes', 27)).toBe('27 = 3³')
    expect(setLabel('cubes100', 1e12)).toBe('1,000,000,000,000 = 10,000³')
    expect(spawnNumbers('pow10', trillion)).toEqual(terms(13, i => 10 ** (i - 1)))
    expect(spawnNumbers('pow2', trillion)).toEqual(terms(40, i => 2 ** (i - 1)))
    expect(spawnNumbers('logs', trillion)).toHaveLength(109)
    expect(notation('logs', 300)).toEqual({ base: '≈10', sup: '2.48' })
  })

  it('offers a real smaller bound and refuses to play a partial custom range', () => {
    const range = { from: -3, to: 1e9 }
    expect(selectionFor('integers', range, 60)).toEqual({
      range: { from: -3, to: 56 }, values: terms(60, i => i - 4), limited: true,
    })
    expect(() => spawnNumbers('integers', range, 60)).toThrow(RangeError)
    expect(() => spawnNumbers('odds', trillion)).toThrow(RangeError)
    expect(selectionFor('cubes', trillion, 60).range).toEqual({ from: 1, to: 60 ** 3 })
    expect(spawnNumbers('cubes', { from: 125, to: 7 })).toEqual([8, 27, 64, 125])
    expect(spawnNumbers('mult12', { from: -30, to: 30 })).toEqual([-24, -12, 0, 12, 24])
    expect(spawnNumbers('pow10', { from: 5, to: 5000 })).toEqual([10, 100, 1000])
    expect(spawnNumbers('logs', { from: 15, to: 250 })).toEqual([20, 30, 40, 50, 60, 70, 80, 90, 100, 200])
    expect(spawnNumbers('primes', { from: 999_999_999_980, to: 1e12 })).toEqual([999_999_999_989])
    expect(spawnNumbers('mult12', { from: 1, to: 10 })).toEqual([])
    expect(keepsSequence('mult7', { from: 1, to: 1000 }, 60)).toBe(false)
    expect(defaultRange('mult7')).toEqual({ from: 1, to: 84 })
    expect(defaultRange('mult7', 10)).toEqual({ from: 1, to: 70 })
    expect(defaultRange('logs')).toEqual(trillion)
    expect(defaultRange('squares')).toBeNull()
  })

  // Build reference lists by mathematical index, independently of the
  // picker's inverse/root calculations. Include one term beyond capacity.
  const primes: number[] = []
  for (let n = 2; primes.length <= MAX_MEMBERS; n++) if (trialPrime(n)) primes.push(n)
  function expected(id: SetId) {
    const count = MAX_MEMBERS + 1
    if (id === 'primes') return primes
    if (id === 'triangular') return terms(count, i => i * (i + 1) / 2)
    if (id === 'logs') return terms(109, i => (1 + (i - 1) % 9) * 10 ** Math.floor((i - 1) / 9))
    if (id.startsWith('pow')) return terms(40, i => Number(id.slice(3)) ** (i - 1))
    if (id.startsWith('squares')) return terms(count, i => (i * (Number(id.slice(7)) || 1)) ** 2)
    if (id.startsWith('cubes')) return terms(count, i => (i * (Number(id.slice(5)) || 1)) ** 3)
    if (id === 'odds') return terms(count + 2, i => 2 * i - 5)
    const step = id === 'integers' ? 1 : id === 'evens' ? 2 : Number(id.slice(4))
    return terms(count + 4, i => (i - 4) * step)
  }

  it('matches each independently generated list on every displayed range, even at low caps', () => {
    expect(new Set(ALL_SETS.map(s => s.id)).size).toBe(ALL_SETS.length)
    for (const { id } of ALL_SETS) {
      const all = expected(id)
      for (const cap of [10, 60, MAX_MEMBERS]) {
        const ranges = rangesFor(id, cap)
        const initial = defaultRange(id, cap)
        if (initial) expect(ranges).toContainEqual(initial)
        for (const r of ranges) {
          const correct = all.filter(v => v >= r.from && v <= r.to)
          expect(correct.length).toBeGreaterThan(0)
          expect(correct.length).toBeLessThanOrEqual(cap)
          expect(spawnNumbers(id, r, cap), id + ' ' + JSON.stringify(r)).toEqual(correct)
        }
      }
    }
  })
})

describe('block shapes', () => {
  it('uses the true Blocks-game layout up to 100', () => {
    expect(blockShape(7)).toMatchObject({ w: 1, h: 7 })
    expect(blockShape(4)).toMatchObject({ w: 2, h: 2 })
    expect(blockShape(25)).toMatchObject({ w: 2, h: 13 })
    expect(blockShape(100)).toMatchObject({ w: 10, h: 10 })
    for (const n of [1, 9, 25, 37, 64, 100]) {
      const s = blockShape(n)
      expect(s.cubes).toHaveLength(n)
      const area = s.rects.reduce((sum, r) => sum + r.w * r.h, 0)
      expect(area).toBeCloseTo(n) // the collider covers exactly the cubes
    }
  })

  it('grows on a log scale above 100 with equal area and no shrinking', () => {
    expect(bigSide(1_000_000_000)).toBeCloseTo(31)
    for (const n of [150, 999, 1000, 1e6, 1e12]) {
      const area = blockShape(n).rects.reduce((sum, r) => sum + r.w * r.h, 0)
      expect(area).toBeCloseTo(bigSide(n) ** 2, 5)
    }
    let last = 0
    for (const n of [1, 10, 50, 100, 101, 500, 999, 1000, 1e5, 1e9, 1e12]) {
      const area = blockShape(n).rects.reduce((sum, r) => sum + r.w * r.h, 0)
      expect(area).toBeGreaterThanOrEqual(last)
      last = area
    }
  })

  it('draws Square Club members as squares and Step Squad members as staircases', () => {
    expect(blockShape(16, 'square')).toMatchObject({ w: 4, h: 4 })
    expect(blockShape(81, 'square')).toMatchObject({ w: 9, h: 9 })
    expect(blockShape(10, 'steps')).toMatchObject({ w: 4, h: 4 })
    expect(blockShape(91, 'steps')).toMatchObject({ w: 13, h: 13 })
    const area = (s: ReturnType<typeof blockShape>) => s.rects.reduce((sum, r) => sum + r.w * r.h, 0)
    for (const n of [1, 3, 6, 10, 15, 21, 28, 91]) {
      const s = blockShape(n, 'steps')
      expect(s.cubes).toHaveLength(n)
      expect(area(s)).toBeCloseTo(n)
      // Rising to the right: the tallest column is the rightmost.
      const tallestX = Math.max(...s.cubes.filter((c) => c.cy === Math.max(...s.cubes.map((d) => d.cy))).map((c) => c.cx))
      expect(tallestX).toBeCloseTo(s.w / 2 - 0.5)
    }
    // Each step is its own Numberblock: in 55 the columns are 1, 2 … 10, and
    // in 465 (1 to 30) column 25 is pale-orange tens under a cyan 5.
    for (const [n, steps] of [[55, 10], [465, 30]]) {
      const s = blockShape(n, 'steps')
      const cols = new Map<number, typeof s.cubes>()
      for (const c of s.cubes) cols.set(Math.round(c.cx * 1e6), [...(cols.get(Math.round(c.cx * 1e6)) ?? []), c])
      const sorted = [...cols.entries()].sort((a, b) => a[0] - b[0]).map(([, cs]) => cs.sort((a, b) => a.cy - b.cy))
      expect(sorted.map((cs) => cs.length)).toEqual(Array.from({ length: steps }, (_, i) => i + 1))
      sorted.forEach((cs, i) =>
        cs.forEach((c, j) => {
          expect(c.fill).toBe(getCubeColor(i + 1, j, i + 1))
          expect(c.outline).toBe(getCubeOutlineColor(i + 1, j))
        }),
      )
    }
    for (const n of [121, 961]) {
      expect(area(blockShape(n, 'square'))).toBeCloseTo(bigSide(n) ** 2, 5)
      expect(blockShape(n, 'square').w).toBeCloseTo(blockShape(n, 'square').h)
    }
    for (const n of [5050, 500_000_500_000]) expect(area(blockShape(n, 'steps'))).toBeCloseTo(bigSide(n) ** 2, 5)
    // A staircase's notation sits on its steps, not on the stepped edge.
    for (const n of [10, 91, 5050, 500_500]) {
      const s = blockShape(n, 'steps')
      expect(s.cubes.some((c) => Math.abs(c.cx - s.mark.x) <= c.w / 2 && Math.abs(c.cy - s.mark.y) <= c.h / 2)).toBe(true)
    }
    // The style only changes club members; 16 in an Integers battle keeps its Blocks shape.
    expect(blockShape(16)).toMatchObject({ w: 2, h: 8 })
  })

  it('stands every part of a block over 100 on the same floor', () => {
    for (const n of [128, 150, 199, 256, 512, 999]) {
      const s = blockShape(n)
      const bottom = Math.min(...s.rects.map((r) => r.cy - r.h / 2))
      // The hundred-squares and the leftover both reach the floor.
      const onFloor = s.rects.filter((r) => Math.abs(r.cy - r.h / 2 - bottom) < 1e-9)
      expect(onFloor.reduce((sum, r) => sum + r.w, 0)).toBeCloseTo(s.w)
    }
  })

  it('draws Cube Club members as cubes: front, top and side', () => {
    const c = blockShape(27, 'cube')
    expect(c.faces).toHaveLength(3)
    expect(c.hull).toHaveLength(6)
    expect(c.faces!.every((f) => f.cells === 3)).toBe(true)
    expect(blockShape(1_000_000, 'cube').faces![0].cells).toBe(100)
    let last = 0
    for (const n of [1, 8, 27, 1000, 1e6, 1e12]) {
      expect(blockShape(n, 'cube').w).toBeGreaterThan(last) // bigger cubes are bigger
      last = blockShape(n, 'cube').w
    }
    expect(blockShape(26, 'cube').faces).toBeUndefined() // non-cubes keep the Blocks layout
  })

  it('gives negatives the shape of their magnitude, and zero a 1×1 frame', () => {
    expect(blockShape(-25)).toMatchObject({ w: 2, h: 13 })
    expect(blockShape(0)).toMatchObject({ w: 1, h: 1, kind: 'zero' })
  })
})

describe('physics', () => {
  beforeAll(() => initPhysics())

  it('a fresh battle does not crumble', () => {
    const sim = new Sim(spawnNumbers('integers', { from: 1, to: 25 }), DEFAULTS)
    const { x0, x1 } = sim.platform
    for (let i = 0; i < 60 * 3; i++) sim.step()
    expect(sim.platform).toMatchObject({ x0, x1 })
    sim.free()
  })

  it('a fresh battle stands still on the platform', () => {
    for (const values of [
      spawnNumbers('integers', { from: 1, to: 25 }),
      spawnNumbers('integers', { from: -3, to: 56 }),
      spawnNumbers('pow2', { from: 1, to: 1e12 }),
      spawnNumbers('integers', { from: 1, to: 1000 }),
    ]) {
      const sim = new Sim(values, DEFAULTS)
      for (let i = 0; i < 60 * 5; i++) sim.step()
      expect(sim.alive()).toHaveLength(values.length)
      for (const b of sim.blocks) {
        expect(Number.isFinite(b.cur.x) && Number.isFinite(b.cur.y)).toBe(true)
        expect(b.cur.y).toBeCloseTo(b.shape.h / 2, 1)
      }
      sim.free()
    }
  })

  it('a Cube Club battle stands still too', () => {
    const values = spawnNumbers('cubes', { from: 1, to: 1e12 })
    const sim = new Sim(values, DEFAULTS, { style: 'cube' })
    for (let i = 0; i < 60 * 8; i++) sim.step()
    expect(sim.alive()).toHaveLength(values.length)
    expect(sim.blocks).toHaveLength(10_000)
    expect(sim.active.size).toBeLessThan(200)
    for (const i of [5000, 9999, 0]) {
      const b = sim.blocks[i]
      sim.lookAt(b.cur.x)
      for (let s = 0; s < 60; s++) sim.step()
      expect(b.body.isEnabled()).toBe(true)
      expect(b.value).toBe((i + 1) ** 3)
      expect(b.cur.y).toBeCloseTo(b.shape.h / 2, 1)
      expect(Math.abs(b.cur.a)).toBeLessThan(0.05)
    }
    sim.free()
  })

  it('dragging a block into the lava puts it out, and it is removed', () => {
    const sim = new Sim([1, 2, 3], DEFAULTS)
    const b = sim.blocks[2]
    const edgeBefore = sim.platform.x1
    sim.startGrab(b, b.cur.x, b.cur.y)
    sim.moveGrab(sim.platform.x1 + 3, 3) // off the end first...
    for (let i = 0; i < 60; i++) sim.step()
    sim.moveGrab(sim.platform.x1 + 3, sim.lavaY - 5) // ...then down into the lava
    let sizzled = false
    for (let i = 0; i < 60 * 4 && !sizzled; i++) sizzled = sim.step().sizzles.includes(b)
    expect(sizzled).toBe(true)
    for (let i = 0; i < 60 * 3; i++) sim.step()
    expect(b.removed).toBe(true)
    expect(sim.alive()).toHaveLength(2)
    // The empty right end crumbled back toward the 2, keeping the margin.
    const two = sim.blocks[1]
    expect(sim.platform.x1).toBeLessThan(edgeBefore)
    expect(sim.platform.x1).toBeGreaterThanOrEqual(two.cur.x + two.shape.w / 2 + 3 - 0.01)
    expect(sim.platform.x1).toBeLessThan(two.cur.x + two.shape.w / 2 + 3 + 1.01)
    sim.free()
  })

  it('when every block falls, the last one into the lava is the winner', () => {
    const sim = new Sim([1, 2], DEFAULTS)
    const pushOff = (b: (typeof sim.blocks)[number]) => {
      sim.startGrab(b, b.cur.x, b.cur.y)
      sim.moveGrab(sim.platform.x1 + 3, 3)
      for (let i = 0; i < 60; i++) sim.step()
      sim.moveGrab(sim.platform.x1 + 3, sim.lavaY - 5)
      for (let i = 0; i < 60 * 4 && b.outAt === null; i++) sim.step()
    }
    const [one, two] = sim.blocks
    pushOff(two)
    expect(sim.lastOut()).toBe(two)
    pushOff(one)
    expect(sim.alive()).toHaveLength(0)
    expect(sim.lastOut()).toBe(one)
    sim.free()
  })

  it('a fling rises no more than about flingApex block sizes', () => {
    const sim = new Sim([5], DEFAULTS)
    const b = sim.blocks[0]
    b.body.setLinvel({ x: 0, y: 500 }, true)
    sim.startGrab(b, b.cur.x, b.cur.y)
    sim.endGrab()
    const start = b.cur.y
    let top = start
    for (let i = 0; i < 60 * 3; i++) {
      sim.step()
      top = Math.max(top, b.cur.y)
    }
    expect(top - start).toBeLessThanOrEqual(DEFAULTS.flingApex * b.shape.L + 0.01)
    sim.free()
  })
})

describe('screams', () => {
  const lengths = [1, 1.5, 2, 3, 4, 5, 6, 8]
  const clips: ScreamClip[] = ['aah', 'noo', 'wait'].flatMap((type) =>
    lengths.map((seconds) => ({ name: `${type}_${seconds}`, type, seconds })),
  )
  const lasts = (c: { name: string; rate: number }) => clips.find((x) => x.name === c.name)!.seconds / c.rate

  it('predicts the fall time to the lava', () => {
    expect(fallSeconds(0, 0, -8, 4)).toBeCloseTo(2) // ½·4·t² = 8
    expect(fallSeconds(3, 2, -5, 4)).toBeGreaterThan(fallSeconds(3, 0, -5, 4)) // thrown up: longer
  })

  it('lasts the whole fall, ending just after impact', () => {
    // Falls every clip set can cover within the ±15% nudge (longer ones: next test).
    for (const fall of [0.8, 1.3, 2.2, 3.7, 5.5]) {
      for (const pitch of [0.7, 1, 1.35]) {
        const c = pickScream(clips, fall, pitch, 0)!
        expect(lasts(c)).toBeGreaterThanOrEqual(fall)
        expect(lasts(c)).toBeLessThan(fall + 1.2)
        expect(c.rate).toBeGreaterThanOrEqual(pitch * 0.85 - 1e-9)
        expect(c.rate).toBeLessThanOrEqual(pitch * 1.15 + 1e-9)
      }
    }
  })

  it('rotates through the scream types', () => {
    const types = [0, 1, 2, 3].map((turn) => pickScream(clips, 2, 1, turn)!.name.split('_')[0])
    expect(types).toEqual(['aah', 'noo', 'wait', 'aah'])
  })

  it('slows the longest scream down for a fall longer than any clip', () => {
    const c = pickScream(clips, 12, 1, 0)!
    expect(c.name.endsWith('_8')).toBe(true)
    expect(c.rate).toBeLessThan(1)
  })
})

