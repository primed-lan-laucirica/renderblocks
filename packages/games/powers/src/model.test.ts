import { describe, expect, it } from 'vitest'
import { composition } from './model'
import { world } from './worlds'
import { after, dimsOf, divide, maxE, MIN_E, power, start, times } from './rules'

describe('Powers concert', () => {
  it('keeps the quantity fixed across every camera zoom', () => {
    for (const n of [2, 3, 10, 33, 100]) {
      for (const move of [times, divide]) {
        let s = start(n)
        for (let p = move(s); p; p = move(s)) {
          for (const phase of p) {
            if (phase.kind === 'zoom') {
              expect(power(n, phase.from.e)).toEqual(power(n, phase.to.e))
              const { one, block } = composition(s, phase, .5)
              expect(dimsOf(one)).toEqual({ rows: n, cols: n, deep: n })
              expect(dimsOf(block)).toEqual({ rows: 1, cols: 1, deep: 1 })
              continue
            }
            const begin = composition(s, phase, 0)
            const end = composition(s, phase, 1)
            for (const [pose, state] of [[begin, phase.from], [end, phase.to]] as const) {
              expect([pose.width, pose.height, pose.depth]).toEqual(
                [dimsOf(state).cols, dimsOf(state).rows, dimsOf(state).deep],
              )
            }
          }
          s = after(p)
        }
        expect(s.e).toBe(move === times ? maxE(n) : MIN_E)
      }
    }
  })
  it('assembles each copy and retraces every position in reverse', () => {
    for (const n of [2, 3, 10, 100]) {
      let s = start(n)
      for (let i = 1; i <= 6; i++) {
        const phases = times(s)!
        const f = phases[phases.length - 1]
        if (f.kind !== 'grow') throw Error('Missing construction phase')
        const b = { ...f, kind: 'shrink' as const, from: f.to, to: f.from }
        for (let k = 0; k < n; k++) {
          const t = k / (n - 1)
          expect(composition(s, f, t).stride).toBeCloseTo(k, 8)
          expect(composition(f.to, b, 1 - t).stride).toBeCloseTo(k, 8)
        }
        s = after(phases)
      }
    }
  })
  it('crosses the scale thresholds in both directions', () => {
    expect([-9, -1, 0, 2, 3, 6, 9, 12].map(e => world(10, e))).toEqual([0, 1, 2, 3, 4, 5, 6, 7])
  })
})
