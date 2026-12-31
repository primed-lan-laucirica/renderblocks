import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { numberVoice, reading, type GameProps } from '@renderblocks/kernel'
import { say, setEffects, silence, sniff, wake, windup } from '@renderblocks/sneeze/sound'
import { Picture } from './Picture'
import { pictures } from './pictures'
import { Chart, Back } from './Chart'
import { Stage, type Jump } from './Stage'
import { biggestStep, columnHeading, trail, unitName, type Step, type Unit } from './steps'
import { atom, resume, type Atom } from './elements'
import './periodic.css'
import './pictures.css'

const word=(z:number)=>'/games/periodic/voice/'+z

function Speaker({sound,toggle}:{sound:boolean,toggle:()=>void}) {
  return <button className="pt-tools" aria-label="Sound" aria-pressed={sound} onClick={toggle}>
    <svg width="25" height="25" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M2 8h4l6-5v18l-6-5H2z"/>
      <path d={sound?'M15 8q4 4 0 8m3-11q7 7 0 14':'M16 9l6 6m0-6-6 6'} fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round"/>
    </svg>
  </button>
}

function Counts({el,read}:{el:Atom,read:(n:number)=>void}) {
  return <div className="pt-counts">
    {[
      {k:'p',mark:'+',n:el.z,label:'Proton'},
      {k:'n',mark:'',n:el.mass-el.z,label:'Neutron'},
      {k:'e',mark:'−',n:el.z,label:'Electron'},
    ].map(({k,mark,n,label})=><button className={'pt-count pt-'+k} key={k} onClick={()=>read(n)}>
      <i aria-hidden="true">{mark}</i><strong>{n}</strong><span>{label}{n!==1?'s':''}</span>
    </button>)}
  </div>
}

function Details({el}:{el:Atom}) {
  return <div className="pt-details">
    <div><span>Isotope shown</span><strong>{el.symbol}-{el.mass}</strong></div>
    <div><span>Atomic weight</span><strong>{el.weight??'—'}</strong></div>
    <div><span>At 20 °C</span><strong>{el.state}</strong></div>
  </div>
}

function PictureStory({el,close,read}:{el:Atom,close:()=>void,read:()=>void}) {
  const [title,sentence]=pictures[el.symbol]
  return <section className="pt-story" aria-label={title}>
    <button className="pt-story-close pt-tools" aria-label="Close picture" onClick={close}>×</button>
    <button aria-label="Hear explanation" className="pt-story-voice" onClick={read}>
      <div className="pt-illustration"><Picture z={el.z}/></div>
      <div className="pt-story-text"><h2>{title}</h2><p>{sentence}</p></div>
    </button>
    <Details el={el}/>
  </section>
}

type PlayProps=GameProps & {z:number,story:boolean,setStory:(b:boolean)=>void,back:()=>void,visit:(z:number)=>void}

function Play({services,z,visit,back,story,setStory}:PlayProps) {
  const {storage}=services
  const [sound,toggle]=useState(()=>storage.get('sound')!=='off')
  const [jump,setJump]=useState<Jump|null>(null)
  const [amount,setAmount]=useState<Step>({unit:'elements',size:1})
  const [cursor,setCursor]=useState(z)
  const queue=useRef<Jump[]>([])
  const el=atom(z)
  const route=trail(cursor,amount)
  const limit=biggestStep(cursor,amount.unit)
  const left=route.at(-1),right=route.at(1)
  const unit=unitName(amount)
  function choose(mode:Unit) {
    if(mode!==amount.unit) setAmount({unit:mode,size:1})
  }

  useEffect(()=>{
    const hide=()=>{ if(document.hidden) silence() }
    document.addEventListener('visibilitychange',hide)
    return ()=>{
      document.removeEventListener('visibilitychange',hide)
      silence()
    }
  },[])

  function read(words:string[]) {
    if(sound && !document.hidden) say(words)
  }
  function settle(n:number) {
    visit(n)
    if(!queue.current.length) read([word(n)])
  }
  function start(next?:Jump) {
    if(!next) return setJump(null)
    if(sound) {
      if(next.to>next.from) windup(BigInt(next.from))
      else sniff(BigInt(next.from))
    }
    setJump(next)
  }
  function openStory() {
    if(jump) return
    setStory(true)
    read(['/games/periodic/facts/'+el.z])
  }
  function step(dir:number) {
    const to=route.at(dir)
    if(!to) return
    if(story) { setStory(false);silence() }
    if(sound) wake()
    // Capture the exact destination on each tap. A subsequent gesture on the
    // slider must never redirect an in-flight or already queued sneeze.
    const next:Jump={from:cursor,to,step:amount,wind:dir>0 ? jump ? 210 : 520 : 0}
    setCursor(to)
    if(jump) queue.current.push(next)
    else if(window.matchMedia('(prefers-reduced-motion: reduce)').matches) settle(to)
    else start(next)
  }

  return <main className="pt pt-play" style={{'--family':el.color} as CSSProperties} data-z={el.z}>
    <header className="pt-bar">
      <Back go={back} label="Table"/>
      <div className="pt-title">
        <button className="pt-sample" aria-label={'Atomic number '+el.z} onClick={()=>read(reading(el.z,0,numberVoice()))}>
          <b className="pt-z">{el.z}</b><strong>{el.symbol}</strong>
        </button>
        <button aria-label={'Read '+el.name} onClick={()=>read([word(el.z)])}>
          <h1>{el.name}</h1><span>{el.family}</span>
        </button>
      </div>
      <Speaker sound={sound} toggle={()=>{
        if(sound) silence()
        setEffects(!sound)
        if(!sound) wake()
        storage.set('sound',sound?'off':'on')
        toggle(!sound)
      }}/>
    </header>
    <div className="pt-scene">
      <Stage step={amount} paused={story} z={el.z} jump={jump} sound={sound} advance={()=>step(1)}
        land={()=>{ if(jump) settle(jump.to) }} finish={()=>start(queue.current.shift())}/>
      {story ? <PictureStory el={el} close={()=>{setStory(false);silence()}} read={openStory}/> : <>
        <Counts el={el} read={n=>read(reading(n,0,numberVoice()))}/>
        <div className="pt-object">
          <button className="pt-look" aria-label={'Explore '+pictures[el.symbol][0]} onClick={openStory}>
            <Picture z={el.z}/>
            <span>{pictures[el.symbol][0]}</span>
          </button>
          <small>{el.symbol}-{el.mass} · {el.state}</small>
        </div>
      </>}
    </div>
    <footer>
      <div className="pt-footrow">
        <div className="pt-modes" role="group" aria-label="Move through the table">
          <button aria-label="Count elements" aria-pressed={amount.unit==='elements'} onClick={()=>choose('elements')}>→ Count</button>
          <button aria-label="Follow column" aria-pressed={amount.unit==='rows'} onClick={()=>choose('rows')}>↕ {columnHeading(el.z)}</button>
        </div>
        <div className="pt-shells" aria-label="Electron shells">
          <span>{el.z>=103?'Predicted shells':'Electron shells'}</span>
          {el.shells.map((count,i)=><b key={i}>{count}</b>)}
        </div>
      </div>
      <div className="pt-controls">
        <button className="pt-sniff" aria-label="Sniff" disabled={!left} onClick={()=>step(-1)}>
          <span>Sniff!</span>
          <span><b>{left?'−'+(cursor-left):'—'}</b>{left && <> → <strong>{left}</strong></>}</span>
        </button>
        <label>Step <b>{amount.size}</b> {unit}
          <input type="range" aria-label="Step size" min="1" max={limit} value={amount.size}
            disabled={limit===1} aria-valuetext={amount.size+' '+unit}
            onChange={e=>setAmount({unit:amount.unit,size:e.currentTarget.valueAsNumber})}/>
        </label>
        <button className="pt-sneeze" aria-label="Sneeze" disabled={!right} onClick={()=>step(1)}>
          <span>Sneeze!</span>
          <span><b>{right?'+'+(right-cursor):'—'}</b>{right && <> → <strong>{right}</strong></>}</span>
        </button>
      </div>
    </footer>
  </main>
}

export default function App({services}:GameProps) {
  const {storage}=services
  const [playing,show]=useState(false)
  const [story,setStory]=useState(false)
  const [large,zoom]=useState(false)
  const [z,setZ]=useState(()=>resume(storage.get('z')))
  const [visited,mark]=useState(()=>Array.from(new Set((storage.get('seen')??'').split(',').map(Number).filter(n=>n>0 && resume(n)===n))))
  useEffect(()=>services.onBack(()=>{
    if(story) { silence();setStory(false) }
    else if(playing) show(false)
    else if(large) zoom(false)
    else return false
    return true
  }),[services,playing,story,large])

  function visit(n:number) {
    storage.set('z',String(n))
    setZ(n)
    if(!visited.includes(n)) {
      const next=[...visited,n]
      storage.set('seen',next.join(','))
      mark(next)
    }
    services.progress.record({concept:'science-matter-chemistry',item:'element:'+atom(n).symbol,how:'explore'})
  }
  function play(n:number) {
    visit(n)
    const enabled=storage.get('sound')!=='off'
    setEffects(enabled)
    if(enabled) { wake();say([word(n)]) }
    show(true)
  }
  if(playing) return <Play services={services} z={z} visit={visit} story={story} setStory={setStory} back={()=>{setStory(false);show(false)}}/>
  return <Chart large={large} zoom={zoom} z={z} visited={visited} play={play} exit={services.exitToHome}/>
}
