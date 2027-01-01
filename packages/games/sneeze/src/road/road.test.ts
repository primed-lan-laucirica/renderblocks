import { beforeAll, describe, expect, it } from 'vitest'
import { sequenceKeys, pageContaining, startPage, fmt, MOST_LOOSE, MOST_SQUARES, pairOf, slidersOf, tens, basesOf, bigStartsOf, divisors, MAX_SIDE, MOST_COPIES, nearStarts, startOf, typedStart, arrange, cellOf, CHAINS, choicesFor, count, cube, isCube, shell, factorsOf, hasStar, isRect, labelOf, MAX_K, optionsFor, rect, same, sidesOf, sliderOf, sneezeOf, spanOf, stairs, startsOf, sumOf, trailOf, unitOf, valueOf, written, type ChainId, type Shape } from './chains'
import { initPhysics } from '../sim'
import { boxOf, RoadStage, STEP } from './stage'

/**
 * Sneeze all the way down, always by the first thing on the slider (or
 * `pick`). `whole`: stop where the decimals would begin. `left` is what is
 * on the stage at the end, as amounts.
 */
function run(chain: ChainId, start: Shape, opts: { pick?: (s: Shape) => number | undefined; whole?: boolean } = {}) {
  const says: string[] = []
  const stays: Shape[] = []
  const left: number[] = []
  let s = start
  let k = 0
  let last: number | undefined
  for (let i = 0; i < 100; i++) {
    const res = sneezeOf(chain, s, opts.pick?.(s), k, last)
    if (!res || (opts.whole && res.k > 0)) break
    says.push(written(res.says))
    for (const p of res.parts.filter((q) => !q.fly)) {
      stays.push(p.shape)
      left.push(valueOf(count(p.shape), res.k))
    }
    s = res.parts.find((p) => p.fly)!.shape
    k = res.k
    last = res.factor
  }
  return { says, stays, last: s, k, factor: last, left: [...left, valueOf(count(s), k)] }
}

/** Everything the sliders can pick for a shape (a sample of it where two sliders make very many), and a plain tap. */
const picksOf = (chain: ChainId, shape: Shape): (number | undefined)[] => {
  const sl = slidersOf(chain, shape)
  if (!sl) return [undefined]
  const all = (sl.x?.values ?? [0]).flatMap((x) => (sl.y?.values ?? [0]).map((y) => sl.pickOf(x, y)))
  const some = all.length > 40 ? all.filter((_, i) => i % Math.ceil(all.length / 40) === 0) : all
  return [undefined, ...new Set(some)]
}

describe('every chain', () => {
  it('says every sentence in blocks: the amounts of the shapes on the stage, never a side length (Lan, Dec 13)', () => {
    let seen = 0
    for (const chain of CHAINS) {
      const taking = chain !== 'factors' && chain !== 'powers'
      for (const start of [...startsOf(chain), ...bigStartsOf(chain)].filter((st) => count(st.shape) <= 5000)) {
        for (const first of picksOf(chain, start.shape)) {
          let [s, k, last]: [Shape, number, number | undefined] = [start.shape, 0, undefined]
          for (let i = 0; i < 60; i++) {
            const res = sneezeOf(chain, s, i === 0 ? first : undefined, k, last)
            if (!res) break
            const amount = (cells: number) => valueOf(cells, res.k)
            const whole = amount(count(res.as ?? s))
            const fly = res.parts.filter((p) => p.fly)
            const flew = amount(fly.reduce((n, p) => n + count(p.shape), 0))
            const stayed = amount(res.parts.filter((p) => !p.fly).reduce((n, p) => n + count(p.shape), 0))
            const at = `${chain} ${start.title} step ${i}: ${written(res.says)}`
            expect(fly, at).toHaveLength(1)
            if (taking) {
              // The whole shape, less what stays, is what pops out; and back again.
              expect(res.says, at).toEqual([whole, '−', stayed, '=', flew])
              expect(res.ask, at).toEqual([whole, '−', stayed, '=', '?'])
              expect(res.answer, at).toBe(flew)
              expect(res.back.says, at).toEqual([flew, '+', stayed, '=', whole])
              expect(res.back.ask, at).toEqual([flew, '+', stayed, '=', '?'])
              expect(res.back.answer, at).toBe(whole)
            } else {
              // The whole shape, shared into so many equal parts, is one part; and back again.
              const parts = res.factor!
              // (Up to twelve copies come apart; divided by more, the rest stay as one block, and every copy is still marked off.)
              const copies = res.marks ?? res.parts
              expect(copies, at).toHaveLength(parts)
              for (const p of copies) expect(amount(count(p.shape)), at).toBe(flew)
              expect(res.parts.length, at).toBe(parts <= MOST_LOOSE ? parts : 2)
              expect(stayed + flew, at).toBeCloseTo(whole, 9)
              expect(res.says, at).toEqual([whole, '÷', parts, '=', flew])
              expect(res.ask, at).toEqual([whole, '÷', parts, '=', '?'])
              expect(res.answer, at).toBe(flew)
              expect(res.back.says, at).toEqual([parts, '×', flew, '=', whole])
              expect(res.back.answer, at).toBe(whole)
            }
            // The label over each shape is its amount in blocks.
            expect(labelOf(chain, fly[0].shape, res.k), at).toEqual([flew])
            seen++
            ;[s, k, last] = [fly[0].shape, res.k, res.factor]
          }
        }
      }
    }
    expect(seen).toBeGreaterThan(1000)
  }, 60000)

  it('labels the slider in blocks: what would pop out (or, for a rectangle, the squares it would lose)', () => {
    for (const chain of ['corner', 'steps', 'cubes', 'rect'] as const)
      for (const start of startsOf(chain)) {
        const slider = sliderOf(chain, start.shape)
        if (!slider) continue
        slider.values.forEach((v, i) => {
          const res = sneezeOf(chain, start.shape, v)!
          const amount = (fly: boolean) => valueOf(res.parts.filter((p) => p.fly === fly).reduce((n, p) => n + count(p.shape), 0), res.k)
          expect(slider.labels[i], `${chain} ${start.title} pick ${v}`).toBe(chain === 'rect' ? `− ${fmt(amount(false))}` : fmt(amount(true)))
        })
      }
  })

  it('loses no blocks, pops out exactly one piece, and the parts tile the shape they came from', () => {
    for (const chain of CHAINS)
      for (const start of startsOf(chain)) {
        for (const pick of picksOf(chain, start.shape)) {
          const res = sneezeOf(chain, start.shape, pick)!
          expect(res, `${chain} ${start.title}`).not.toBeNull()
          const whole = res.as ?? start.shape
          expect(res.parts.filter((p) => p.fly)).toHaveLength(1)
          expect(res.parts[res.parts.length - 1].fly).toBe(true)
          expect(res.parts.reduce((a, p) => a + count(p.shape), 0)).toBe(count(start.shape))
          expect(res.k).toBe(0)
          // Every cell of the whole is covered once.
          const seen = new Set<string>()
          for (const p of res.parts) p.shape.forEach((h, i) => Array.from({ length: h }, (_, j) => seen.add(`${p.x + i},${p.y + j}`)))
          // (A deep shape is covered as it is seen from the front.)
          expect(seen.size).toBe(whole.reduce((x, h) => x + h, 0))
          whole.forEach((h, i) => expect(seen.has(`${i},${h - 1}`)).toBe(true))
        }
      }
  })

  it('what pops out is the same kind of thing, so it can go all the way down', () => {
    for (const chain of CHAINS)
      for (const start of startsOf(chain)) {
        const { last, k, factor, left } = run(chain, start.shape)
        expect(sneezeOf(chain, last, undefined, k, factor), `${chain} ${start.title}`).toBeNull()
        expect(k).toBeLessThanOrEqual(MAX_K)
        // Nothing is lost on the way, decimals and all.
        expect(left.reduce((a, b) => a + b, 0)).toBeCloseTo(count(start.shape), 6)
      }
  })

  it('the sentence is true, its question has its answer, and going back says the opposite', () => {
    const value = (t: (number | string)[]) => {
      const [a, op, b] = t as [number, string, number]
      return op === '−' ? a - b : op === '+' ? a + b : op === '×' ? a * b : a / b
    }
    for (const chain of CHAINS)
      for (const start of startsOf(chain))
        for (const pick of picksOf(chain, start.shape)) {
          const res = sneezeOf(chain, start.shape, pick)!
          for (const o of [res, res.back]) {
            expect(value(o.says)).toBe(o.says[4])
            expect(o.ask.slice(0, 4)).toEqual(o.says.slice(0, 4))
            expect(o.ask[4]).toBe('?')
            expect(o.answer).toBe(o.says[4])
          }
          expect(res.back.says[4]).toBe(res.says[0])
        }
  })

  it('the slider rests on what a plain tap does, and every stop on it does something different', () => {
    for (const chain of CHAINS)
      for (const start of startsOf(chain)) {
        const both = slidersOf(chain, start.shape)
        if (!both) continue
        for (const sl of [both.x, both.y]) {
          if (!sl) continue
          expect(sl.values.length).toBeGreaterThan(1)
          expect(sl.values).toContain(sl.at)
          expect(sl.labels).toHaveLength(sl.values.length)
        }
        // Where the thumbs rest is what a plain tap does, and they stand where a pick says.
        const rest = both.pickOf(both.x?.at ?? 0, both.y?.at ?? 0)
        expect(written(sneezeOf(chain, start.shape, rest)!.says), `${chain} ${start.title}`).toBe(written(sneezeOf(chain, start.shape)!.says))
        expect(both.partsOf(rest)).toEqual({ x: both.x?.at ?? both.partsOf(rest).x, y: both.y?.at ?? 0 })
        // With one slider, every stop does something different.
        const sl = both.x
        if (sl && !both.y) expect(new Set(sl.values.map((v) => written(sneezeOf(chain, start.shape, v)!.says))).size).toBe(sl.values.length)
      }
  })
})

describe('corner squares', () => {
  it('a square pops the next square down and keeps an L: the odd numbers', () => {
    const { says, stays, last } = run('corner', rect(5, 5), { whole: true })
    expect(says).toEqual(['25 − 9 = 16', '16 − 7 = 9', '9 − 5 = 4', '4 − 3 = 1'])
    expect(stays.map(count)).toEqual([9, 7, 5, 3])
    expect(stays[0]).toEqual([5, 1, 1, 1, 1])
    expect(last).toEqual([1])
    expect(written(sumOf([...stays, last].map(count))!)).toBe('25 = 9 + 7 + 5 + 3 + 1')
  })
  it('the slider picks any smaller square', () => {
    expect(sliderOf('corner', rect(5, 5))).toEqual({ values: [4, 3, 2, 1], at: 4, labels: ['16', '9', '4', '1'] })
    const res = sneezeOf('corner', rect(5, 5), 3)!
    expect(written(res.says)).toBe('25 − 16 = 9')
    expect(res.parts[0].shape).toEqual([5, 5, 2, 2, 2])
    expect(res.parts[1]).toEqual({ shape: rect(3, 3), x: 2, y: 2, fly: true })
    expect(written(res.back.says)).toBe('9 + 16 = 25')
  })
  it('an L cannot sneeze', () => {
    expect(sneezeOf('corner', [5, 1, 1, 1, 1])).toBeNull()
    expect(sneezeOf('corner', rect(2, 3))).toBeNull()
  })
  it('below one it goes on in hundredths, as Sneeze² does, to a ten-thousandth', () => {
    const one = sneezeOf('corner', [1])!
    expect(one.as).toEqual(rect(10, 10))
    expect(one.k).toBe(2)
    expect(written(one.says)).toBe('1 − 0.19 = 0.81')
    expect(written(one.back.says)).toBe('0.81 + 0.19 = 1')
    expect(one.fact).toBeUndefined()
    expect(sliderOf('corner', [1])?.labels.slice(0, 3)).toEqual(['0.81', '0.64', '0.49'])
    const { says, last, k } = run('corner', rect(2, 2))
    expect(says.slice(0, 3)).toEqual(['4 − 3 = 1', '1 − 0.19 = 0.81', '0.81 − 0.17 = 0.64'])
    expect(says[9]).toBe('0.04 − 0.03 = 0.01')
    expect(says[10]).toBe('0.01 − 0.0019 = 0.0081')
    expect(says.at(-1)).toBe('0.0004 − 0.0003 = 0.0001')
    expect([last, k]).toEqual([[1], 4])
    expect(sneezeOf('corner', [1], undefined, 4)).toBeNull()
  })
})

describe('step triangles', () => {
  it('a staircase pops the next one down and keeps its tallest column', () => {
    const { says, stays, last } = run('steps', stairs(5), { whole: true })
    expect(says).toEqual(['15 − 5 = 10', '10 − 4 = 6', '6 − 3 = 3', '3 − 2 = 1'])
    expect(stays).toEqual([[5], [4], [3], [2]])
    expect(last).toEqual([1])
    expect(written(sumOf([...stays, last].map(count))!)).toBe('15 = 5 + 4 + 3 + 2 + 1')
  })
  it('the slider picks any smaller staircase, and a run of columns stays', () => {
    expect(sliderOf('steps', stairs(5))?.labels).toEqual(['10', '6', '3', '1'])
    const res = sneezeOf('steps', stairs(5), 2)!
    expect(written(res.says)).toBe('15 − 12 = 3')
    expect(res.parts.map((p) => p.shape)).toEqual([[5, 4, 3], [2, 1]])
    expect(res.parts[1].x).toBe(3)
  })
  it('below one, a one is ten tenths: a staircase of four', () => {
    const one = sneezeOf('steps', [1])!
    expect(one.as).toEqual(stairs(4))
    expect(one.k).toBe(1)
    const { says, k } = run('steps', stairs(2))
    expect(says).toEqual([
      '3 − 2 = 1',
      ...['1 − 0.4 = 0.6', '0.6 − 0.3 = 0.3', '0.3 − 0.2 = 0.1'],
      ...['0.1 − 0.04 = 0.06', '0.06 − 0.03 = 0.03', '0.03 − 0.02 = 0.01'],
      ...['0.01 − 0.004 = 0.006', '0.006 − 0.003 = 0.003', '0.003 − 0.002 = 0.001'],
      ...['0.001 − 0.0004 = 0.0006', '0.0006 − 0.0003 = 0.0003', '0.0003 − 0.0002 = 0.0001'],
    ])
    expect(k).toBe(4)
  })
})

describe('corner cubes', () => {
  it('a cube is its side three times over, and what stays is the cube less the one that left', () => {
    expect(count(cube(3))).toBe(27)
    expect(count(shell(3, 2))).toBe(19)
    expect(count(shell(4, 1))).toBe(63)
    expect(isCube(cube(1))).toBe(true)
    expect(isCube(shell(3, 2))).toBe(false)
    expect(isCube(rect(3, 3))).toBe(false)
  })

  it('a cube pops the next cube down and keeps a floor and two walls', () => {
    const { says, stays, left } = run('cubes', cube(4), { whole: true })
    expect(says).toEqual(['64 − 37 = 27', '27 − 19 = 8', '8 − 7 = 1'])
    expect(stays.every((x) => x.deep && !isCube(x))).toBe(true)
    expect(written(sumOf(left)!)).toBe('64 = 37 + 19 + 7 + 1')
  })

  it('the slider picks any smaller cube', () => {
    expect(sliderOf('cubes', cube(4))!.labels).toEqual(['27', '8', '1'])
    expect(written(sneezeOf('cubes', cube(4), 2)!.says)).toBe('64 − 56 = 8')
    expect(written(sneezeOf('cubes', cube(4), 2)!.back.says)).toBe('8 + 56 = 64')
  })

  it('what stays cannot sneeze, and a flat square is not a cube', () => {
    expect(sneezeOf('cubes', shell(3, 2))).toBeNull()
    expect(sneezeOf('cubes', rect(3, 3))).toBeNull()
  })

  it('below one it goes on in thousandths, a tenth of a block across, and ends at a thousandth', () => {
    const res = sneezeOf('cubes', cube(1))!
    expect(written(res.says)).toBe('1 − 0.271 = 0.729')
    expect(res.k).toBe(3)
    expect(count(res.as!)).toBe(1000)
    expect(cellOf(res.as!, 3)).toBeCloseTo(0.1)
    expect(sliderOf('cubes', cube(1))!.labels.slice(0, 2)).toEqual(['0.729', '0.512'])
    const { last, k } = run('cubes', cube(2))
    expect(valueOf(count(last), k)).toBeCloseTo(0.001)
    expect(sneezeOf('cubes', last, undefined, k)).toBeNull()
  })

  it('is labelled by its number, a whole cube with its sides', () => {
    expect(written(labelOf('cubes', cube(3)))).toBe('27')
    expect(written(sidesOf('cubes', cube(3))!)).toBe('3 × 3 × 3')
    expect(sidesOf('cubes', shell(3, 2))).toBeNull()
    expect(sidesOf('cubes', cube(9), 3)).toBeNull()
  })
})

describe('factors and powers', () => {
  it('60 goes down by its smallest factor to a prime, which cannot sneeze', () => {
    const { says, last } = run('factors', rect(6, 10))
    expect(says).toEqual(['60 ÷ 2 = 30', '30 ÷ 2 = 15', '15 ÷ 3 = 5'])
    expect(count(last)).toBe(5)
    expect(written(trailOf([2, 2, 3], 5)!)).toBe('60 = 2 × 2 × 3 × 5')
    expect(trailOf([], 60)).toBeNull()
    expect(written(trailOf([2, 2, 2], 1)!)).toBe('8 = 2 × 2 × 2')
  })
  it('the slider offers every factor, and the shape stands as that many copies', () => {
    expect(sliderOf('factors', rect(4, 6))?.labels).toEqual(['÷ 2', '÷ 3', '÷ 4', '÷ 6', '÷ 8', '÷ 12'])
    expect(sliderOf('factors', rect(1, 7))).toBeNull()
    for (const n of [12, 24, 60, 64, 100])
      for (const f of factorsOf('factors', n)) {
        const { r, c, a, b } = arrange(n, f)
        expect(r * c * a * b).toBe(n)
        expect(a * b).toBe(f)
        const res = sneezeOf('factors', [n], f)!
        // Every copy is marked off; up to twelve come apart as pieces of their own.
        const copies = res.marks ?? res.parts
        expect(copies).toHaveLength(f)
        expect(copies.every((p) => same(p.shape, rect(r, c)))).toBe(true)
        expect(res.parts).toHaveLength(f <= MOST_LOOSE ? f : 2)
        expect(res.factor).toBe(f)
      }
    expect(arrange(100, 10)).toEqual({ r: 1, c: 10, a: 10, b: 1 })
    // 64 in two: a square again.
    const two = arrange(64, 2)
    expect([two.a * two.r, two.b * two.c]).toEqual([8, 8])
  })
  it('a shape that already stands right is left as it is', () => {
    const first = sneezeOf('factors', [24])!
    expect(first.as).toBeDefined()
    expect(sneezeOf('factors', first.as!)!.as).toBeUndefined()
  })
  it('powers go by the base, down to one', () => {
    expect(factorsOf('powers', 64)).toEqual([2, 4, 8])
    expect(factorsOf('powers', 100)).toEqual([10])
    expect(factorsOf('powers', 2)).toEqual([2])
    // A number that is no smaller number's power is its own base: into ones.
    expect(factorsOf('powers', 12)).toEqual([12])
    expect(run('powers', [16], { whole: true }).says).toEqual(['16 ÷ 2 = 8', '8 ÷ 2 = 4', '4 ÷ 2 = 2', '2 ÷ 2 = 1'])
    expect(run('powers', [100], { whole: true }).says).toEqual(['100 ÷ 10 = 10', '10 ÷ 10 = 1'])
    expect(run('powers', [64], { whole: true, pick: (s) => (count(s) > 4 ? 4 : undefined) }).says).toEqual(['64 ÷ 4 = 16', '16 ÷ 4 = 4', '4 ÷ 2 = 2', '2 ÷ 2 = 1'])
  })
  it('below one, powers go on dividing by what they were divided by', () => {
    expect(run('powers', [4]).says).toEqual(['4 ÷ 2 = 2', '2 ÷ 2 = 1', '1 ÷ 2 = 0.5', '0.5 ÷ 2 = 0.25', '0.25 ÷ 2 = 0.125', '0.125 ÷ 2 = 0.0625'])
    expect(run('powers', [100]).says).toEqual(['100 ÷ 10 = 10', '10 ÷ 10 = 1', '1 ÷ 10 = 0.1', '0.1 ÷ 10 = 0.01', '0.01 ÷ 10 = 0.001', '0.001 ÷ 10 = 0.0001'])
    expect(run('powers', [25]).says.slice(2)).toEqual(['1 ÷ 5 = 0.2', '0.2 ÷ 5 = 0.04', '0.04 ÷ 5 = 0.008', '0.008 ÷ 5 = 0.0016'])
    // Thirds never come out even: 9 ends at one, unless he picks something that does.
    expect(run('powers', [9]).says).toEqual(['9 ÷ 3 = 3', '3 ÷ 3 = 1'])
    expect(sneezeOf('powers', [1], undefined, 0, 3)).toBeNull()
    expect(sliderOf('powers', [1], 0, 3)?.at).toBe(-1)
    expect(written(sneezeOf('powers', [1], 5, 0, 3)!.says)).toBe('1 ÷ 5 = 0.2')
    expect(sliderOf('powers', [1], 0, 10)).toEqual({ values: [2, 4, 5, 8, 10], at: 10, labels: ['÷ 2', '÷ 4', '÷ 5', '÷ 8', '÷ 10'] })
    const half = sneezeOf('powers', [1], 2)!
    expect([half.as, half.k, half.parts.length]).toEqual([rect(2, 5), 1, 2])
    expect(written(half.back.says)).toBe('2 × 0.5 = 1')
    expect(written(trailOf([2, 2, 2], 0.5)!)).toBe('4 = 2 × 2 × 2 × 0.5')
  })
  it('factors do not: a prime is where they end', () => {
    expect(run('factors', [12]).says).toEqual(['12 ÷ 2 = 6', '6 ÷ 2 = 3'])
    expect(sneezeOf('factors', [3])).toBeNull()
  })
  it('only the times tables are recorded as facts', () => {
    expect(sneezeOf('factors', [12])!.fact).toEqual({ concept: '3.OA.C.7', item: '12÷2' })
    expect(sneezeOf('factors', [12])!.back.fact).toEqual({ concept: '3.OA.C.7', item: '2×6' })
    expect(sneezeOf('factors', [60])!.fact).toBeUndefined()
  })
})

describe('the biggest square', () => {
  it('5 × 8 keeps a square and pops the rest, down the Fibonacci numbers to a square', () => {
    const { says, stays, last } = run('rect', rect(5, 8))
    // Said in blocks: the whole rectangle, less the square that stays, is the rectangle that pops out.
    expect(says).toEqual(['40 − 25 = 15', '15 − 9 = 6', '6 − 4 = 2', '2 − 1 = 1'])
    expect(stays.map((s) => s.length)).toEqual([5, 3, 2, 1])
    expect(stays.every((s) => isRect(s) && s[0] === s.length)).toBe(true)
    expect(last).toEqual([1])
  })
  it('ends at the square whose side goes into both sides', () => {
    expect(run('rect', rect(8, 12)).last).toEqual(rect(4, 4))
    expect(run('rect', rect(6, 9)).last).toEqual(rect(3, 3))
    expect(run('rect', rect(3, 7)).last).toEqual(rect(1, 1))
  })
  it('the slider picks how many squares stay, never all of it', () => {
    expect(sliderOf('rect', rect(5, 8))).toBeNull()
    expect(sliderOf('rect', rect(5, 12))).toEqual({ values: [1, 2], at: 1, labels: ['− 25', '− 50'] })
    expect(sliderOf('rect', rect(4, 12))?.values).toEqual([1, 2])
    expect(written(sneezeOf('rect', rect(5, 12), 2)!.says)).toBe('60 − 50 = 10')
    expect(written(sneezeOf('rect', rect(12, 5), 2)!.says)).toBe('60 − 50 = 10')
  })
  it('the sum at the top is in blocks both ways: 55 × 89 loses its 55 × 55, and takes it back', () => {
    const res = sneezeOf('rect', rect(55, 89))!
    expect(written(res.says)).toBe('4,895 − 3,025 = 1,870')
    expect(written(res.ask)).toBe('4,895 − 3,025 = ?')
    expect(res.answer).toBe(1870)
    expect(written(res.back.says)).toBe('1,870 + 3,025 = 4,895')
    expect(written(res.back.ask)).toBe('1,870 + 3,025 = ?')
    expect(res.back.answer).toBe(4895)
    // What flies is the rectangle that is said, and what stays is the square.
    expect(res.parts.filter((p) => p.fly).reduce((n, p) => n + count(p.shape), 0)).toBe(1870)
    expect(res.parts.filter((p) => !p.fly).reduce((n, p) => n + count(p.shape), 0)).toBe(3025)
  })
  it('a few kept squares are squares of their own; many stay as one block, never a tower of loose ones', () => {
    // 5 × 12 keeping 2: two squares and the 5 × 2 that pops.
    expect(sneezeOf('rect', rect(5, 12), 2)!.parts.map((p) => p.shape)).toEqual([rect(5, 5), rect(5, 5), rect(5, 2)])
    // A column of 40 keeping 37 (Lan's tablet, Dec 13): one block of 37 stays, and the 3 pops out.
    const tall = sneezeOf('rect', rect(40, 1), 37)!
    expect(tall.parts).toEqual([
      { shape: rect(37, 1), x: 0, y: 0, fly: false },
      { shape: rect(3, 1), x: 0, y: 37, fly: true },
    ])
    expect(written(tall.says)).toBe('40 − 37 = 3')
    // And lying down: a row of 100 keeping 99.
    expect(sneezeOf('rect', rect(1, 100), 99)!.parts).toEqual([
      { shape: rect(1, 99), x: 0, y: 0, fly: false },
      { shape: rect(1, 1), x: 99, y: 0, fly: true },
    ])
    // Whatever is picked, on any start, a sneeze never makes more pieces than that.
    for (const start of [...startsOf('rect'), ...bigStartsOf('rect'), { shape: rect(10000, 1) }, { shape: rect(2, 1001) }])
      for (const pick of [undefined, 1, 2, MOST_SQUARES, MOST_SQUARES + 1, 50, 99999]) expect(sneezeOf('rect', start.shape, pick)!.parts.length).toBeLessThanOrEqual(MOST_SQUARES + 1)
  })
  it('is labelled by its sides', () => {
    expect(written(labelOf('rect', rect(5, 8)))).toBe('40')
    expect(written(sidesOf('rect', rect(5, 8))!)).toBe('5 × 8')
    expect(sidesOf('corner', rect(5, 5))).toBeNull()
    expect(written(labelOf('corner', rect(5, 5)))).toBe('25')
  })
})

describe('guesses and stars', () => {
  it('makes a decimal answer near misses in its own places', () => {
    const o = choicesFor(0.81, 2, 5)
    expect(o).toContain(0.81)
    expect(new Set(o).size).toBe(3)
    expect(o.every((x) => Number.isInteger(Math.round(x * 100 * 1e6) / 1e6))).toBe(true)
    expect(unitOf(2)).toBeCloseTo(0.1)
    expect(sumOf([0.81, 0.19])).toEqual([1, '=', 0.81, '+', 0.19])
  })
  it('offers the answer among three different numbers', () => {
    for (let a = 1; a < 40; a++)
      for (let seed = 0; seed < 12; seed++) {
        const o = optionsFor(a, seed)
        expect(o).toContain(a)
        expect(new Set(o).size).toBe(3)
        expect(o.every((x) => x >= 1)).toBe(true)
      }
  })
  it('a star takes three right guesses on more than one day', () => {
    expect(hasStar(['2026-11-12', '2026-11-12', '2026-11-12'])).toBe(false)
    expect(hasStar(['2026-11-12', '2026-11-13'])).toBe(false)
    expect(hasStar(['2026-11-12', '2026-11-12', '2026-11-13'])).toBe(true)
  })
})

describe('the stage', () => {
  beforeAll(async () => {
    await initPhysics()
  })
  const settle = (st: RoadStage, s = 8) => {
    for (let i = 0; i < s / STEP; i++) st.step()
  }
  const total = (st: RoadStage) => st.pieces.reduce((a, p) => a + valueOf(count(p.shape), p.k), 0)

  it('a whole chain lands, decimals and all, with every block, on the floor', () => {
    for (const chain of CHAINS) {
      const start = startsOf(chain)[0].shape
      const st = new RoadStage([start], spanOf(chain, start))
      let cur = st.pieces[0]
      let slowest = 0
      for (let i = 0; i < 40; i++) {
        const res = sneezeOf(chain, cur.shape, undefined, cur.k, cur.path.at(-1))
        if (!res) break
        if (res.as) cur = st.reform(cur, res.as, res.k)
        const made = st.sneeze(cur, res.parts, res.back, res.factor)
        cur = made[made.length - 1]
        // How long until it has landed (he taps fast: it must not hang in the air).
        let t = 0
        while (!cur.settled && t < 8) {
          st.step()
          t += STEP
        }
        slowest = Math.max(slowest, t)
      }
      settle(st)
      expect(slowest, `${chain} lands in time`).toBeLessThan(4)
      expect(total(st), chain).toBeCloseTo(count(start), 6)
      for (const p of st.pieces) {
        expect(p.settled, chain).toBe(true)
        expect(boxOf(p).y0, chain).toBeGreaterThan(-0.1 * cellOf(p.shape, p.k))
      }
      if (chain === 'corner' || chain === 'steps' || chain === 'powers') expect(cur.k, chain).toBe(MAX_K)
      st.free()
    }
  })

  it('a one goes back together from its hundredths', () => {
    const st = new RoadStage([rect(2, 2)], 2)
    let cur = st.pieces[0]
    for (let i = 0; i < 2; i++) {
      const res = sneezeOf('corner', cur.shape, undefined, cur.k)!
      if (res.as) cur = st.reform(cur, res.as, res.k)
      cur = st.sneeze(cur, res.parts, res.back).at(-1)!
      settle(st, 4)
    }
    expect([count(cur.shape), cur.k]).toEqual([81, 2])
    expect(boxOf(cur).x1 - boxOf(cur).x0).toBeCloseTo(0.9)
    st.grab(cur)
    const home = st.homeOf(cur)!
    st.holdAt(home.x0 + 0.5, home.y0 + 0.5)
    expect(st.overHome()).toBe(true)
    const one = st.joinBack()!
    expect([count(one.shape), one.k]).toEqual([100, 2])
    expect(total(st)).toBeCloseTo(4)
    st.free()
  })

  it('carried back where it came from, it is the whole again, and that can go back in turn', () => {
    for (const chain of CHAINS) {
      const start = startsOf(chain)[3].shape
      const st = new RoadStage([start], spanOf(chain, start))
      const first = sneezeOf(chain, start)!
      const whole1 = first.as ?? start
      let cur = first.as ? st.reform(st.pieces[0], first.as) : st.pieces[0]
      const id1 = cur.id
      cur = st.sneeze(cur, first.parts, first.back, first.factor).at(-1)!
      settle(st)
      const second = sneezeOf(chain, cur.shape)
      if (!second) continue
      const id2 = cur.id
      const whole2 = second.as ?? cur.shape
      if (second.as) cur = st.reform(cur, second.as)
      expect(cur.id).toBe(id2)
      expect(cur.from?.id).toBe(id1)
      cur = st.sneeze(cur, second.parts, second.back, second.factor).at(-1)!
      settle(st)
      // The first one out cannot go back while it is in pieces: only the last.
      expect(st.piece(id2)).toBeUndefined()
      for (const [id, whole] of [[id2, whole2], [id1, whole1]] as const) {
        expect(st.homeOf(cur), chain).not.toBeNull()
        expect(st.grab(cur)).toBe(true)
        const home = st.homeOf(cur)!
        st.holdAt(home.x0 + cur.from!.outAt.x + cur.shape.length / 2, home.y0 + cur.from!.outAt.y + 1)
        expect(st.overHome(), chain).toBe(true)
        const back = st.joinBack()!
        expect(back.id).toBe(id)
        expect(back.shape).toEqual(whole)
        settle(st, 3)
        cur = st.piece(id)!
      }
      expect(st.pieces).toHaveLength(1)
      expect(cur.from).toBeNull()
      expect(cur.path).toEqual([])
      expect(total(st)).toBe(count(start))
      st.free()
    }
  })

  it('held far from home, it is not over it', () => {
    const st = new RoadStage([rect(5, 5)], 5)
    const res = sneezeOf('corner', rect(5, 5))!
    const out = st.sneeze(st.pieces[0], res.parts, res.back).at(-1)!
    settle(st)
    st.grab(out)
    st.holdAt(out.x + 30, 10)
    expect(st.overHome()).toBe(false)
    st.release()
    settle(st)
    expect(out.settled).toBe(true)
    st.free()
  })
})

describe('bigger numbers and typed ones', () => {
  it('every big start is one of its chain, sneezes, and is found again by its key', () => {
    for (const chain of CHAINS)
      for (const s of bigStartsOf(chain)) {
        const res = sneezeOf(chain, s.shape)
        expect(res, `${chain} ${s.title}`).not.toBeNull()
        expect(same(startOf(chain, s.key).shape, s.shape)).toBe(true)
        // What it becomes is all of it.
        expect(res!.parts.reduce((n, q) => n + count(q.shape), 0)).toBe(count(res!.as ?? s.shape))
        expect(res!.parts.length).toBeLessThanOrEqual(MOST_COPIES)
      }
  })

  it('a typed number starts its chain only if it is one of the chain\'s', () => {
    expect(typedStart('corner', 1000000)!.sub).toBe('1,000 × 1,000')
    expect(typedStart('corner', 1000001)).toBeNull()
    expect(typedStart('corner', (MAX_SIDE + 1) ** 2)).toBeNull()
    expect(typedStart('steps', 5050)!.shape.length).toBe(100)
    expect(typedStart('steps', 5051)).toBeNull()
    expect(typedStart('cubes', 1728)!.sub).toBe('12 × 12 × 12')
    expect(isCube(typedStart('cubes', 10 ** 12)!.shape)).toBe(true)
    expect(typedStart('cubes', 1729)).toBeNull()
    expect(typedStart('factors', 91)!.title).toBe('91')
    expect(typedStart('factors', 97)).toBeNull()
    expect(typedStart('powers', 3 ** 12)!.title).toBe('531,441')
    expect(typedStart('powers', 12)).toBeNull()
    expect(typedStart('rect', 123, 456)!.title).toBe('123 × 456')
    expect(typedStart('rect', 7, 7)).toBeNull()
    expect(typedStart('rect', 7)).toBeNull()
  })

  it('a typed start is remembered by its key, and a rectangle saved the old way still opens', () => {
    for (const [chain, a, b] of [['corner', 1234 ** 2], ['steps', 5050], ['cubes', 1728], ['factors', 91], ['powers', 3 ** 12], ['rect', 123, 456]] as [ChainId, number, number?][]) {
      const t = typedStart(chain, a, b)!
      expect(same(startOf(chain, t.key).shape, t.shape), chain).toBe(true)
    }
    expect(startOf('rect', 508).title).toBe('5 × 8')
    expect(startOf('rect', 1321).title).toBe('13 × 21')
    expect(startOf('corner', 26).title).toBe('25')
  })

  it('offers the ones either side of a number that is not one of the chain\'s', () => {
    expect(nearStarts('corner', 1000).map((s) => s.key)).toEqual([961, 1024])
    expect(nearStarts('cubes', 2000).map((s) => s.key)).toEqual([1728, 2197])
    expect(nearStarts('steps', 100).map((s) => s.key)).toEqual([91, 105])
    expect(nearStarts('factors', 97).map((s) => s.key)).toEqual([96, 98])
    expect(nearStarts('powers', 1000001).map((s) => s.key)).toEqual([1000000, 1048576])
    expect(nearStarts('powers', 30).map((s) => s.key)).toEqual([27, 32])
  })

  it('finds divisors and bases without counting all the way up', () => {
    expect(divisors(36)).toEqual([1, 2, 3, 4, 6, 9, 12, 18, 36])
    expect(divisors(10 ** 9).length).toBe(100)
    expect(basesOf(64)).toEqual([2, 4, 8, 64])
    expect(basesOf(10 ** 9)).toEqual([10, 1000, 10 ** 9])
    expect(factorsOf('powers', 10 ** 9)).toEqual([10])
    expect(factorsOf('factors', 10000).every((d) => d <= MOST_COPIES)).toBe(true)
  })

  it('a cube of a thousand a side and a staircase of ten thousand steps go down and back', () => {
    for (const [chain, start] of [['cubes', cube(1000)], ['steps', stairs(MAX_SIDE)], ['corner', rect(MAX_SIDE, MAX_SIDE)]] as [ChainId, Shape][]) {
      const half = Math.floor(start.length / 2)
      const res = sneezeOf(chain, start, half)!
      expect(count(res.parts[0].shape) + count(res.parts[1].shape)).toBe(count(start))
      expect(res.says[0]).toBe(count(start))
      expect(res.back.answer).toBe(count(start))
      expect(sliderOf(chain, start)!.values.length).toBe(start.length - 1)
    }
  })

  it('the stage holds a big staircase in a few boxes', () => {
    const stage = new RoadStage([stairs(5000)], 5000)
    const p = stage.pieces[0]
    expect(p.rb.numColliders()).toBeLessThanOrEqual(64)
    const res = sneezeOf('steps', p.shape, 2500)!
    const out = stage.sneeze(p, res.parts, res.back)
    for (let i = 0; i < 600; i++) stage.step()
    expect(out.every((q) => q.settled)).toBe(true)
    expect(out.every((q) => boxOf(q).y0 > -50)).toBe(true)
    stage.free()
  })
})

describe('how many pieces one sneeze makes (Lan, Dec 13: loose pieces by the dozen slowed the tablet to a crawl)', () => {
  it('10,000 ÷ 100 pops one hundred out and keeps the other ninety-nine as one block', () => {
    const start = startOf('factors', 10000).shape
    const res = sneezeOf('factors', start, 100)!
    expect(written(res.says)).toBe('10,000 ÷ 100 = 100')
    expect(written(res.back.says)).toBe('100 × 100 = 10,000')
    expect(res.parts).toHaveLength(2)
    expect(res.parts.map((p) => count(p.shape))).toEqual([9900, 100])
    expect(res.parts[1].fly).toBe(true)
    expect(res.marks).toHaveLength(100)
    // What stays and what flies tile the whole exactly: no cell twice, none missing.
    const whole = res.as ?? start
    const cells = new Set<string>()
    for (const p of res.parts) p.shape.forEach((h, i) => { for (let y = 0; y < h; y++) cells.add(`${p.x + i},${p.y + y}`) })
    expect(cells.size).toBe(10000)
    whole.forEach((h, i) => { for (let y = 0; y < h; y++) expect(cells.has(`${i},${y}`)).toBe(true) })
  })
  it('up to twelve copies still come apart, so the times tables show their rows', () => {
    expect(sneezeOf('factors', startOf('factors', 144).shape, 12)!.parts).toHaveLength(12)
    expect(sneezeOf('factors', startOf('factors', 144).shape, 12)!.marks).toBeUndefined()
    expect(sneezeOf('factors', startOf('factors', 144).shape, 16)!.parts).toHaveLength(2)
    expect(sneezeOf('powers', startOf('powers', 10000).shape, 100)!.parts).toHaveLength(2)
  })
  it('no chain, from any of its starts and with any pick, makes more than a dozen pieces at once', () => {
    for (const chain of CHAINS)
      for (const start of [...startsOf(chain), ...bigStartsOf(chain)])
        for (const pick of picksOf(chain, start.shape)) expect(sneezeOf(chain, start.shape, pick)!.parts.length, `${chain} ${start.title} pick ${pick}`).toBeLessThanOrEqual(MOST_LOOSE)
  })
})

describe('add and subtract (Lan, Dec 13)', () => {
  it('a number stands in tens and ones', () => {
    expect(tens(47)).toEqual([10, 10, 10, 10, 7])
    expect(tens(20)).toEqual([10, 10])
    expect(tens(7)).toEqual([7])
    expect(written(sidesOf('sums', tens(47))!)).toBe('40 + 7')
    expect(sidesOf('sums', tens(40))).toBeNull()
  })
  it('a plain tap halves it, down to one: the doubles and near doubles', () => {
    const { says, last } = run('sums', tens(47))
    expect(says).toEqual(['47 − 24 = 23', '23 − 12 = 11', '11 − 6 = 5', '5 − 3 = 2', '2 − 1 = 1'])
    expect(last).toEqual([1])
    expect(written(sneezeOf('sums', tens(47))!.back.says)).toBe('23 + 24 = 47')
  })
  it('it stands as the two numbers it is about to be, side by side, and the right one flies', () => {
    const res = sneezeOf('sums', tens(43), 17)!
    expect(written(res.says)).toBe('43 − 26 = 17')
    expect(res.as).toEqual([10, 10, 6, 10, 7])
    expect(res.parts).toEqual([
      { shape: [10, 10, 6], x: 0, y: 0, fly: false },
      { shape: [10, 7], x: 3, y: 0, fly: true },
    ])
    // Standing that way already, it is ready: nothing more to re-form.
    expect(sneezeOf('sums', res.as!, 17)!.as).toBeUndefined()
    expect(written(sneezeOf('sums', res.as!, 17)!.says)).toBe('43 − 26 = 17')
  })
  it('two sliders pick how many pop: ones along the bottom, tens up the side; every fact to 20 can be made', () => {
    const sl = slidersOf('sums', tens(47))!
    expect(sl.x).toMatchObject({ values: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9], at: 3 })
    expect(sl.y).toMatchObject({ values: [0, 10, 20, 30, 40], at: 20, labels: ['0', '10', '20', '30', '40'] })
    expect(sl.pickOf(3, 20)).toBe(23)
    expect(sl.partsOf(23)).toEqual({ x: 3, y: 20 })
    // Never nothing, never all of it.
    expect(sl.pickOf(0, 0)).toBe(1)
    expect(sl.pickOf(9, 40)).toBe(46)
    // Ten and under: one slider.
    expect(slidersOf('sums', tens(8))).toMatchObject({ x: { values: [1, 2, 3, 4, 5, 6, 7], at: 4 }, y: null })
    for (let n = 2; n <= 20; n++) {
      const s = slidersOf('sums', tens(n))!
      const outs = new Set((s.x?.values ?? [0]).flatMap((x) => (s.y?.values ?? [0]).map((y) => s.pickOf(x, y))))
      for (let out = 1; out < n; out++) expect(outs.has(out), `${n} − ${n - out}`).toBe(true)
    }
    // A big number is picked in tens and hundreds.
    expect(slidersOf('sums', tens(500))).toMatchObject({ x: { values: [0, 10, 20, 30, 40, 50, 60, 70, 80, 90] }, y: { values: [0, 100, 200, 300, 400] } })
  })
  it('the facts to 20 go in the progress log, both ways', () => {
    const res = sneezeOf('sums', tens(13), 5)!
    expect(res.fact).toEqual({ concept: '2.OA.B.2', item: '13−8' })
    expect(res.back.fact).toEqual({ concept: '2.OA.B.2', item: '5+8' })
    expect(sneezeOf('sums', tens(47))!.fact).toBeUndefined()
  })
  it('any number from 2 to 1,000 can be typed', () => {
    expect(typedStart('sums', 365)!.shape).toEqual(tens(365))
    expect(typedStart('sums', 1)).toBeNull()
    expect(typedStart('sums', 1001)).toBeNull()
    expect(startOf('sums', 365).title).toBe('365')
  })
})

describe('times and divide (Lan, Dec 13)', () => {
  it('a plain tap takes off a row: down the times table of its columns', () => {
    const { says, last } = run('table', rect(10, 7))
    // Said as what the sneeze did, in blocks: a row of 7 stays, and the rest pops out.
    expect(says.slice(0, 4)).toEqual(['70 − 7 = 63', '63 − 7 = 56', '56 − 7 = 49', '49 − 7 = 42'])
    expect(says[8]).toBe('14 − 7 = 7')
    // A single row goes on by a block less.
    expect(says[9]).toBe('7 − 1 = 6')
    expect(last).toEqual([1])
    // Each one that pops out is labelled with its times fact: 9 × 7 over 63.
    const first = sneezeOf('table', rect(10, 7))!.parts.find((p) => p.fly)!.shape
    expect(written(sidesOf('table', first)!)).toBe('9 × 7')
    expect(written(labelOf('table', first))).toBe('63')
  })
  it('two sliders pick the rectangle that pops from the corner: columns along the bottom, rows up the side', () => {
    const sl = slidersOf('table', rect(12, 12))!
    expect(sl.x).toMatchObject({ values: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12], at: 12 })
    expect(sl.y).toMatchObject({ values: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12], at: 11 })
    const res = sneezeOf('table', rect(12, 12), sl.pickOf(8, 7))!
    // The sentence is the operation, in blocks; the rectangle that pops out is the 7 × 8.
    expect(written(res.says)).toBe('144 − 88 = 56')
    expect(written(res.ask)).toBe('144 − 88 = ?')
    expect(written(res.back.says)).toBe('56 + 88 = 144')
    expect(res.parts[1]).toEqual({ shape: rect(7, 8), x: 4, y: 5, fly: true })
    // What stays is an L of the rest: 144 − 56.
    expect(count(res.parts[0].shape)).toBe(88)
    expect(res.parts[0].shape).toEqual([...rect(12, 4), ...rect(5, 8)])
    // Every fact of the table can be made from a 12 × 12, but never the whole of it.
    const facts = new Set(sl.x!.values.flatMap((x) => sl.y!.values.map((y) => written(sidesOf('table', sneezeOf('table', rect(12, 12), sl.pickOf(x, y))!.parts[1].shape)!))))
    for (let j = 1; j <= 12; j++) for (let i = 1; i <= 12; i++) expect(facts.has(`${j} × ${i}`)).toBe(j < 12 || i < 12)
    expect(sl.partsOf(sl.pickOf(12, 12))).toEqual({ x: 12, y: 11 })
  })
  it('full rows leave a rectangle, full columns too', () => {
    expect(sneezeOf('table', rect(5, 4), pairOf(2, 4))!.parts).toEqual([
      { shape: rect(3, 4), x: 0, y: 0, fly: false },
      { shape: rect(2, 4), x: 0, y: 3, fly: true },
    ])
    expect(sneezeOf('table', rect(5, 4), pairOf(5, 1))!.parts).toEqual([
      { shape: rect(5, 3), x: 0, y: 0, fly: false },
      { shape: rect(5, 1), x: 3, y: 0, fly: true },
    ])
    expect(sneezeOf('table', [1])).toBeNull()
    expect(sneezeOf('table', [5, 1, 1])).toBeNull()
  })
  it('is labelled by its sides, and any two numbers can be typed, a square too', () => {
    expect(written(sidesOf('table', rect(7, 8))!)).toBe('7 × 8')
    expect(typedStart('table', 12, 12)!.title).toBe('12 × 12')
    expect(typedStart('table', 1, 1)).toBeNull()
    expect(typedStart('table', 7)).toBeNull()
    expect(startOf('table', pairOf(30, 30)).shape).toEqual(rect(30, 30))
  })
})

describe('Complete Sneeze number pages', () => {
  it('lists every splittable side, including 13³ and 18³ and the last partial page', () => {
    const sides = Array.from({ length: 9999 }, (_, i) => i + 2)
    const keys = sequenceKeys('cubes')
    expect(keys).toEqual(sides.map(k => k ** 3))
    expect(sequenceKeys('corner')).toEqual(sides.map(k => k * k))
    expect(sequenceKeys('steps')).toEqual(sides.map(k => k * (k + 1) / 2))
    const first = startPage('cubes', keys, 0)
    expect(first.starts.map(s => s.key)).toEqual(keys.slice(0, 20))
    expect(first.starts[11].title).toBe('2,197')
    expect(first.starts[16].title).toBe('5,832')
    expect(startPage('cubes', keys, 1).starts[0].key).toBe(22 ** 3)
    const last = startPage('cubes', keys, pageContaining(keys, 1e12))
    expect(last.starts.map(s => s.key)).toEqual(keys.slice(-19))
    expect(last.starts.at(-1)?.title).toBe('1,000,000,000,000')
  })
  it('offers all sums, composites and distinct valid powers in order', () => {
    expect(sequenceKeys('sums')).toEqual(Array.from({ length: 999 }, (_, i) => i + 2))
    const composites = sequenceKeys('factors')
    expect(composites).toHaveLength(8770)
    expect(composites.slice(0, 7)).toEqual([4, 6, 8, 9, 10, 12, 14])
    expect(composites.at(-1)).toBe(10000)
    const powers = sequenceKeys('powers')
    expect(powers.slice(0, 9)).toEqual([4, 8, 9, 16, 25, 27, 32, 36, 49])
    expect(powers.at(-1)).toBe(1e9)
    expect(powers.every((n, i) => (!i || n > powers[i - 1]) && typedStart('powers', n)?.key === n)).toBe(true)
    expect(startPage('table', [], 0).starts).toEqual([])
  })
})
