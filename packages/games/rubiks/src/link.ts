import { poseOf, type Pose } from './cube'
import { confirm, done, mirror, player, type Player } from './playback'
import { correction } from './solver'
import { Stability } from './scan'
import { signature, Tracker, type Reading, type Tracking } from './tracker'
import type { Detection } from './vision'
import type { View } from './render'

/** When the tablet is facing the learner, the camera looks at the far
 * face. A half turn about the vertical maps camera left to learner right. */
export const facing = (pose: Pose, across: boolean):Pose => across ? poseOf([...pose,'y2']) : pose

export function angle(d: Detection, across:boolean): View {
  const v=d.view, roll=d.main?.roll ?? 0
  const sign=across ? -1 : 1
  // When the second face is clear, use its projected width to estimate
  // the tilt. Keep a modest teaching angle on a straight-on reading.
  const tilt=(vertical:boolean) => {
    if (!d.other || !d.main) return 0.48
    const span=(q:NonNullable<Detection['main']>['quad'])=>{
      const [a,b,,c]=q, z=vertical ? c : b
      return Math.hypot(z[0]-a[0],z[1]-a[1])
    }
    return Math.max(0.24,Math.min(0.93,Math.atan2(span(d.other.quad),span(d.main.quad))))
  }
  return {
    // Changing ends already swaps left and right in 3D. Negating yaw
    // again would expose the camera's side to the learner on a regrip.
    yaw:v.L ? tilt(false) : v.R ? -tilt(false) : -0.36,
    pitch:v.U ? tilt(true) : v.D ? -tilt(true) : 0.27,
    roll:sign*roll,
  }
}

export const feedback: Record<Tracking,string> = {
  lost:'Show the cube', uncertain:'Show two sides', aligned:'In sync', hidden:'Show another side',
  regrip:'In sync', correct:'Got it!', unexpected:'Turn it back', turned:'Turn seen', unmatched:'Check the cube',
}
export function trusted(status:Tracking) {
  return status==='aligned' || status==='correct' || status==='regrip' || status==='unexpected' || status==='turned'
}
export function ready(s:Player, link?:Reading) {
  return !!link && trusted(link.status) && link.state===s.p.states[s.index+Number(s.confirmed)]
}

export function sync(s:Player,read:Reading) {
  if (s.mode!=='Imitate') return s
  if (read.status==='turned' && (s.live || done(s))) return mirror(s,read.state)
  if (!s.playing || done(s)) return s
  if (read.status==='unexpected' && read.move && !s.confirmed) {
    const repair=correction(s.p,s.index,read.move)
    if (repair.start===read.state) return {...player(repair,'Imitate',s.epoch+1),playing:true}
  }
  return trusted(read.status) ? confirm(s,read.state) : s
}

/** Never credit a single frame, the same video frame twice, or an
 * extrapolated turn. Pauses, occlusions and regrips are not turns. */
export class Connection {
  tracker:Tracker
  gate=new Stability()
  constructor(state:string, n:Player['p']['size'], pose:Pose) {
    this.tracker=new Tracker(state,n,pose)
  }
  idle(status:Tracking='lost'):Reading {
    return {status,state:this.tracker.state,pose:this.tracker.pose}
  }
  frame(d:Detection, now:number, s:Player):Reading {
    const key=d.confidence>=0.79 ? signature(d.view) : ''
    if (!this.gate.sample(key,now,205)) return this.idle(key?'uncertain':'lost')
    const expected=s.mode==='Imitate' && s.playing && !s.confirmed && this.tracker.state===s.p.states[s.index]
      ? s.p.moves[s.index] : undefined
    return this.tracker.read(d.view,expected)
  }
}

export type Lens = 'user' | 'environment'
export type CameraStatus = 'request' | 'blocked' | 'missing' | 'busy' | 'live' | 'sleep'
export const cameraMessage: Record<CameraStatus,string> = {
  request:'Opening camera…', blocked:'Allow Camera in app settings', missing:'Camera unavailable',
  busy:'Camera busy. Try again', live:'', sleep:'Camera paused',
}
