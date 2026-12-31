import { expect, it } from 'vitest'
import { digits, groups, maxParts, movingPiece, spokenParts, units } from './fractions'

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
    for(let n=-maxParts(d);n<=maxParts(d);n++) {
      const {full,pieces}=groups(n,d)
      expect(full*d+pieces).toBe(Math.abs(n))
      expect(pieces).toBeGreaterThanOrEqual(n ? 1 : 0)
      expect(pieces).toBeLessThanOrEqual(d)
      for(const factor of [1,100]) {
        const {prefix,repeat}=digits(n*factor,d)
        expect(Number(prefix+repeat.repeat(16))).toBeCloseTo(n*factor/d,10)
      }
    }
  }
})

it('assigns the minus sign to the whole value, including small repeating numbers',()=>{
  expect(digits(-1,12)).toEqual({prefix:'-0.08',repeat:'3'})
  expect(digits(-500,3)).toEqual({prefix:'-166.',repeat:'6'})
  expect(digits(-1,2)).toEqual({prefix:'-0.5',repeat:''})
  expect(groups(-5,3)).toEqual({full:1,pieces:2})
})

it('joins the extra piece on the side farther from zero in both directions',()=>{
  for(const lower of [-4,-3,-1,0,1,3]) {
    expect(movingPiece(lower,0)).toEqual({value:lower,join:1})
    expect(movingPiece(lower,1)).toEqual({value:lower+1,join:1})
  }
  expect(movingPiece(-1,.25)).toEqual({value:-1,join:.75})
  expect(movingPiece(0,.25)).toEqual({value:1,join:.25})
})

it('speaks mixed numbers, preserving the selected unit and a single sign',()=>{
  expect(spokenParts(5,3,'classic')).toEqual(['one','and','two','thirds'])
  expect(spokenParts(-5,3,'quick')).toEqual(['fractions/minus','fractions/one','fractions/and','fractions/2of3'])
  expect(spokenParts(-3,2,'classic')).toEqual(['minus','one','and','one','half'])
  expect(spokenParts(1,3,'quick')).toEqual(['fractions/1of3'])
  expect(spokenParts(2,4,'classic')).toEqual(['two','fourths'])
  expect(spokenParts(0,12,'quick')).toEqual(['fractions/zero'])
  expect(spokenParts(6,3,'classic')).toEqual(['two'])
  expect(spokenParts(-12,1,'quick')).toEqual(['fractions/minus','fractions/twelve'])
  expect(spokenParts(143,12,'classic')).toEqual(['eleven','and','eleven','twelfths'])
})
