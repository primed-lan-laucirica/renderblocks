import type { Atom } from './elements'
import { halfLife, neutrons } from './experiment'

export function Isotope({el,read}:{el:Atom,read:()=>void}) {
  const life=halfLife(el)
  return <button className="pt-result pt-isotope" aria-label="Read mass equation" onClick={read}>
    <span>Mass number</span>
    <div className="pt-math">
      <b>{el.z}</b> + <b>{neutrons(el)}</b> =
      <strong key={el.mass}>{el.mass}</strong>
    </div>
    <div className="pt-life" data-stable={life==='Stable'}>
      <b>{el.symbol}-{el.mass}</b>
      <small>{life==='Stable'?'Stable':<>Half-life <span>{life}</span></>}</small>
    </div>
  </button>
}

type ActionProps={dir:1|-1,current:number,destination?:number,step:(dir:1|-1)=>void}
export function Action({dir,current,destination,step}:ActionProps) {
  const name=dir===1?'Sneeze':'Sniff'
  const sign=dir===1?'+':'−'
  const valid=destination!==undefined
  return <button className={dir===1?'pt-sneeze':'pt-sniff'} aria-label={name}
    disabled={!valid} onClick={()=>step(dir)}>
    <span>{name}!</span>
    <span><b>{valid?sign+Math.abs(destination-current):'—'}</b>{valid && <> → <strong>{destination}</strong></>}</span>
  </button>
}

export function LabTools({leave,spread,toggle}:{leave:()=>void,spread:boolean,toggle:()=>void}) {
  return <div className="pt-footrow pt-labtools">
    <button className="pt-leave" aria-label="Back to elements" onClick={leave}>← Elements</button>
    <div className="pt-modes" role="group" aria-label="Nucleus view">
      <button aria-pressed={!spread} onClick={()=>{if(spread) toggle()}}>Nucleus</button>
      <button aria-pressed={spread} onClick={()=>{if(!spread) toggle()}}>Line up</button>
    </div>
  </div>
}
