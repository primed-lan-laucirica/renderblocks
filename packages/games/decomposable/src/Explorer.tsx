import { memo, useLayoutEffect, useRef, useState } from 'react'
import { collections, tabs, shapes, fmt, brief, key, valid, LIMIT, type Collection, type Shape } from './math'
import { Model } from './Stage'

export function Back({go,label}:{go:()=>void;label:string}) {
  return <button className="dc-tool dc-back" aria-label={label} onClick={go}>
    <svg viewBox="0 0 24 24" width="25" height="25" aria-hidden="true"><path d="M20 12H4m8-8-8 8 8 8" fill="none" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round"/></svg>
    {label!=='Home' && <b>{label}</b>}
  </button>
}
export function Volume({on,toggle}:{on:boolean;toggle:()=>void}) {
  return <button className="dc-tool dc-vol" onClick={toggle} aria-label="Sound" aria-pressed={on}>
    <svg width="26" height="26" viewBox="0 0 28 28" aria-hidden="true">
      <path d="M2 10h5l7-6v20l-7-6H2Z" fill="currentColor" stroke="currentColor" strokeLinejoin="round" strokeWidth="1.5"/>
      <path d={on?'M18 10q4 4 0 8m4-12q8 8 0 16':'M19 10l7 8m0-8-7 8'} fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"/>
    </svg>
  </button>
}
export function GridIcon() {
  return <svg width="21" height="21" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
    <rect x="1" y="1" width="8" height="8" rx="2"/><rect x="11" y="1" width="8" height="8" rx="2"/>
    <rect x="11" y="11" width="8" height="8" rx="2"/><rect x="1" y="11" width="8" height="8" rx="2"/>
  </svg>
}
const Card=memo(function Card({n,choose,selected,tab}:{n:number;tab:Collection;choose:(n:number)=>void;selected:boolean}) {
  const [a,b]=shapes(n,tab)
  const size=fmt(n).length
  const caption=(d:Shape)=>{
    const t=n===1?'1² = 1³':!b?'Prime':brief(d).replaceAll(' ','')
    return <span style={t.length>=8?{fontSize:68/t.length+'cqw'}:undefined}>{t}</span>
  }
  return <button className="dc-card" data-n={n} aria-label={'Explore '+n} aria-current={selected} onClick={()=>choose(n)}>
    <strong className={size>7?'dc-xl':size>5?'dc-long':''}>{fmt(n)}</strong>
    <div className="dc-samples">
      <div><Model shape={a}/>{caption(a)}</div>
      {b && <>
        <svg viewBox="0 0 24 20" aria-hidden="true"><path d="M2 6h19l-5-5m6 13H3l5 5" stroke="currentColor" strokeWidth="2.6" fill="none" strokeLinecap="round" strokeLinejoin="round"/></svg>
        <div><Model shape={b}/>{caption(b)}</div>
      </>}
    </div>
  </button>
})
const names:Record<Collection,string>={Picks:'Mix',Hundred:'1–100',Doubles:'Doubles',Squares:'Squares',Cubes:'Cubes',Both:'Square & cube'}

type ExplorerProps={
  current:number;tab:Collection;select:(t:Collection)=>void;choose:(n:number)=>void
  pad:()=>void;exit:()=>void;audio:boolean;toggle:()=>void
}
export function Explorer({current,choose,tab,select,pad,exit,audio,toggle}:ExplorerProps) {
  const grid=useRef<HTMLDivElement>(null)
  useLayoutEffect(()=>{
    const el=grid.current!
    const chosen=el.querySelector<HTMLElement>('[aria-current=true]')
    el.scrollTop=chosen?Math.max(0,chosen.offsetTop-(el.clientHeight-chosen.offsetHeight)/2):0
  },[tab,current])
  return <main className="dc dc-explore">
    <header className="dc-bar">
      <Back label="Home" go={exit}/>
      <h1>Decomposable</h1>
      <button className="dc-tool dc-key" aria-label="Choose a number" onClick={pad}><GridIcon/>123</button>
      <Volume on={audio} toggle={toggle}/>
    </header>
    <nav aria-label="Number collections" className="dc-tabs">
      {tabs.map(group=><button key={group} aria-pressed={tab===group} onClick={()=>select(group)}>{names[group]}</button>)}
    </nav>
    <div ref={grid} className="dc-grid" key={tab}>
      {collections[tab].map(n=><Card key={n} n={n} tab={tab} choose={choose} selected={current===n}/>)}
    </div>
  </main>
}

export function Keypad({choose,close}:{choose:(n:number)=>void;close:()=>void}) {
  const [entry,set]=useState('')
  const push=(v:number)=>{if(valid(Number(entry+v))) set(entry+v)}
  return <main className="dc dc-sheet">
    <header className="dc-bar"><Back go={close} label="Numbers"/><h1>Choose a number</h1></header>
    <section className="dc-keypad" aria-label="Number pad">
      <output>{entry?fmt(Number(entry)):'1 – '+fmt(LIMIT)}</output>
      {[1,2,3,4,5,6,7,8,9].map(n=><button key={n} disabled={!valid(Number(entry+n))} onClick={()=>push(n)}>{n}</button>)}
      <button aria-label="Backspace" disabled={!entry} onClick={()=>set(entry.slice(0,-1))}>⌫</button>
      <button onClick={()=>push(0)} disabled={!valid(Number(entry+'0'))}>0</button>
      <button className="dc-go" disabled={!entry} onClick={()=>choose(Number(entry))}>Go</button>
    </section>
  </main>
}

export function Shapes({all,n,selected,choose,close}:{all:Shape[];n:number;selected:Shape;choose:(d:Shape)=>void;close:()=>void}) {
  const grid=useRef<HTMLDivElement>(null)
  useLayoutEffect(()=>{
    grid.current!.querySelector('[aria-current=true]')?.scrollIntoView({block:'nearest'})
  },[])
  return <main className="dc dc-sheet">
    <header className="dc-bar"><Back go={close} label={fmt(n)}/><h1>Shapes of {fmt(n)}</h1></header>
    <div className="dc-grid dc-shapes" ref={grid}>{all.map(d=><button key={key(d)} className="dc-card" aria-label={key(d)}
      aria-current={key(selected)===key(d)} onClick={()=>choose(d)}>
      <Model shape={d}/><b>{d.map(fmt).join(' × ')}</b>
    </button>)}</div>
  </main>
}
