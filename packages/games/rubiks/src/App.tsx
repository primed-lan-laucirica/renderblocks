import { useEffect, useState } from 'react'
import type { GameProps } from '@renderblocks/kernel'
import { Camera } from './Camera'
import { Bar, Lessons, Ribbon, Sheet, Sizes, Solution, Speed, type Panel } from './Controls'
import { solved, turns, type Pose, type Size } from './cube'
import { Btn, Icon } from './Icons'
import { cameraMessage, feedback, ready, trusted } from './link'
import { changeMode, currentMove, done, finish, jump, manual, mark, player, selected, shown, toggle, type Mode, type Player } from './playback'
import { Scanner } from './Scanner'
import { faceName, lesson, mixed, orientedMove, solve, type Plan } from './solver'
import { Cue, Teacher } from './Teacher'
import { useTwin, type Twin } from './useTwin'
import './rubiks.css'

function LensPanel({t,s}:{t:Twin;s:Player}) {
  const {scan,reading,camera}=t
  const status=reading?.status ?? 'lost'
  const matched=ready(s,reading)
  const live=camera==='live'
  const aligned=trusted(status) && live
  const prompt=!live ? cameraMessage[camera] : aligned && s.mode==='Imitate' && !matched ? 'Solve from here' :
    matched && s.waiting && s.playing ? 'Your turn' : feedback[status]
  return <aside className="rk-camera" aria-label="Live view">
    <div className="rk-feed">
      <Camera key={t.attempt} n={s.p.size} lens={t.lens} palette={t.palette} calibrate={!!scan?.tune}
        onFrame={t.onFrame} onStatus={t.onStatus}
        onFacing={actual=>{if(actual!==t.lens)t.setAcross(actual==='user')}}/>
      {scan && <div className="rk-meter"><i style={{width:(100*t.progress)+'%'}}/></div>}
      <Btn label="Switch camera" icon="flip" onClick={t.flip}/>
      {!scan && <Btn label="Stop camera" icon="close" onClick={t.disconnect}/>}
    </div>
    {reading && <>
      <div className={'rk-signal'+(aligned?' good':'')} role="status"><i/>{prompt}</div>
      <div className="rk-link-actions">
        {live && <Btn label="Show my cube" icon="view" disabled={!aligned} aria-pressed={s.live}
          onClick={t.showMine}>My cube</Btn>}
        {live ? <Btn label="Solve from physical cube" disabled={!aligned} icon="cube" onClick={()=>t.imitate(true)}>Solve</Btn> :
          <Btn label="Restart camera" icon="restart" onClick={t.retry}/>}
      </div>
    </>}
  </aside>
}

export default function App({services}:GameProps) {
  const [s,set]=useState(()=>player(lesson(3,1)))
  const [pose,setPose]=useState<Pose>([])
  const [speed,setSpeed]=useState(1)
  const [arrows,setArrows]=useState(true)
  const [notation,setNotation]=useState(true)
  const [inspect,setInspect]=useState(true)
  const [panel,setPanel]=useState<Panel>()
  const t=useTwin(s,set,pose,setPose)
  const n=s.p.size, q=s.p.sequences[selected(s)]
  const imitation=s.mode==='Imitate'
  const active=imitation && s.playing && !done(s)
  const synced=ready(s,t.reading)
  const paused=!!panel || !!t.scan || (active && !synced)
  const move=s.live ? undefined : currentMove(s)
  const relative=move ? orientedMove(move,pose) : undefined
  const back=()=>{
    if (panel) setPanel(undefined)
    else if (t.scan || t.reading) t.disconnect()
    else return false
    return true
  }
  useEffect(()=>services.onBack(back))
  const load=(plan:Plan)=>{
    t.disconnect()
    setPanel(undefined)
    setPose([])
    setInspect(true)
    set(player(plan,'Follow',s.epoch+1))
  }
  const chooseSize=(size:Size)=>{
    if (size!==n) load(lesson(size,1))
  }
  const mix=()=>load(mixed(n))
  const scan=(manual=false)=>{
    setPanel(undefined)
    t.startScan(manual)
  }
  const mode=(m:Mode)=>{
    if (m==='Imitate') return t.imitate()
    if (m===s.mode && m==='Repeat') {setPanel('Solution');return}
    if (m!==s.mode) set(changeMode(s,m))
  }
  const grip=(p:Pose)=>{
    if (imitation) set({...jump(s,s.index+Number(s.waiting)),mode:'Follow'})
    setPose(p)
  }
  const title=s.edit?'Free play':done(s)?'Solved':s.live?'My cube':q?.stage
  const locked=!!s.edit
  const run=!paused && s.playing && !s.waiting
  const needsAngle=t.reading?.status==='hidden' || t.reading?.status==='uncertain'
  const onPlay=()=>set(s.waiting ? jump(s,s.index,true) : toggle(s))
  return <div className={'rk'+(t.scan?' scanning':'')+(t.reading?' linked':'')} data-size={n}>
    <header className="rk-top">
      <div className="rk-brand">
        <Btn label={t.scan?'Cancel scan':t.reading?'Close live view':'Home'} icon="back"
          onClick={()=>{if(!back())services.exitToHome()}}/>
        <h1>{t.scan ? 'Scan' : 'Rubiks'}</h1>
      </div>
      {t.scan ? <b className="rk-scan-size">{n}×{n}</b> : <Sizes n={n} onSize={chooseSize}/>}
      <div className="rk-actions">
        {t.scan ? <Btn label="Start over" icon="restart" onClick={()=>t.startScan(t.scan?.manual)}/> :
          <>
            <Btn label="Lessons" icon="lessons" onClick={()=>setPanel('Lessons')}><span>Lessons</span></Btn>
            <Btn label="Mix" icon="mix" onClick={mix}><span>Mix</span></Btn>
            <Btn label="Scan cube" className="accent" icon="camera" onClick={()=>scan()}><span>Scan</span></Btn>
            <Btn label="Settings" icon="settings" onClick={()=>setPanel('Settings')}/>
          </>}
      </div>
    </header>
    {t.active && <LensPanel t={t} s={s}/>}
    {t.scanner ? <Scanner {...t.scanner}/> :
      <>
        <main className="rk-scene">
          <Teacher n={n} state={shown(s)} pose={pose} view={imitation?t.view:undefined}
            arrow={arrows} move={s.waiting?undefined:move} epoch={s.epoch} speed={speed}
            inspect={inspect} running={run}
            onFinish={()=>set(old=>old.epoch===s.epoch?finish(old):old)}
            onTurn={m=>{if(!locked)set(manual(s,m))}} onGrip={grip}
            onTap={onPlay}/>
          <div className="rk-info">
            <button className={'rk-title'+(done(s)?' solved':'')} disabled={!s.p.moves.length} onClick={()=>setPanel('Solution')}>
              {done(s)?<Icon name="check"/>:null}{title}{!!s.p.moves.length && <Icon name="down" size={16}/>}
            </button>
            {relative && (arrows || notation) && <div className="rk-cue" aria-label={faceName(relative)+' '+relative}>
              {notation && <b>{mark(relative)}</b>}
              {arrows && <span className={turns(relative)===-1?'inverse':''}><Icon name="clockwise" size={28}/>{turns(relative)===2 && <small>2</small>}</span>}
            </div>}
            {active && !panel && (needsAngle || (synced && s.waiting)) && <button
              className={'rk-reminder'+(needsAngle?' angle':'')} aria-label={needsAngle?'Show a side of the cube':'Replay this move'}
              disabled={needsAngle} onClick={onPlay}>
              <Cue n={n} state={needsAngle ? t.reading!.state : s.p.states[s.index]} pose={pose}
                move={needsAngle?undefined:move} teacherView={t.view} speed={speed} arrow={arrows}/>
              <Icon name={needsAngle?'view':'restart'} size={17}/>
            </button>}
          </div>
          <div className="rk-tools">
            <div className="rk-group">
              <button aria-label="Rotate cube" aria-pressed={inspect} onClick={()=>setInspect(true)}><Icon name="view"/><span>View</span></button>
              <button aria-label="Twist layers" aria-pressed={!inspect} onClick={()=>setInspect(false)}><Icon name="turn"/><span>Turn</span></button>
            </div>
            {!!pose.length && !imitation && <Btn label="Reset view" icon="target" onClick={()=>grip([])}/>}
          </div>
          {active && <div role="status" className={'rk-live-tip'+(synced?' sync':'')}>
            <Icon name={synced?s.waiting?'turn':'watch':'imitate'}/>
            {synced ? s.waiting?'Your turn':'Watch' : t.reading && trusted(t.reading.status)?'Tap Solve':feedback[t.reading?.status??'lost']}
          </div>}
          {done(s) && !t.reading && <button className="rk-solved" onClick={mix}><Icon name="mix"/>Mix</button>}
        </main>
        <Ribbon s={s} pose={pose} notation={notation} update={set} show={()=>setPanel('Solution')}/>
        <Bar s={s} update={set} onMode={mode} speed={speed} setSpeed={setSpeed} onMix={mix}/>
      </>}
    {panel && <Sheet title={panel} close={()=>setPanel(undefined)}>
      {panel==='Lessons' ? <Lessons n={n} onSelect={choice=>{
        if (choice==='manual') return scan(true)
        if (choice==='mix') return mix()
        if (choice==='free') {
          load(solve(solved(n),n));setInspect(false)
        } else load(lesson(n,choice))
      }}/> : panel==='Solution' ? <Solution s={s} pose={pose} notation={notation} update={p=>{set(p);setPanel(undefined)}}/> :
        <div className="rk-options">
          <Speed speed={speed} setSpeed={setSpeed}/>
          <Btn label="Directional arrows" icon="arrows" aria-pressed={arrows} onClick={()=>setArrows(!arrows)}>Arrows</Btn>
          <Btn label="Standard notation" icon="stages" aria-pressed={notation} onClick={()=>setNotation(!notation)}>Notation</Btn>
          <Btn label="Show learner side" icon="view" aria-pressed={t.across} onClick={()=>t.setAcross(!t.across)}>
            {t.across?'View from my side':'View from camera'}
          </Btn>
          <Btn label="Enter stickers manually" icon="edit" onClick={()=>scan(true)}>Enter stickers</Btn>
          {t.reading && <Btn label="Sync to teacher" icon="target" onClick={()=>{t.match();setPanel(undefined)}}>Match teacher</Btn>}
        </div>}
    </Sheet>}
  </div>
}
