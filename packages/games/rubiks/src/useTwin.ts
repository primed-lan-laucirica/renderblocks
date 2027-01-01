import { useRef, useState, type Dispatch, type SetStateAction } from 'react'
import { grid, type Pose } from './cube'
import { angle, Connection, facing, sync, trusted } from './link'
import { done, jump, mirror, player, shown, type Player } from './playback'
import { errors } from './pieces'
import { blank, capture, captured, nextFace, reconstruct, scanPose, Stability } from './scan'
import { solve } from './solver'
import type { Reading } from './tracker'
import type { Scan } from './Scanner'
import { scanHint, type Detection, type Palette, type RGB } from './vision'
import type { CameraStatus, Lens } from './link'
import type { View } from './render'

type Set<T>=Dispatch<SetStateAction<T>>
export function useTwin(s:Player,set:Set<Player>,pose:Pose,setPose:Set<Pose>) {
  const n=s.p.size
  const [scan,setScan]=useState<Scan>()
  const [reading,setReading]=useState<Reading>()
  const [camera,setCamera]=useState<CameraStatus>('request')
  const [lens,setLens]=useState<Lens>('user')
  const [across,setAcross]=useState(true)
  const [attempt,setAttempt]=useState(0)
  const [palette,setPalette]=useState<Palette>({})
  const [guide,setGuide]=useState('')
  const [cells,setCells]=useState('')
  const [sample,setSample]=useState<RGB>([0,0,0])
  const [progress,setProgress]=useState(0)
  const [view,setView]=useState<View>()
  const session=useRef<Connection | null>(null)
  const gate=useRef(new Stability())
  const delay=useRef(0)
  const active=!!reading || (!!scan && !scan.manual)

  function disconnect() {
    session.current=null
    setReading(undefined)
    setScan(undefined)
    setView(undefined)
    setCells('')
    setProgress(0)
    setGuide('')
    gate.current.reset()
    if (s.mode==='Imitate') set(old=>({...jump(old,old.index+Number(old.confirmed)),mode:'Follow'}))
  }
  function startScan(manual=false) {
    disconnect()
    set(old=>({...old,playing:false}))
    setScan({face:'F',manual,draft:blank(n),paint:'F',auto:!manual,tune:false})
    delay.current=0
  }
  function edit(next:Scan) {
    setGuide('')
    gate.current.reset()
    setProgress(0)
    setScan(next)
    if (scan?.manual!==next.manual) setCells('')
  }
  function attach(next:Player,cameraPose:Pose) {
    const connection=new Connection(next.p.states[next.index],n,cameraPose)
    session.current=connection
    setPose(facing(cameraPose,across))
    setReading(connection.idle())
    setScan(undefined)
    setCells('')
    setView(undefined)
    set({...next,mode:'Imitate',playing:!done(next)})
  }
  function match() {
    const next=jump(s,s.index+Number(s.waiting))
    attach(next,facing(pose,across))
  }
  function check(current:Scan) {
    const result=reconstruct(current.draft,n)
    const fail=(issue:string)=>edit({...current,auto:false,issue})
    if (result.issue) return fail(result.ambiguous?'Check which side is up':errors[result.issue])
    try {
      const p=player(solve(result.state,n),'Follow',s.epoch+1)
      if (!current.manual && camera==='live') attach(p,scanPose[current.face])
      else {setScan(undefined);setPose([]);set(p)}
    } catch { fail('Check the face order and try again') }
  }
  function take(values:string) {
    if (!scan || !values) return
    const draft=capture(scan.draft,n,scanPose[scan.face],values)
    const next=nextFace(draft,n,scan.face)
    const updated={...scan,draft,issue:undefined}
    setProgress(0)
    setCells('')
    setGuide('')
    gate.current.reset(values)
    delay.current=performance.now()+650
    if (next) setScan({...updated,face:next})
    else check(updated)
  }
  function onStatus(status:CameraStatus) {
    setCamera(status)
    if (status==='live') return
    setCells('')
    gate.current.reset()
    setProgress(0)
    const live=session.current
    if (live) {live.gate.reset();setReading(live.idle())}
  }
  function flip() {
    const front=lens!=='user'
    setLens(front?'user':'environment')
    setAcross(front)
    onStatus('request')
  }
  function retry() {
    onStatus('request')
    setAttempt(a=>a+1)
  }
  function onFrame(d:Detection,rgb:RGB,now:number) {
    if (scan && !scan.manual) {
      if (scan.tune) {setSample(rgb);return}
      const found=d.view.F ?? ''
      setCells(found)
      if (!scan.auto || now<delay.current) return
      const known=captured(scan.draft,n)
      const duplicate=known.some(f=>{
        const old=grid(scan.draft,n,f)
        return n===3 ? old[4]===found[4] : old===found
      })
      // Ask for one face at a time during reconstruction. During
      // imitation a second face is valuable extra evidence.
      const hint=scanHint(d)
      setGuide(found && !duplicate ? hint : '')
      const ready=gate.current.sample(!duplicate && !hint ? found : null,now,650)
      setProgress(gate.current.progress)
      if (ready) take(found)
      return
    }
    const connection=session.current
    if (!connection) return
    const read=connection.frame(d,now,s)
    setReading(old=>old && old.state===read.state && old.status===read.status && old.pose===read.pose ? old : read)
    if (!trusted(read.status) && read.status!=='hidden') return
    const next=sync(s,read)
    if (s.mode==='Imitate') {
      const target=facing(read.pose,across)
      if (target!==pose) setPose(target)
      const a=angle(d,across)
      setView(old=>old && Math.abs(a.roll-old.roll)+Math.abs(a.yaw-old.yaw)+Math.abs(a.pitch-old.pitch)<0.055 ? old : a)
    }
    if (s!==next) set(next)
  }
  function showMine() {
    if (!reading || !trusted(reading.status)) return
    setPose(facing(reading.pose,across))
    set(mirror(s,reading.state))
  }
  function imitate(replan=false) {
    if (!reading) return startScan()
    if (!replan && reading.state===s.p.states[s.index] && !done(s)) {
      set({...jump(s,s.index,true),mode:'Imitate'})
    } else if (!replan && reading.state===shown(s)) {
      const pos=jump(s,s.index+Number(s.waiting))
      set({...pos,mode:'Imitate',playing:!done(pos)})
    } else {
      const next=player(solve(reading.state,n),'Imitate',s.epoch+1)
      set({...next,playing:!done(next)})
    }
    setPose(facing(reading.pose,across))
  }
  return {
    scan,reading,camera,active,lens,attempt,palette,progress,view,across,flip,retry,onFrame,onStatus,
    setAcross,disconnect,startScan,imitate,match,showMine,
    scanner:scan && {
      scan,n,status:camera,cells,guide,sample,palette,setPalette,onEdit:edit,
      onCapture:()=>take(cells),onClear:()=>startScan(scan.manual),onRetry:retry,
      onMatch:match,onSolve:()=>check(scan),
    },
  }
}

export type Twin=ReturnType<typeof useTwin>
