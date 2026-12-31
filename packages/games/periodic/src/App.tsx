import { useEffect, useRef, useState, type CSSProperties } from 'react'
import type { GameProps } from '@renderblocks/kernel'
import { say, setEffects, silence, sniff, wake, windup } from '@renderblocks/sneeze/sound'
import { Picture } from './Picture'
import { chargeWords, digits, label, word } from './speech'
import { pictures } from './pictures'
import { Chart, Back } from './Chart'
import { Stage } from './Stage'
import { Preview } from './Preview'
import { Action, Charge, FlightEquation, Identity, Isotope, LabTools, type View } from './Lab'
import type { Particle } from './model'
import { charge, hasShells } from './ions'
import { amountLabel, choices, journey, neutrons, protonHint, quantity, type Experiment, type Jump } from './experiment'
import { columnHeading, type Step, type Unit } from './steps'
import { atom, resume, type Atom } from './elements'
import './periodic.css'
import './pictures.css'
import './lab.css'

function Speaker({sound,toggle}:{sound:boolean,toggle:()=>void}) {
  return <button className="pt-tools" aria-label="Sound" aria-pressed={sound} onClick={toggle}>
    <svg width="25" height="25" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M2 8h4l6-5v18l-6-5H2z"/>
      <path d={sound?'M15 8q4 4 0 8m3-11q7 7 0 14':'M16 9l6 6m0-6-6 6'} fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round"/>
    </svg>
  </button>
}

function Counts({el,active,select}:{el:Atom,active:Particle|null,select:(k:Particle,n:number,name:string)=>void}) {
  const counters:{k:Particle,mark:string,n:number,label:string}[]=[
    {k:'p',mark:'+',n:el.z,label:'Proton'},
    {k:'n',mark:'',n:neutrons(el),label:'Neutron'},
    {k:'e',mark:'−',n:el.electrons,label:'Electron'},
  ]
  return <div className="pt-counts">
    {counters.map(({k,mark,n,label})=>{
      const name=label+(n===1?'':'s')
      return <button className={'pt-count pt-'+k} key={k} aria-label={label+'s'}
        aria-pressed={k===active} onClick={()=>select(k,n,name)}>
        <i aria-hidden="true">{mark}</i><strong>{n}</strong><span>{name}</span>
      </button>
    })}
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

type PlayProps=GameProps & {z:number,back:()=>void,visit:(z:number)=>void}

function Play({services,z,visit,back}:PlayProps) {
  const {storage}=services
  const [sound,toggle]=useState(()=>storage.get('sound')!=='off')
  const [jump,setJump]=useState<Jump|null>(null)
  const [amount,setAmount]=useState<Experiment>({unit:'elements',size:1})
  const [story,setStory]=useState(false)
  const [sliding,setSliding]=useState(false)
  const preview=sliding && !jump && !story
  const [views,setViews]=useState<Record<'protons'|'neutrons'|'electrons',View>>({
    protons:'Nucleus',neutrons:'Nucleus',electrons:'Pairs',
  })
  const [el,setEl]=useState(()=>atom(z))
  // The displayed atom changes on touchdown. The cursor anticipates every
  // tap already in the queue, so fast gestures never lose a step.
  const [cursor,setCursor]=useState(el)
  const queue=useRef<Jump[]>([])
  const saved=useRef<Step>({unit:'elements',size:1})
  const mode=amount.unit
  const electron=mode==='electrons'
  const proton=mode==='protons'
  const lab=mode==='neutrons'||electron||proton
  const diagram=!electron || hasShells(el)
  const view=lab?(diagram?views[mode]:'Pairs'):'Shells'
  const route=journey(cursor,amount)
  const options=choices(cursor,mode)
  const left=route.at(-1),right=route.at(1)
  const unit=amountLabel(amount)
  const current=quantity(cursor,mode)
  const initial=atom(el.z)

  useEffect(()=>{
    if(!sliding) return
    const end=()=>setSliding(false)
    window.addEventListener('pointerup',end)
    window.addEventListener('pointercancel',end)
    window.addEventListener('blur',end)
    return ()=>{
      window.removeEventListener('pointerup',end)
      window.removeEventListener('pointercancel',end)
      window.removeEventListener('blur',end)
    }
  },[sliding])

  function choose(unit:Unit) {
    if(unit!==mode) setAmount({unit,size:1})
  }
  function leave() {
    queue.current=[]
    setSliding(false)
    silence()
    setJump(null)
    setEl(initial)
    setCursor(initial)
    const {unit,size}=saved.current
    setAmount({unit,size:choices(initial,unit).includes(size)?size:1})
  }

  useEffect(()=>services.onBack(()=>{
    if(story) { silence();setStory(false) }
    else if(lab) leave()
    else back()
    return true
  }))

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
  function particle(k:Particle,n:number,name:string) {
    if(jump) return
    const unit=k==='n'?'neutrons':k==='p'?'protons':'electrons'
    if(!lab) saved.current=amount
    if(mode!==unit) setAmount({unit,size:choices(el,unit)[0]??1})
    read([...digits(n),label(name.toLowerCase())])
  }
  function settle(dest:Atom) {
    setEl(dest)
    if(!lab || proton) visit(dest.z)
    if(queue.current.length) return
    if(electron) {
      const q=charge(dest)
      read(q?[label('charge'),...chargeWords(q)]:[label('neutral')])
    } else if(proton) read([...digits(dest.z),word(dest.z)])
    else read(lab?[word(dest.z),...digits(dest.mass)]:[word(dest.z)])
  }
  function start(next?:Jump) {
    if(!next) return setJump(null)
    if(sound) {
      if(next.dir>0) windup(BigInt(next.from.z))
      else sniff(BigInt(next.from.z))
    }
    setJump(next)
  }
  function openStory() {
    if(jump) return
    setStory(true)
    read(['/games/periodic/facts/'+el.z])
  }
  function step(dir:1|-1) {
    setSliding(false)
    const to=route.at(dir)
    if(!to) return
    if(story) { setStory(false);silence() }
    if(sound) wake()
    const next:Jump={from:cursor,to,dir,step:amount,wind:dir>0 ? jump ? 210 : 520 : 0}
    setCursor(to)
    if(jump) queue.current.push(next)
    else if(window.matchMedia('(prefers-reduced-motion: reduce)').matches) settle(to)
    else start(next)
  }

  const readMass=()=>read([...digits(el.z),'plus',...digits(neutrons(el)),'equals',...digits(el.mass)])
  const readCharge=()=>read([...digits(el.z),'minus',...digits(el.electrons),'equals',...chargeWords(charge(el))])
  const section=proton?'Protons':electron?'Charge':'Isotopes'
  return <main className="pt pt-play" style={{'--family':el.color} as CSSProperties} data-z={el.z} data-mode={mode} data-mass={el.mass} data-electrons={el.electrons}>
    <header className="pt-bar">
      <Back go={back} label="Table"/>
      <div className="pt-title">
        {jump ? <FlightEquation jump={jump} landed={el===jump.to}/> : <>
          <button className="pt-sample" aria-label={'Atomic number '+el.z} onClick={()=>read(digits(el.z))}>
            <b className="pt-z">{el.z}</b><strong>{el.symbol}</strong>
          </button>
          <button aria-label={'Read '+el.name} onClick={()=>read(lab?[word(el.z),...digits(el.mass)]:[word(el.z)])}>
            <h1>{el.name}</h1><span>{lab?section+' · '+el.symbol+'-'+el.mass:el.family}</span>
          </button>
        </>}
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
      <Stage step={amount} paused={story || preview} el={el} spread={view==='Line up'} balance={view==='Pairs'} jump={jump} sound={sound} advance={()=>step(1)}
        land={()=>{ if(jump) settle(jump.to) }} finish={()=>start(queue.current.shift())}/>
      {story ? <PictureStory el={el} close={()=>{setStory(false);silence()}} read={openStory}/> : <>
        <Counts el={el} active={electron?'e':proton?'p':lab?'n':null} select={particle}/>
        {proton ? <Identity el={el} mass={readMass} net={readCharge}/>
          : electron ? <Charge el={el} read={readCharge}/>
          : lab ? <Isotope el={el} read={readMass}/>
          : <div className="pt-object">
            <button className="pt-look" aria-label={'Explore '+pictures[el.symbol][0]} onClick={openStory}>
              <Picture z={el.z}/>
              <span>{pictures[el.symbol][0]}</span>
            </button>
            <small>{el.symbol}-{el.mass} · {el.state}</small>
          </div>}
      </>}
      {preview && <Preview mode={mode} now={cursor} left={left} right={right}/>}
    </div>
    <footer>
      {lab ? <LabTools leave={leave} el={el} proton={proton} electron={electron} diagram={diagram} view={view}
        choose={next=>setViews({...views,[mode]:next})}/> : <div className="pt-footrow">
        <div className="pt-modes" role="group" aria-label="Move through the table">
          <button aria-label="Count elements" aria-pressed={amount.unit==='elements'} onClick={()=>choose('elements')}>→ Count</button>
          <button aria-label="Follow column" aria-pressed={amount.unit==='rows'} onClick={()=>choose('rows')}>↕ {columnHeading(el.z)}</button>
        </div>
        <div className="pt-shells" aria-label="Electron shells">
          <span>{el.z>=103?'Predicted shells':'Electron shells'}</span>
          {el.shells.map((count,i)=><b key={i}>{count}</b>)}
        </div>
      </div>}
      <div className="pt-controls">
        <Action dir={-1} current={current} destination={left && quantity(left,mode)} step={step}/>
        {options.length ? <label onPointerDown={()=>setSliding(true)} onPointerUp={()=>setSliding(false)}
          onPointerCancel={()=>setSliding(false)}>Step <b>{amount.size}</b> {unit}
          <input type="range" aria-label="Step size" min="1" max={options.length} value={options.indexOf(amount.size)+1}
            onKeyDown={e=>{if(e.key.startsWith('Arrow') || ['Home','End','PageUp','PageDown'].includes(e.key)) setSliding(true)}}
            onKeyUp={()=>setSliding(false)} onBlur={()=>setSliding(false)}
            disabled={options.length===1} aria-valuetext={amount.size+' '+unit}
            onChange={e=>setAmount({...amount,size:options[e.currentTarget.valueAsNumber-1]})}/>
        </label> : <span className="pt-only">{proton?protonHint(el):<>One isotope listed<br/>{el.symbol}-{el.mass}</>}</span>}
        <Action dir={1} current={current} destination={right && quantity(right,mode)} step={step}/>
      </div>
    </footer>
  </main>
}

export default function App({services}:GameProps) {
  const {storage}=services
  const [playing,show]=useState(false)
  const [large,zoom]=useState(false)
  const [z,setZ]=useState(()=>resume(storage.get('z')))
  const [visited,mark]=useState(()=>Array.from(new Set((storage.get('seen')??'').split(',').map(Number).filter(n=>n>0 && resume(n)===n))))
  useEffect(()=>{
    if(!playing) return services.onBack(()=>{
      if(!large) return false
      zoom(false)
      return true
    })
  },[services,playing,large])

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
  if(playing) return <Play services={services} z={z} visit={visit} back={()=>show(false)}/>
  return <Chart large={large} zoom={zoom} z={z} visited={visited} play={play} exit={services.exitToHome}/>
}
