import { describe, it, expect } from 'vitest'
import { atom, elements, maxZ, resume } from './elements'
import { nucleus, transfers } from './model'

describe('neutral atoms',()=>{
  it('fits the 18-column table including both detached series',()=>{
    expect(maxZ).toBe(118)
    expect(new Set(elements.map(e=>e.symbol)).size).toBe(maxZ)
    expect(new Set(elements.map(e=>e.row+'/'+e.column)).size).toBe(maxZ)
    expect(Array.from({length:9},(_,i)=>elements.filter(e=>e.row===i+1).length))
      .toEqual([2,8,8,18,18,17,17,15,15])
    expect(atom(2).group).toBe(18)
    expect(atom(56).group).toBe(2)
    expect(atom(57).group).toBeNull()
    expect(atom(72).group).toBe(4)
    expect(atom(103).column).toBe(18)
    expect(atom(118).group).toBe(18)
  })
  it('distinguishes a chosen isotope from a standard weight',()=>{
    expect(atom(1)).toMatchObject({symbol:'H',mass:1,weight:'1.0080'})
    expect(atom(28)).toMatchObject({symbol:'Ni',mass:58,weight:'58.693'})
    expect(atom(43)).toMatchObject({symbol:'Tc',mass:97,weight:null})
    expect(atom(118)).toMatchObject({symbol:'Og',mass:294,state:'Unknown'})
    expect(elements.filter(e=>e.weight===null)).toHaveLength(34)
  })
  it('gives every particle a position and conserves the charge',()=>{
    for(const a of elements) {
      const core=nucleus(a)
      expect(core.p.length).toBe(a.z)
      expect(core.n.length).toBe(a.mass-a.z)
      expect(new Set([...core.p,...core.n].map(p=>[p.x,p.y,p.z].join(','))).size).toBe(a.mass)
      expect(a.shells.reduce((sum,n)=>sum+n,0)).toBe(a.z)
      for(const [i,n] of a.shells.entries()) {
        expect(n).toBeGreaterThan(0)
        expect(n).toBeLessThanOrEqual(2*(i+1)**2)
      }
    }
  })
  it('handles a closed shell and d/f block exceptions',()=>{
    expect(atom(10).shells).toEqual([2,8])
    expect(atom(11).shells).toEqual([2,8,1])
    expect(atom(19).shells).toEqual([2,8,8,1])
    expect(atom(24).shells).toEqual([2,8,13,1])
    expect(atom(46).shells).toEqual([2,8,18,18])
    expect(atom(103).shells).toEqual([2,8,18,32,32,8,3])
    expect(atom(118).shells).toEqual([2,8,18,32,32,18,8])
  })
  it('moves every electron at most once for forward and reverse changes',()=>{
    for(const a of elements.slice(1)) {
      const b=atom(a.z-1)
      for(const [src,dest] of [[a,b],[b,a]]) {
        const pairs=transfers(src,dest)
        expect(pairs.length).toBe(a.z)
        for(const k of ['from','to'] as const) {
          const slots=pairs.map(p=>p[k]).filter(Boolean)
          expect(new Set(slots.map(s=>JSON.stringify(s))).size).toBe(k==='from'?src.z:dest.z)
        }
      }
    }
    expect(transfers(atom(23),atom(24)).some(p=>p.from?.level===3 && p.to?.level===2)).toBe(true)
  })
  it('resumes an unlocked element and recovers from invalid storage',()=>{
    expect(resume('118')).toBe(118)
    for(const value of ['0','-1','1.5',null,'foo','119']) expect(resume(value)).toBe(1)
  })
})
