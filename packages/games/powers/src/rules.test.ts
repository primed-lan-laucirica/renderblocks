import { describe, expect, it } from 'vitest'
import { after, decimal, dimsOf, divide, fmt, formOf, levelOf, madeOf, maxE, MIN_E, options, partWay, power, same, sentence, start, stepOf, times, unitOf, written, type State } from './rules'

const go = (s: State, op: '×' | '÷', k = 1): State => {
  for (let i = 0; i < k; i++) s = stepOf(s, op)!.to
  return s
}
const shape = (s: State) => `${formOf(s)} of ${fmt(unitOf(s))}`

describe('the progression', () => {
  it('starts at n⁰, a single block', () => {
    const s = start(2)
    expect(formOf(s)).toBe('unit')
    expect(dimsOf(s)).toEqual({ cols: 1, rows: 1, deep: 1 })
    expect(fmt(power(s.n, s.e))).toBe('1')
  })

  it('grows column, square, cube, and then the cube is the block', () => {
    let s = start(2)
    const seen: string[] = []
    for (let i = 0; i < 7; i++) {
      s = go(s, '×')
      seen.push(`${written(s.n, s.e)}: ${shape(s)}`)
    }
    expect(seen).toEqual(['2¹: column of 1', '2²: square of 1', '2³: cube of 1', '2⁴: column of 8', '2⁵: square of 8', '2⁶: cube of 8', '2⁷: column of 64'])
  })

  it('a cube is built along the layers, a square along the columns, a column up the rows', () => {
    const axes = (s: State, k: number) => Array.from({ length: k }, () => {
      const p = times(s)!
      s = after(p)
      return p.map((x) => (x.kind === 'zoom' ? `zoom ${x.dir}` : `${x.kind} ${x.axis}`)).join(', ')
    })
    expect(axes(start(3), 5)).toEqual(['grow rows', 'grow cols', 'grow deep', 'zoom out, grow rows', 'grow cols'])
  })

  it('the zoom back changes what a block stands for and not the number', () => {
    const cube = go(start(3), '×', 3)
    const [zoom, grow] = times(cube)!
    expect(zoom.kind).toBe('zoom')
    expect(zoom.to.e).toBe(cube.e)
    expect(fmt(unitOf(zoom.from))).toBe('1')
    expect(fmt(unitOf(zoom.to))).toBe('27')
    expect(dimsOf(zoom.to)).toEqual({ cols: 1, rows: 1, deep: 1 })
    expect(grow.from).toEqual(zoom.to)
  })

  it('every shape is as many blocks as its number, for any n', () => {
    for (const n of [2, 3, 7, 10, 36, 100]) {
      let s = start(n)
      for (let i = 0; i < 9; i++) {
        s = go(s, '×')
        const d = dimsOf(s)
        expect(BigInt(d.cols * d.rows * d.deep) * unitOf(s).num).toBe(BigInt(n) ** BigInt(s.e))
      }
    }
  })
})

describe('÷ n undoes × n', () => {
  it('step by step, back to the single block', () => {
    for (const n of [2, 5, 10]) {
      const path: State[] = [start(n)]
      for (let i = 0; i < 8; i++) path.push(go(path[path.length - 1], '×'))
      let s = path[path.length - 1]
      for (let i = path.length - 2; i >= 0; i--) {
        s = go(s, '÷')
        // (A cube that was zoomed back from is a block again on the way down: the same number, drawn the other way.)
        expect(s.e).toBe(path[i].e)
        if (!path[i].cube) expect(s).toEqual(path[i])
      }
      expect(s).toEqual(start(n))
    }
  })

  it('from a cube the layers come away; from a block the view zooms in first', () => {
    const cube = go(start(2), '×', 3)
    expect(divide(cube)!.map((p) => p.kind)).toEqual(['shrink'])
    const column = go(cube, '×')
    const block = go(column, '÷')
    expect(formOf(block)).toBe('unit')
    expect(fmt(unitOf(block))).toBe('8')
    const down = divide(block)!
    expect(down.map((p) => p.kind)).toEqual(['zoom', 'shrink'])
    expect(formOf(down[0].to)).toBe('cube')
    expect(fmt(unitOf(down[0].to))).toBe('1')
    expect(shape(after(down))).toBe('square of 1')
  })
})

describe('below n⁰', () => {
  it('the block opens as a cube of smaller ones: a layer is 1/n, a column 1/n², a block 1/n³', () => {
    let s = start(2)
    const seen: string[] = []
    for (let i = 0; i < 6; i++) {
      s = go(s, '÷')
      seen.push(`${written(s.n, s.e)} = ${fmt(power(s.n, s.e))}: ${shape(s)}`)
    }
    expect(seen).toEqual([
      '2⁻¹ = 1/2: square of 1/8',
      '2⁻² = 1/4: column of 1/8',
      '2⁻³ = 1/8: unit of 1/8',
      '2⁻⁴ = 1/16: square of 1/64',
      '2⁻⁵ = 1/32: column of 1/64',
      '2⁻⁶ = 1/64: unit of 1/64',
    ])
  })

  it('and × n comes back up through one', () => {
    let s = go(start(3), '÷', 4)
    expect(levelOf(s)).toBe(-2)
    s = go(s, '×')
    expect(shape(s)).toBe('cube of 1/729')
    expect(fmt(power(s.n, s.e))).toBe('1/27')
    s = go(s, '×', 3)
    expect(s).toEqual({ n: 3, e: 0, cube: true })
    expect(shape(go(s, '×'))).toBe('column of 1')
  })

  it('stops at the bottom and at the top', () => {
    expect(stepOf(go(start(2), '÷', -MIN_E), '÷')).toBeNull()
    for (const n of [2, 10, 100]) {
      const top = go(start(n), '×', maxE(n))
      expect(stepOf(top, '×')).toBeNull()
      expect(power(n, top.e).num < 10n ** 36n).toBe(true)
    }
    expect(maxE(10)).toBe(35)
    expect(maxE(100)).toBe(17)
  })
})

describe('written', () => {
  it('fractions are exact for every n, with the decimal where there is one', () => {
    expect(fmt(power(3, -2))).toBe('1/9')
    expect(decimal(power(2, -3))).toEqual({ text: '0.125', exact: true })
    expect(decimal(power(10, -3))).toEqual({ text: '0.001', exact: true })
    expect(decimal(power(3, -1))).toEqual({ text: '0.3333…', exact: false })
    expect(decimal(power(7, -1))).toEqual({ text: '0.1428…', exact: false })
    expect(decimal(power(3, -9))?.exact).toBe(false)
    expect(decimal(power(2, 5))).toBeNull()
  })

  it('the sentence of a step, and what a shape is made of', () => {
    const s = go(start(2), '×', 3)
    expect(sentence(stepOf(s, '×')!.says)).toBe('8 × 2 = 16')
    expect(sentence(stepOf(s, '×')!.ask)).toBe('8 × 2 = ?')
    expect(sentence(stepOf(s, '÷')!.says)).toBe('8 ÷ 2 = 4')
    expect(sentence(stepOf(start(2), '÷')!.says)).toBe('1 ÷ 2 = 1/2')
    expect(sentence(stepOf(go(start(10), '×', 5), '×')!.says)).toBe('100,000 × 10 = 1,000,000')
    expect(sentence(madeOf(s)!)).toBe('2 × 2 × 2')
    expect(sentence(madeOf(go(s, '×', 2))!)).toBe('2 × 2 × 8')
    expect(sentence(madeOf(go(start(2), '÷'))!)).toBe('2 × 2 × 1/8')
    expect(madeOf(start(2))).toBeNull()
    expect(madeOf(go(start(2), '×'))).toBeNull()
    expect(sentence(madeOf(go(start(2), '×', 4))!)).toBe('2 × 8')
  })

  it('counts the copies as they come', () => {
    const grow = times(go(start(2), '×', 3))!.at(-1)!
    expect(sentence(partWay(grow, 2))).toBe('2 × 8 = 16')
    const shrink = divide(go(start(4), '÷'))!.at(-1)!
    expect(sentence(partWay(shrink, 2))).toBe('2 × 1/16 = 1/8')
  })
})

describe('guess first', () => {
  it('offers the answer among different near misses, never the number he is on', () => {
    for (const n of [2, 3, 10, 12]) {
      let s = go(start(n), '÷', 4)
      for (let i = 0; i < 12; i++) {
        for (const op of ['×', '÷'] as const) {
          const step = stepOf(s, op)!
          const opts = options(step, s)
          expect(opts.some((o) => same(o, step.answer))).toBe(true)
          expect(opts.some((o) => same(o, power(s.n, s.e)))).toBe(false)
          expect(new Set(opts.map(fmt)).size).toBe(opts.length)
          expect(opts.length).toBeGreaterThanOrEqual(3)
        }
        s = go(s, '×')
      }
    }
  })
  it('for 8 × 2', () => {
    const s = go(start(2), '×', 3)
    expect(options(stepOf(s, '×')!, s).map(fmt)).toEqual(['10', '16', '24', '32'])
  })
})
