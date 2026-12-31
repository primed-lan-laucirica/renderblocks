import { expect,it } from 'vitest'
import { atom,elements } from './elements'
import { biggestStep,trail,track } from './steps'

it('uses the selected stride without ever truncating or wrapping it',()=>{
  const path=trail(3,{unit:'elements',size:8})
  expect(path.at(0)).toBe(3)
  expect(path.at(1)).toBe(11)
  expect(path.at(2)).toBe(19)
  expect(path.at(-1)).toBeUndefined()
  expect(trail(115,{unit:'elements',size:8}).at(1)).toBeUndefined()
  expect(biggestStep(1,'elements')).toBe(117)
  expect(biggestStep(60,'elements')).toBe(59)
})

it('a row depends on position and direction',()=>{
  const path=trail(19,{unit:'rows',size:1})
  expect([path.at(-1),path.at(0),path.at(1)]).toEqual([11,19,37])
  expect(trail(37,{unit:'rows',size:2}).at(1)).toBe(87)
  expect(track(2,'rows')).toEqual([2,10,18,36,54,86,118])
  expect(track(21,'rows')).toEqual([21,39])
  expect(track(58,'rows')).toEqual([58,90])
  expect(track(103,'rows')).toEqual([71,103])
})

it('offers a valid reversible direction for every available step',()=>{
  for(const {z} of elements) for(const unit of ['elements','rows'] as const) {
    const max=biggestStep(z,unit)
    for(let size=1;size<=max;size++) {
      const stride={unit,size}
      const path=trail(z,stride)
      if(!path.at(1) && !path.at(-1)) throw Error('Unusable step at '+z)
      for(const dir of [-1,1]) {
        const next=path.at(dir)
        if(!next) continue
        if(unit==='elements' && next-z!==dir*size) throw Error('Partial jump')
        if(unit==='rows' && atom(next).period-atom(z).period!==dir*size) throw Error('Wrong row')
        if(biggestStep(next,unit)<size || trail(next,stride).at(-dir)!==z) throw Error('Lost inverse')
      }
    }
  }
})
