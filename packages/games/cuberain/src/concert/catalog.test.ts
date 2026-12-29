import { describe, expect, it } from 'vitest'
import { answerOf, groups, variations } from './catalog'
import { reduce, start } from './sequence'

const primary = groups.flatMap(group => group.items)
const all = [...primary, ...variations]
const find = (id: string) => all.find(s => s.id === id)!
const at = (id: string, n: number) => find(id).at(n - find(id).min + 1)

describe('Concert library', () => {
  it('uses unique bookmarks and exact endpoints including zero-based progressions', () => {
    expect(primary).toHaveLength(20)
    expect(new Set(all.map(s => s.key)).size).toBe(all.length)
    expect(find('cubes').key).toBe('concertSide')
    for (const s of all) {
      const last = s.at(s.limit)
      expect(Number.isSafeInteger(last.value) || last.places > 0, s.title).toBe(true)
      expect(answerOf(last), s.title).not.toMatch(/NaN|undefined|e-/)
      expect(s.sample).toBeLessThanOrEqual(s.limit)
      const end = reduce(start(s.limit, true, s.limit), { type: 'elapsed' })
      expect(end.ended).toBe(true)
      expect(reduce(end, { type: 'toggle' }).n).toBe(1)
    }
    expect(at('squares', 5).held).toBe('16 + 9')
    expect(at('squares', 1e6).value).toBe(1e12)
    expect(at('power2', 0).value).toBe(1)
    expect(at('power2', 40).value).toBe(1099511627776)
    expect(at('power3', 33).value).toBe(5559060566555523)
    expect(at('factorials', 0).value).toBe(1)
    expect(at('factorials', 18).value).toBe(6402373705728000)
    expect(at('fib', 78).value).toBe(8944394323791464)
    expect(at('binary', 64).base).toBe('1000000₂')
  })

  it('covers prime, composite and divisor records in order', () => {
    expect(at('primes', 10000).value).toBe(104729)
    expect(at('primes', 6).held).toBe('3 × 4 + 1')
    expect(at('composites', 1).value).toBe(4)
    expect(at('composites', 10000).value).toBe(11374)
    expect(find('records').at(find('records').limit).value).toBe(7560)
    expect(Array.from({ length: find('records').limit }, (_, i) => at('records', i + 1).value)).toEqual([
      1, 2, 4, 6, 12, 24, 36, 48, 60, 120, 180, 240, 360, 720, 840, 1260, 1680, 2520, 5040, 7560,
    ])
    expect(at('factors', 36).held).toBe('1 × 36')
  })

  it('links the rows, borders, layers and sums', () => {
    for (const n of [2, 3, 5, 30, 9999, 10000]) {
      const difference = (id: string) => at(id, n).value - at(id, n - 1).value
      expect(difference('squares')).toBe(at('odds', n).value)
      expect(difference('oblongs')).toBe(at('evens', n).value)
      expect(at('oblongs', n).value).toBe(2 * at('triangles', n).value)
      expect(difference('cubes')).toBe(at('shells', n).value)
      expect(difference('sumSquares')).toBe(n ** 2)
      expect(difference('sumCubes')).toBe(n ** 3)
    }
  })

  it('keeps the decimal, rectangle and milestone paths', () => {
    expect(answerOf(at('tinyCubes', 10))).toBe('0.001')
    expect(answerOf(at('tinySquares', 19))).toBe('0.0001')
    expect(answerOf(at('tinySteps', 10))).toBe('0.1')
    expect(answerOf(at('split2', 8))).toBe('0.00390625')
    expect(answerOf(at('split2', 20))).toBe('0.00000095367431640625')
    expect(answerOf(at('split10', 15))).toBe('0.000000000000001')
    expect(at('golden', 10000).value).toBe(161800000)
    expect(at('ladder', 18).value).toBe(2584 * 4181)
    expect(at('milestones', 18).value).toBe(1e10)
    expect(find('mixed').at(find('mixed').limit).value).toBe(60_000_000)
  })

  it('plays every position in a bounded range, then returns to the selected start', () => {
    let turn = reduce(start(1), { type: 'jump', first: 95, n: 95, limit: 130 })
    expect(reduce(turn, { type: 'back' })).toBe(turn)
    for (let i = 95; i <= 130; i++) {
      expect(turn.n).toBe(i)
      turn = reduce(turn, { type: 'elapsed' })
    }
    expect(turn.ended).toBe(true)
    expect(reduce(turn, { type: 'toggle' }).n).toBe(95)
  })
})
