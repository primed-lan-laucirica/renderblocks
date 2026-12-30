import { expect, it } from 'vitest'
import { unit } from './math'
import { compareSegments, slide, trackStart, trackY } from './segments'

it('lets each line move to any whole length without changing its neighbors', () => {
  const initial = [5, 9, 12]
  for (let i = 0; i < 3; i++) {
    const start = { x: trackStart + unit*initial[i], y: trackY(i) }
    for (let n = 1; n <= 14; n++) {
      const expected = initial.slice()
      expected[i] = n
      expect(slide(initial, start, trackStart + unit*n)).toEqual(expected)
    }
    expect(slide(initial, start, -100)[i]).toBe(1)
    expect(slide(initial, start, 500)[i]).toBe(14)
  }
  expect(slide(initial, {x:120,y:trackY(0)+56}, 260)).toBe(initial)
  expect(initial).toEqual([5,9,12])
})

it('keeps CD and EF equal after AB leaves a three-way match', () => {
  const matches = (values: number[]) => compareSegments(values).filter(p => p.equal).map(p => [p.a,p.b])
  expect(matches([5,9,12])).toEqual([])
  expect(matches([9,9,12])).toEqual([[0,1]])
  expect(matches([9,4,9])).toEqual([[0,2]])
  expect(matches([9,9,9])).toEqual([[0,1],[0,2],[1,2]])
  expect(matches([4,9,9])).toEqual([[1,2]])
})
