import { useEffect, useMemo, useRef, useState } from 'react'
import { numberVoice, reading, type GameProps } from '@renderblocks/kernel'
import { pop, say, setEffects, silence, wake } from '@renderblocks/sneeze/sound'
import { Back, Explorer, GridIcon, Keypad, Shapes, Volume } from './Explorer'
import { Stage, type Flight } from './Stage'
import { parcels } from './blocks'
import { asPower, brief, dimensionName, expression, fmt, key, neighbor, perGroup, place, power, primes,
  restore, save, shapes, tabs, type Collection, type Place, type Shape } from './math'
import './decomposable.css'

const words=(n:number)=>reading(n,0,numberVoice())
function sentence(d:readonly number[]) {
  return d.flatMap((n,i)=>[...(i?['times']:[]),...words(n)])
}

function Factors({n,d,read,open,locked}:{n:number;d:Shape;read:()=>void;open:(n:number)=>void;locked:boolean}) {
  return <div className="dc-factors" aria-label={expression(d)}>
    {d.map((v,i)=>{
      const parts=primes(v)
      const deeper=v>1&&v<n
      return <div key={i} className="dc-term">
        {i>0&&<span>×</span>}
        <button aria-label={(deeper?'Explore factor ':'Hear factor ')+v} disabled={locked}
          onClick={()=>deeper?open(v):read()} data-many={parts.length>6}>
          <b>{fmt(v)}</b>
          {parts.length>1&&<small>{parts.length>6?asPower(v)||parts.join('×'):parts.join('×')}</small>}
        </button>
      </div>
    })}
  </div>
}

type PlayProps={
  value:Place;commit:(p:Place)=>void;audio:boolean;toggle:()=>void
  back:()=>void;previous?:number;open:(n:number)=>void;services:GameProps['services']
}
function Play({value,commit,back,open,audio,toggle,previous,services}:PlayProps) {
  const {n,d,count}=value
  const all=useMemo(()=>shapes(n),[n])
  const [menu,show]=useState(false)
  const [flight,run]=useState<Flight|null>(null)
  const line=useRef<Flight[]>([])
  const [cursor,aim]=useState(d)
  const left=neighbor(all,cursor,-1), right=neighbor(all,cursor,1)
  const size=perGroup(d),amount=count*size
  const factored=power(d),basis=asPower(n)
  const full=count===d[0]
  useEffect(()=>services.onBack(()=>{
    if(menu) show(false)
    else back()
    return true
  }))
  function read(clips:string[]) {
    if(audio) {wake();say(clips)}
  }
  const speakShape=()=>read([...sentence(d),'equals',...words(n)])
  function change(dir:1|-1) {
    const to=dir>0?right:left
    if(!to) {read(words(n));return}
    if(audio) wake()
    const item:Flight={from:cursor,to,dir,fast:!!flight}
    aim(to)
    if(flight) line.current.push(item)
    else run(item)
  }
  function land() {
    if(!flight) return
    commit(place(n,flight.to))
    const next=line.current.shift()
    run(next??null)
    if(!next) read(sentence(flight.to))
  }
  function choose(to:Shape) {
    show(false)
    if(key(to)===key(d)) return
    aim(to);run({from:d,to,dir:1,fast:false})
  }
  function slice(k:number) {
    if(count===k) return
    if(audio) {wake();pop(k/d[0])}
    commit({...value,count:k})
  }
  if(menu) return <Shapes all={all} selected={d} n={n} choose={choose} close={()=>show(false)}/>
  const current=flight?.to??d
  const bundle=n/parcels(current,current).count
  const number=fmt(n)
  return <main className="dc dc-play" data-n={n} data-form={key(d)} data-count={count}>
    <header className="dc-bar">
      <Back label={previous?fmt(previous):'Numbers'} go={back}/>
      <div className="dc-equation" data-long={number.length>=6}>
        <button className="dc-value" onClick={()=>read(words(n))} aria-label={'Hear '+n}>
          <strong>{number}</strong>
          {basis&&<small>{basis}</small>}
        </button>
        <b>=</b>
        <Factors d={current} n={n} open={open} locked={!!flight} read={()=>read(sentence(current))}/>
      </div>
      <Volume on={audio} toggle={toggle}/>
    </header>
    <section className="dc-sky">
      <Stage key={n} shape={d} all={all} count={count} flight={flight} audio={audio} advance={()=>change(1)} done={land} paused={false}/>
      <div className="dc-corner dc-forms">
        <button aria-label="All shapes" disabled={!!flight} onClick={()=>show(true)}><GridIcon/>{all.length} {all.length===1?'shape':'shapes'}</button>
        {bundle>1&&bundle<n&&<button className="dc-unit" disabled={!!flight} aria-label={'Explore a bundle of '+bundle} onClick={()=>open(bundle)}>
          <i aria-hidden="true"/> = {fmt(bundle)}
        </button>}
      </div>
      {size>1&&<div className="dc-corner dc-layer">
        <button disabled={!!flight} aria-label={'Explore one '+(d.length===3?'layer':'row')+' of '+size} onClick={()=>open(size)}>
          <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinejoin="round">
            <path d="m2 8 10-5 10 5-10 5zM2 13l10 5 10-5M2 18l10 5 10-5"/>
          </svg>
          {d.length===3?'Layer':'Row'} = <b>{fmt(size)}</b>
        </button>
      </div>}
      <button className="dc-caption" disabled={!!flight} onClick={full?speakShape:()=>read([...words(amount),'plus',...words(n-amount),'equals',...words(n)])}
        aria-label={full?'Hear multiplication':'Hear addition'}>
        {flight?<>{brief(flight.from)} <b>→</b> {brief(flight.to)}</>:full
          ? <>{factored||((size===1&&n>1)?(primes(n).length===1?'Prime':basis||expression(d)):expression(d))}</>
          : <><b>{fmt(amount)}</b> + {fmt(n-amount)} = {number}</>}
      </button>
    </section>
    <footer className="dc-controls">
      <button className="dc-move dc-sniff" aria-label="Sniff" disabled={!left} onClick={()=>change(-1)}>
        <span>Sniff!</span><b>{left?brief(left):'—'}</b>
      </button>
      <label className="dc-meter" data-many={n>9999}>
        <span>{dimensionName(d)} <b>{fmt(count)}</b> / {fmt(d[0])}</span>
        <input aria-label="Count groups" aria-valuetext={count+' '+dimensionName(d)+' of '+size} type="range" min="0" max={d[0]} value={count}
          disabled={!!flight} onChange={e=>slice(e.currentTarget.valueAsNumber)}
          onPointerUp={e=>{if(!flight) read(words(e.currentTarget.valueAsNumber*size))}}/>
        <strong><b>{fmt(count)}</b> × {fmt(size)} = <b>{fmt(amount)}</b></strong>
      </label>
      <button className="dc-move dc-sneeze" aria-label="Sneeze" disabled={!right} onClick={()=>change(1)}>
        <span>Sneeze!</span><b>{right?brief(right):'—'}</b>
      </button>
    </footer>
  </main>
}

export default function App({services}:GameProps) {
  const {storage}=services
  const [tab,select]=useState<Collection>(()=>tabs.find(v=>v===storage.get('tab'))??'Picks')
  const [recent,setRecent]=useState(()=>restore(storage.get('last')))
  const [audio,sound]=useState(()=>storage.get('sound')!=='off')
  const [pad,openPad]=useState(false)
  const [stack,set]=useState<Place[]>([])
  const now=stack.at(-1)
  useEffect(()=>{storage.set('tab',tab)},[storage,tab])
  useEffect(()=>{setEffects(audio);storage.set('sound',audio?'on':'off')},[storage,audio])
  useEffect(()=>{
    const hide=()=>{if(document.hidden) silence()}
    document.addEventListener('visibilitychange',hide)
    return ()=>{silence();document.removeEventListener('visibilitychange',hide)}
  },[])
  useEffect(()=>{
    if(now) return
    return services.onBack(()=>{if(!pad) return false;openPad(false);return true})
  },[services,now,pad])
  function toggle() {
    if(audio) silence()
    setEffects(!audio)
    if(!audio) wake()
    sound(!audio)
  }
  function remember(p:Place) {
    setRecent(p)
    storage.set('last',save(p))
  }
  function record(p:Place) {
    services.progress.record({concept:'3.OA.C.7',item:p.n+'='+key(p.d),how:'explore'})
  }
  function commit(p:Place) {
    if(now&&key(now.d)!==key(p.d)) record(p)
    if(stack.length===1) remember(p)
    set([...stack.slice(0,-1),p])
  }
  function open(n:number) {
    const p=stack.length===0&&n===recent.n?recent:place(n)
    if(stack.length===0) remember(p)
    openPad(false)
    record(p)
    set([...stack,p])
    if(audio) {setEffects(true);wake();say(words(n))}
  }
  function back() {silence();set(stack.slice(0,-1))}
  if(now) return <Play key={now.n} value={now} services={services} back={back} commit={commit} audio={audio} toggle={toggle}
    previous={stack.at(-2)?.n} open={open}/>
  if(pad) return <Keypad choose={open} close={()=>openPad(false)}/>
  return <Explorer current={recent.n} choose={open} tab={tab} select={select} pad={()=>openPad(true)} exit={services.exitToHome} audio={audio} toggle={toggle}/>
}
