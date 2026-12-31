import type { Atom } from './elements'
import { halfLife, neutrons, quantity, type Jump } from './experiment'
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

type IdentityProps={el:Atom,mass:()=>void,net:()=>void}
export function Identity({el,mass,net}:IdentityProps) {
  return <div className="pt-result pt-identity">
    <button aria-label="Read mass equation" onClick={mass}>
      Mass number
      <div className="pt-math"><b>{el.z}</b> + <b>{neutrons(el)}</b> = <strong key={el.mass}>{el.mass}</strong></div>
    </button>
    <button className="pt-charge" aria-label="Read charge equation" onClick={net}>
      Net charge
      <div className="pt-math"><b>{el.z}</b> − <b>{el.electrons}</b> = <strong key={el.z}>{signed(charge(el))}</strong></div>
    </button>
  </div>
}

// Use the actual endpoints of this flight. Even a single row can be +8,
// +18 or +32, and the next queued step may already have changed the slider.
export function FlightEquation({jump,landed}:{jump:Jump,landed:boolean}) {
  const {from,to,step:{unit}}=jump
  const a=quantity(from,unit), b=quantity(to,unit)
  const name=unit==='electrons'?'Electrons':unit==='neutrons'?'Neutrons':unit==='protons'?'Protons':'Atomic number'
  const symbol=(el:Atom)=>unit==='neutrons'?el.symbol+'-'+el.mass:unit==='electrons'?ionSymbol(el):el.symbol
  const op=b>a?'+':'−'
  return <div className="pt-flight" data-landed={landed}>
    <small>{name} · {symbol(from)} → {symbol(to)}</small>
    <div role="math" aria-label={name+' '+a+' '+op+' '+Math.abs(b-a)+' = '+b}>
      <b>{a}</b><b className={b>a?'pt-plus':'pt-minus'}>{op} {Math.abs(b-a)}</b> = <strong>{b}</strong>
    </div>
  </div>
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

export type View='Nucleus'|'Line up'|'Shells'|'Pairs'
type LabProps={leave:()=>void,view:View,choose:(v:View)=>void,proton:boolean,electron:boolean,diagram:boolean,el:Atom}
export function LabTools({leave,view,choose,proton,electron,diagram,el}:LabProps) {
  const views:View[]=electron?['Shells','Pairs']:proton?['Nucleus','Line up','Pairs']:['Nucleus','Line up']
  return <div className="pt-footrow pt-labtools">
    <button className="pt-leave" aria-label="Back to elements" onClick={leave}>← Elements</button>
    <div className="pt-modes" role="group" aria-label={electron?'Charge view':'Nucleus view'}>
      {views.map(name=><button key={name} aria-pressed={name===view} disabled={name==='Shells' && !diagram}
        onClick={()=>choose(name)}>{name}</button>)}
    </div>
    {electron && view==='Shells' && <div className="pt-shells" aria-label="Electron shells">
      {el.shells.length?el.shells.map((count,i)=><b key={i}>{count}</b>):<span>No electrons</span>}
    </div>}
  </div>
}
