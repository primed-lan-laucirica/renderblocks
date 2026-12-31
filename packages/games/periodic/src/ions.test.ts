import { expect,it } from 'vitest'
import { atom,elements } from './elements'
import { choices,journey,quantity } from './experiment'
import { charge,hasShells,ionSymbol,maxElectrons,signed,withElectrons } from './ions'
import { balanceLayout,transfers } from './model'
import { positiveIons } from './ionData'

const eStep=(size=1)=>({unit:'electrons',size} as const)

it('balances charge and preserves isotope identity in either order',()=>{
  const carbon=atom(6)
  const heavy=journey(carbon,{unit:'neutrons',size:1}).at(1)!
  const plus=journey(heavy,eStep()).at(-1)!
  expect(plus).toMatchObject({z:6,mass:13,electrons:5,shells:[2,3]})
  expect(ionSymbol(plus)).toBe('C⁺')
  expect(signed(charge(plus))).toBe('+1')
  const back=journey(plus,{unit:'neutrons',size:1}).at(-1)!
  expect(back).toEqual(journey(carbon,eStep()).at(-1))
  expect(journey(back,eStep()).at(1)).toEqual(carbon)
  expect(charge(heavy)).toBe(0)
})

it('handles removal down to zero, examples in compounds, and core rearrangement',()=>{
  const sodium=journey(atom(11),eStep()).at(-1)!
  const chloride=journey(atom(17),eStep()).at(1)!
  const oxide=journey(atom(8),eStep(2)).at(1)!
  expect(sodium.shells).toEqual([2,8])
  expect(chloride.shells).toEqual([2,8,8])
  expect(ionSymbol(chloride)).toBe('Cl⁻')
  expect(ionSymbol(oxide)).toBe('O²⁻')
  expect(oxide.shells).toEqual([2,8])
  expect(signed(charge(oxide))).toBe('−2')
  expect(journey(oxide,eStep()).at(1)).toBeUndefined()
  const bare=journey(oxide,eStep(10)).at(-1)!
  expect(bare.shells).toEqual([])
  expect(quantity(bare,'electrons')).toBe(0)
  expect(ionSymbol(bare)).toBe('O⁸⁺')
  expect(charge(bare)).toBe(8)
  expect(journey(bare,eStep()).at(-1)).toBeUndefined()
  expect(journey(atom(26),eStep(2)).at(-1)?.shells).toEqual([2,8,14])
  expect(withElectrons(atom(118),117)).toMatchObject({shells:[],electrons:117})
  expect(hasShells(withElectrons(atom(118),117)!)).toBe(false)
  expect(hasShells(withElectrons(atom(118),0)!)).toBe(true)
})

it('conserves total charge, never invents shell counts, and keeps all pairs on stage',()=>{
  expect(positiveIons.flat().filter(Boolean)).toHaveLength(5911)
  for(const el of elements) {
    for(let n=0;n<=maxElectrons(el);n++) {
      const test=withElectrons(el,n)!
      if(charge(test)!==el.z-n || test.mass!==el.mass) throw Error('Incorrect charge')
      if(hasShells(test)) {
        const total=test.shells.reduce((a,b)=>a+b,0)
        if(total!==n || test.shells.some((v,i)=>v<=0 || v>2*(i+1)**2)) throw Error('Bad shell population')
        const slots=transfers(el,test)
        if(slots.filter(t=>t.to).length!==n || slots.filter(t=>t.from).length!==el.z) throw Error('Lost electrons')
      }
      const pos=balanceLayout(el.z,n)
      const places=new Set<string>()
      for(let i=0;i<Math.max(el.z,n);i++) {
        const {x,y,r}=pos(i)
        if(Math.abs(x)+r>1 || Math.abs(y)+2.2*r>1) throw Error('Pair outside stage')
        places.add(x+'/'+y)
      }
      if(places.size!==Math.max(el.z,n)) throw Error('Overlapping pairs')
      const options=choices(test,'electrons')
      if(!options.length || options.at(-1)!==Math.max(n,maxElectrons(el)-n)) throw Error('Wrong slider range')
      for(const size of new Set([1,options.at(-1)!])) for(const d of [-1,1]) {
        const target=journey(test,eStep(size)).at(d)
        if(!target) continue
        if(target.electrons!==n+d*size || journey(target,eStep(size)).at(-d)?.electrons!==n) {
          throw Error('Lost inverse electron operation')
        }
      }
    }
  }
})
