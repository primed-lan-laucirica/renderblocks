import { expect,it } from 'vitest'
import { atom,elements } from './elements'
import { choices,halfLife,journey,neutrons,quantity } from './experiment'
import { isotopeData } from './isotopeData'
import { arrayLayout,nucleus } from './model'

const add=(size:number)=>({unit:'neutrons',size} as const)

it('changes the mass number and leaves element, charge and atomic weight alone',()=>{
  const carbon=atom(6)
  const next=journey(carbon,add(1)).at(1)!
  expect(next).toEqual({...carbon,mass:13})
  expect(neutrons(next)).toBe(7)
  expect(halfLife(next)).toBe('Stable')
  expect(halfLife(journey(next,add(1)).at(1)!)).toBe('5700 yr')
  expect(carbon.mass).toBe(12)
  const h=journey(atom(1),add(1)).at(1)!
  expect(quantity(journey(h,add(1)).at(-1)!,'neutrons')).toBe(0)
  expect(journey(atom(1),add(1)).at(-1)).toBeUndefined()
  expect(choices(atom(118),'neutrons')).toEqual([])
})

it('respects missing lifetimes and allows exact jumps across gaps',()=>{
  const c20=journey(atom(6),add(8)).at(1)!
  expect(halfLife(c20)).toBe('16.3 ms')
  expect(journey(c20,add(1)).high).toBe(0)
  expect(journey(c20,add(1)).at(1)).toBeUndefined()
  expect(journey(c20,add(2)).at(1)?.mass).toBe(22)
  expect(choices(atom(6),'neutrons')).not.toContain(9)
  expect(choices(atom(6),'neutrons')).toContain(10)
})

it('keeps every one of the limited isotope steps reversible, starting at all listed nuclei',()=>{
  let seen=0
  expect(isotopeData).toHaveLength(elements.length)
  for(const el of elements) {
    expect(halfLife(el)).toBeTruthy()
    const [first,...values]=isotopeData[el.z-1]
    for(const [i,life] of values.entries()) {
      if(!life) continue
      const sample={...el,mass:first+i}
      seen++
      const p=sample.z,n=neutrons(sample)
      const core=nucleus(sample)
      if(core.p.length!==p || core.n.length!==n) throw Error('Nucleons missing')
      const options=choices(sample,'neutrons')
      if(!options.length && values.length>1) throw Error('Stranded nucleus')
      for (const size of options) {
        const path=journey(sample,add(size))
        if(!path.low && !path.high) throw Error('No available direction')
        for (const d of [-1,1]) {
          const target=path.at(d)
          if(!target) continue
          if(!halfLife(target) || target.z!==p || target.shells!==sample.shells ||
              neutrons(target)!==n+d*size || journey(target,add(size)).at(-d)?.mass!==sample.mass) {
            throw Error('Invalid isotope step from '+el.symbol+'-'+sample.mass)
          }
        }
      }
      const layout=arrayLayout(p,n)
      const points=new Set<string>()
      for(let j=0;j<sample.mass;j++) {
        const {x,y,r}=layout(j<p?j:j-p,j>=p)
        if(Math.abs(x)+r>1 || Math.abs(y)+r>1) throw Error('Particle outside stage')
        points.add(x+'/'+y)
      }
      if(points.size!==sample.mass) throw Error('Overlapping particles')
    }
  }
  expect(seen).toBe(3205)
})
