import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { numberVoice, reading, type GameProps } from '@renderblocks/kernel'
import { say, setEffects, silence, sniff, wake, windup } from '@renderblocks/sneeze/sound'
import { Picture } from './Picture'
import { pictures } from './pictures'
import { Chart, Back } from './Chart'
import { Stage, type Jump } from './Stage'
import { atom, maxZ, resume, type Atom } from './elements'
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
  const [preview,setPreview]=useState<number|null>(null)
  const target=useRef(z)
  const slide=useRef(false)
  const el=atom(preview??z)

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
    if(n===target.current) read([word(n)])
  }
  function start(at:number,soon=false) {
    const dir=Math.sign(target.current-at)
    if(!dir) return setJump(null)
    if(sound) {
      if(dir>0) windup(BigInt(at))
      else sniff(BigInt(at))
    }
    setJump({from:at,to:at+dir,wind:dir>0 ? soon ? 210 : 520 : 0})
  }
  function openStory() {
    if(jump || slide.current) return
    setStory(true)
    read(['/games/periodic/facts/'+el.z])
  }
  function step(dir:number) {
    const next=target.current+dir
    if(slide.current || next<1 || next>maxZ) return
    if(story) { setStory(false);silence() }
    target.current=next
    if(sound) wake()
    if(jump) return
    if(window.matchMedia('(prefers-reduced-motion: reduce)').matches) settle(next)
    else start(z)
  }
  function scrub(n:number) {
    silence()
    setJump(null)
    setStory(false)
    target.current=n
    if(slide.current) setPreview(n)
    else settle(n)
  }
  function commit() {
    slide.current=false
    if(preview!==null) {
      setPreview(null)
      settle(target.current)
    }
  }

  return <main className="pt pt-play" style={{'--family':el.color} as CSSProperties} data-z={el.z}>
    <header className="pt-bar">
      <Back go={back} label="Table"/>
      <button className="pt-title" aria-label={'Read '+el.name} onClick={()=>read([word(el.z)])}>
        <div className="pt-sample"><small>{el.z}</small>{el.symbol}</div>
        <div><h1>{el.name}</h1><span>{el.family}</span></div>
      </button>
      <Speaker sound={sound} toggle={()=>{
        if(sound) silence()
        setEffects(!sound)
        if(!sound) wake()
        storage.set('sound',sound?'off':'on')
        toggle(!sound)
      }}/>
    </header>
    <div className="pt-scene">
      <Stage paused={story} z={el.z} jump={jump} sound={sound} advance={()=>step(1)}
        land={()=>{ if(jump) settle(jump.to) }} finish={()=>{ if(jump) start(jump.to,true) }}/>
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
      <div className="pt-shells" aria-label="Electron shells">
        <span>{el.z>=103?'Predicted shells':'Electron shells'}</span>
        {el.shells.map((count,i)=><b key={i}>{count}</b>)}
      </div>
      <div className="pt-controls">
        <button className="pt-sniff" aria-label="Sniff" disabled={!jump && el.z===1} onClick={()=>step(-1)}>Sniff! <b>−1</b></button>
        <label>Atomic number <b>{el.z}</b>
          <input type="range" aria-label="Atomic number" min="1" max={maxZ} value={el.z}
            aria-valuetext={el.z+' '+el.name} onPointerDown={()=>{slide.current=true}}
            onChange={e=>scrub(e.currentTarget.valueAsNumber)}
            onPointerUp={commit} onLostPointerCapture={commit} onPointerCancel={commit} onBlur={commit}/>
        </label>
        <button className="pt-sneeze" aria-label="Sneeze" disabled={!jump && el.z===maxZ} onClick={()=>step(1)}>Sneeze! <b>+1</b></button>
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
