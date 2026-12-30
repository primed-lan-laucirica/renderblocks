import { expect, it } from 'vitest'
import { digits, groups, maxParts, units } from './fractions'

it('keeps every recurring digit under the bar',()=>{
  expect(digits(1,3)).toEqual({prefix:'0.',repeat:'3'})
  expect(digits(1,11)).toEqual({prefix:'0.',repeat:'09'})
  expect(digits(1,12)).toEqual({prefix:'0.08',repeat:'3'})
  expect(digits(100,12)).toEqual({prefix:'8.',repeat:'3'})
  expect(digits(500,3)).toEqual({prefix:'166.',repeat:'6'})
  expect(digits(1,8)).toEqual({prefix:'0.125',repeat:''})
  expect(digits(3,3)).toEqual({prefix:'1',repeat:''})
})

it('counts past one and back to zero without losing or duplicating a piece',()=>{
  expect(groups(5,3)).toEqual({full:1,pieces:2})
  expect(groups(6,3)).toEqual({full:1,pieces:3})
  for(let d=1;d<=units.length;d++) {
    for(let n=0;n<=maxParts(d);n++) {
      const {full,pieces}=groups(n,d)
      expect(full*d+pieces).toBe(n)
      expect(pieces).toBeGreaterThanOrEqual(n ? 1 : 0)
      expect(pieces).toBeLessThanOrEqual(d)
      for(const factor of [1,100]) {
        const {prefix,repeat}=digits(n*factor,d)
        expect(Number(prefix+repeat.repeat(16))).toBeCloseTo(n*factor/d,10)
      }
    }
  }
})
