import { useLayoutEffect, useRef, type CSSProperties } from 'react'
import { Picture } from './Picture'
import { pictures } from './pictures'
import { atom, elements, families } from './elements'

export function AtomIcon() {
  return <svg className="pt-logo" viewBox="0 0 70 70" fill="none" aria-hidden="true">
    {[0,60,120].map(n=><ellipse key={n} cx="35" cy="35" rx="32" ry="12"
      transform={'rotate('+n+' 35 35)'} stroke="#6aece8" strokeWidth="3.4"/>)}
    <circle cx="35" cy="35" r="8" fill="#ff8163"/>
    <circle cx="3.6" cy="34" r="3.5" fill="white"/>
    <circle cx="51" cy="62" r="4" fill="#ffd36a"/>
    <circle cx="50" cy="8" r="3.8" fill="white"/>
  </svg>
}

export function Back({go,label}:{go:()=>void,label?:string}) {
  return <button className="pt-tools" aria-label={label??'Back'} onClick={go}>
    <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
      <path d="M20 12H4m7 7-7-7 7-7"/>
    </svg>{label && <span>{label}</span>}
  </button>
}

type Props={ z:number, visited:number[], play:(z:number)=>void, exit:()=>void, large:boolean, zoom:(b:boolean)=>void }
export function Chart({z,visited,play,exit,large,zoom}:Props) {
  const scroll=useRef<HTMLDivElement>(null)
  const selected=atom(z)

  useLayoutEffect(()=>{
    const el=scroll.current!
    const item=el.querySelector<HTMLElement>('[aria-current="true"]')!
    const focus=()=>{
      el.scrollLeft=item.offsetLeft-(el.clientWidth-item.offsetWidth)/2
      el.scrollTop=item.offsetTop-(el.clientHeight-item.offsetHeight)/2
    }
    focus()
    const watch=new ResizeObserver(focus)
    watch.observe(el)
    return ()=>watch.disconnect()
  },[large,z])

  const resume=<button className="pt-resume" aria-label={(visited.length?'Resume ':'Start ')+selected.name} onClick={()=>play(z)}>
    <div className="pt-sample" style={{'--family':selected.color} as CSSProperties}>
      <b className="pt-z">{z}</b><strong>{selected.symbol}</strong>
    </div>
    <div><span>{selected.name}</span><small>{selected.family}</small></div>
    <b>{visited.length?'Play':'Start'} <svg viewBox="0 0 10 12" width=".71em" fill="currentColor" aria-hidden="true"><path d="M1 1v10l8-5Z"/></svg></b>
  </button>
  return <main className="pt pt-chart">
    <header className="pt-bar">
      <Back go={exit}/>
      <h1><AtomIcon/>Periodic</h1>
      <div className="pt-seen" aria-label={visited.length+' elements explored'}><b>★</b> {visited.length} / 118</div>
      <button className="pt-tools pt-zoom" aria-label="Zoom" aria-pressed={large} onClick={()=>zoom(!large)}>
        <span>{large?'Fit':'Pictures'}</span>
        <svg width="25" height="25" viewBox="0 0 25 25" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" aria-hidden="true">
          <circle cx="10.3" cy="10.3" r="8"/><path d="m16 16 6 6M6.5 10h7.6"/>{!large && <path d="M10.3 6.2v7.6"/>}
        </svg>
      </button>
    </header>
    <div className="pt-compact-start">{resume}</div>
    <div className="pt-map" ref={scroll} data-large={large}>
      <div className="pt-grid">
        {Array.from({length:18},(_,i)=><span key={i} style={{gridColumn:i+2,gridRow:1}}>{i+1}</span>)}
        {Array.from({length:7},(_,i)=><span key={i} style={{gridColumn:1,gridRow:i+2}}>{i+1}</span>)}
        <div className="pt-wide-start">{resume}</div>
        {large && <div className="pt-guide">
          <strong>Reading a tile</strong>
          <span><b>1</b> Atomic number</span>
          <span><b>H</b> Chemical symbol</span>
          <span><b>1.0080</b> Atomic weight</span>
          <span><b>[294]</b> Mass number of one isotope</span>
        </div>}
        {elements.map(el=><button key={el.z} className="pt-cell" aria-current={el.z===z}
          aria-label={el.z+' '+el.symbol+' '+el.name} data-z={el.z} onClick={()=>play(el.z)}
          style={{'--family':el.color,gridColumn:el.column+1,gridRow:el.row+1} as CSSProperties}>
          <div className="pt-pair">
            <b className="pt-z">{el.z}</b>
            <strong>{el.symbol}</strong>
          </div>
          {visited.includes(el.z) && <i aria-hidden="true">★</i>}
          <span>{el.name}</span>
          {large && <>
            <em>{el.weight??'['+el.mass+']'}</em>
            <Picture z={el.z}/>
            <b className="pt-caption">{pictures[el.symbol][0]}</b>
          </>}
        </button>)}
        {[6,7].map(p=><div className="pt-series" key={p} style={{gridColumn:4,gridRow:p+1,color:p===6?families.Lanthanide:families.Actinide}}>
          {p===6?'57–71':'89–103'}<b>↓</b>
        </div>)}
        {['Lanthanides','Actinides'].map((word,i)=><strong key={word}
          style={{gridColumn:'2 / 5',gridRow:i+9,color:i?families.Actinide:families.Lanthanide}}>{word}</strong>)}
      </div>
    </div>
    <div className="pt-key">
      {Object.entries(families).map(([title,color])=><span key={title}><i style={{background:color}}/>{title}</span>)}
    </div>
  </main>
}
