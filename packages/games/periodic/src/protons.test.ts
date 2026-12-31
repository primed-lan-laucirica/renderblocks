import { expect,it } from 'vitest'
import { atom,elements } from './elements'
import { choices,halfLife,journey,neutrons,protonHint } from './experiment'
import { charge,withElectrons } from './ions'
import { isotopeData } from './isotopeData'

const pStep=(size=1)=>({unit:'protons',size} as const)

it('isolates one particle at a time and composes all three changes',()=>{
  const carbon=atom(6)
  const nitrogen=journey(carbon,pStep()).at(1)!
  expect(nitrogen).toMatchObject({name:'Nitrogen',z:7,mass:13,electrons:6,shells:[2,4]})
  expect(charge(nitrogen)).toBe(1)
  const neutral=journey(nitrogen,{unit:'electrons',size:1}).at(1)!
  expect(halfLife(neutral)).toBe('9.965 min')
  expect(charge(neutral)).toBe(0)
  const stable=journey(neutral,{unit:'neutrons',size:1}).at(1)!
  expect(stable).toEqual(atom(7))
  expect(halfLife(stable)).toBe('Stable')
})

it('explains constrained states and offers an exact inverse when they open up',()=>{
  expect(choices(atom(1),'protons')).toEqual([])
  expect(protonHint(atom(1))).toContain('neutrons')
  const h2=journey(atom(1),{unit:'neutrons',size:1}).at(1)!
  expect(journey(h2,pStep()).at(1)).toMatchObject({z:2,mass:3,electrons:1})
  expect(choices(atom(118),'protons')).toEqual([])
  expect(protonHint(atom(118))).toContain('electrons')
  const ogPlus=withElectrons(atom(118),117)!
  const ts=journey(ogPlus,pStep()).at(-1)!
  expect(ts).toMatchObject({z:117,mass:293,electrons:117})
  expect(journey(ts,pStep()).at(1)).toEqual(ogPlus)
})

it('holds both other counts fixed on every offered proton step from every neutral isotope',()=>{
  for(const el of elements) {
    const [first,...lives]=isotopeData[el.z-1]
    for(const [i,life] of lives.entries()) {
      if(!life) continue
      const sample={...el,mass:first+i}
      for(const size of choices(sample,'protons')) {
        const path=journey(sample,pStep(size))
        if(!path.low && !path.high) throw Error('Empty step')
        for(const sign of [-1,1]) {
          const next=path.at(sign)
          if(!next) continue
          if(!halfLife(next) || next.z!==sample.z+size*sign || neutrons(sample)!==neutrons(next) ||
             next.electrons!==sample.electrons || charge(next)!==sign*size ||
             journey(next,pStep(size)).at(-sign)?.mass!==sample.mass) {
            throw Error('Invalid proton step from '+sample.symbol+'-'+sample.mass)
          }
        }
      }
    }
  }
})
