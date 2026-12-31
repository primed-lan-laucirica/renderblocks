import { atom, elements } from './elements'

export type Unit='elements'|'rows'
export type Step={ unit:Unit, size:number }

const sequence=elements.map(el=>el.z)
const columns=elements.map(el=>elements.filter(other=>
  el.group!==null ? other.group===el.group : other.group===null && other.column===el.column
).map(other=>other.z))

// The two detached rows line up with each other. They are kept separate
// from the numbered groups above them, as on the table.
export function track(z:number,unit:Unit) {
  return unit==='elements' ? sequence : columns[z-1]
}

export function biggestStep(z:number,unit:Unit) {
  const path=track(z,unit)
  const pos=path.indexOf(z)
  return Math.max(pos,path.length-pos-1)
}

// A sneeze travels exactly one platform, even when the atomic number changes
// by several places. Signed row differences are computed at each landing.
export function trail(origin:number,step:Step) {
  const path=track(origin,step.unit)
  const pos=path.indexOf(origin)
  const low=-Math.floor(pos/step.size)
  const high=Math.floor((path.length-pos-1)/step.size)
  const at=(offset:number)=>path[pos+offset*step.size]
  return {low,high,at}
}

export function unitName(step:Step) {
  const unit=step.unit==='rows'?'row':'element'
  return unit+(step.size===1?'':'s')
}

export function columnHeading(z:number) {
  const el=atom(z)
  return el.group ? 'Group '+el.group : 'Series pair'
}
