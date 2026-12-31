import type { Atom } from './elements'
import { halfLife, neutrons } from './experiment'
import { charge, ionSymbol, signed } from './ions'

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

export function Charge({el,read}:{el:Atom,read:()=>void}) {
  const q=charge(el)
  const kind=q>0?'Positive':q<0?'Negative':'Neutral'
  return <button className="pt-result pt-charge" aria-label="Read charge equation" data-charge={q} onClick={read}>
    <span>Net charge</span>
    <div className="pt-math">
      <b>{el.z}</b> − <b>{el.electrons}</b> =
      <strong key={q}>{signed(q)}</strong>
    </div>
    <div className="pt-life">
      <b>{ionSymbol(el)}</b>
      <small>{kind}</small>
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

type LabProps={leave:()=>void,spread:boolean,toggle:()=>void,electron:boolean,diagram:boolean,el:Atom}
export function LabTools({leave,spread,toggle,electron,diagram,el}:LabProps) {
  return <div className="pt-footrow pt-labtools">
    <button className="pt-leave" aria-label="Back to elements" onClick={leave}>← Elements</button>
    <div className="pt-modes" role="group" aria-label={electron?'Charge view':'Nucleus view'}>
      <button aria-pressed={!spread} disabled={!diagram} onClick={()=>{if(spread) toggle()}}>
        {electron?'Shells':'Nucleus'}
      </button>
      <button aria-pressed={spread} onClick={()=>{if(!spread) toggle()}}>
        {electron?'Pairs':'Line up'}
      </button>
    </div>
    {electron && !spread && <div className="pt-shells" aria-label="Electron shells">
      {el.shells.length?el.shells.map((count,i)=><b key={i}>{count}</b>):<span>No electrons</span>}
    </div>}
  </div>
}
