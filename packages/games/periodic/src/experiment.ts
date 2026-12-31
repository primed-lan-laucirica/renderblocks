import { atom, type Atom } from './elements'
import { isotopeData } from './isotopeData'
import { ionSymbol, maxElectrons, withElectrons } from './ions'
import { biggestStep, trail, unitName, type Step } from './steps'

export type Experiment = Step | {unit:'neutrons',size:number} | {unit:'electrons',size:number}
export type Mode = Experiment['unit']
export type Jump = {from:Atom,to:Atom,step:Experiment,dir:1|-1,wind:number}

export const neutrons=(el:Atom)=>el.mass-el.z

// Indexed by mass number, not by position among known isotopes. A missing
// value must never turn "add 1 neutron" into a jump by 2.
const lifetimes=isotopeData.map(([first,...entries])=>{
  const byMass=new Map<number,string>()
  entries.forEach((value,i)=>{if(value) byMass.set(first+i,value)})
  return byMass
})
export const halfLife=(el:Atom)=>lifetimes[el.z-1].get(el.mass)

export function choices(el:Atom,mode:Mode) {
  if(mode==='neutrons') {
    const deltas=Array.from(lifetimes[el.z-1].keys(),a=>Math.abs(a-el.mass))
    return Array.from(new Set(deltas)).filter(n=>n>0).sort((a,b)=>a-b)
  }
  const limit=mode==='electrons'?Math.max(el.electrons,maxElectrons(el)-el.electrons):biggestStep(el.z,mode)
  return Array.from({length:limit},(_,i)=>i+1)
}

export function amountLabel(step:Experiment) {
  if(step.unit==='neutrons') return step.size===1?'neutron':'neutrons'
  if(step.unit==='electrons') return step.size===1?'electron':'electrons'
  return unitName(step)
}

export function quantity(el:Atom,mode:Mode) {
  if(mode==='electrons') return el.electrons
  return mode==='neutrons'?neutrons(el):el.z
}

export function landmark(el:Atom,mode:Mode) {
  if(mode==='electrons') return ionSymbol(el)
  return mode==='neutrons'?el.symbol+'-'+el.mass:el.z+' '+el.symbol
}

// Only the first two platforms either side can ever enter the camera.
// Stop drawing at a gap, even if a farther platform has a valid mass.
function neighbors(at:(offset:number)=>Atom|undefined) {
  const low=at(-1)?at(-2)?-2:-1:0
  const high=at(1)?at(2)?2:1:0
  return {low,high,at}
}

export function journey(origin:Atom,step:Experiment) {
  if(step.unit==='neutrons') {
    const entries=lifetimes[origin.z-1]
    return neighbors(offset=>{
      if(!offset) return origin
      const mass=origin.mass+step.size*offset
      return entries.has(mass)?{...origin,mass}:undefined
    })
  }
  if(step.unit==='electrons') {
    return neighbors(offset=>withElectrons(origin,origin.electrons+step.size*offset))
  }
  const route=trail(origin.z,step)
  return {...route,at:(i:number):Atom|undefined=>atom(route.at(i))}
}
