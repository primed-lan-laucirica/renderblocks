import { apply, faceRotation, FACES, grid, reverse, type Face, type Pose, type Size } from './cube'
import { validate, type Problem } from './pieces'

/** Belt first. Return the original front toward the camera, then tip
 * the top toward the lens. The last face tips the opposite way. */
export const order: Face[] = ['F','R','B','L','U','D']
export const scanPose: Record<Face, Pose> = { F: [], R:['y'], B:['y2'], L:["y'"], U:["x'"], D:['x'] }
export const faceTitle: Record<Face,string> = { F:'Front', R:'Right', B:'Back', L:'Left', U:'Top', D:'Bottom' }
export const blank = (n: Size) => '?'.repeat(6*n*n)
export function replaceFace(s: string, n: Size, f: Face, values: string) {
  const i = FACES.indexOf(f)*n*n
  return s.slice(0,i) + values + s.slice(i+n*n)
}
export function capture(s: string, n: Size, pose: Pose, values: string) {
  return apply(replaceFace(apply(s,n,pose),n,'F',values),n,reverse(pose))
}
export const captured = (s: string, n: Size) => order.filter(f => !grid(s,n,f).includes('?'))
export const counts = (s: string) => FACES.map(c => s.split(c).length-1)
export function nextFace(s: string, n: Size, after: Face) {
  const i = order.indexOf(after)
  return [...order.slice(i+1), ...order.slice(0,i+1)].find(f => grid(s,n,f).includes('?'))
}

export interface Check {
  state: string
  issue: Problem | null
  adjusted: Face[]
  ambiguous?: boolean
}
/** Recover in-plane rotations only if there is a unique minimum-change
 * physically valid reading. Never invent a missing colour or pick a
 * random winner between equally plausible interpretations. */
export function reconstruct(s: string, n: Size): Check {
  const issue = validate(s,n)
  const base: Check = { state:s, issue, adjusted:[] }
  if (!issue || ['missing','colors','centres'].includes(issue)) return base
  const variants = FACES.map(f => {
    const face = grid(s,n,f)
    return [...new Set([0,1,2,3].map(t => faceRotation(face,n,t)))]
  })
  let best: Check | undefined, ambiguous = false
  function visit(i: number, state: string, adjusted: Face[]) {
    if (best && adjusted.length > best.adjusted.length) return
    if (i === FACES.length) {
      if (!adjusted.length || validate(state,n)) return
      if (!best || best.adjusted.length > adjusted.length) {
        best = {state, issue:null, adjusted}
        ambiguous = false
      } else if (state !== best.state) ambiguous = true
      return
    }
    variants[i].forEach((face,t) => visit(i+1,state+face,t ? [...adjusted,FACES[i]] : adjusted))
  }
  visit(0,'',[])
  return ambiguous ? {...base, ambiguous:true} : best ?? base
}

/** Require fresh frames of the same grid and release after a capture.
 * Motion and repeated video frames must never fill two slots by accident. */
export class Stability {
  last = ''
  since = 0
  frames = 0
  lastTime = 0
  locked = ''
  progress = 0
  reset(locked = '') {
    this.locked = locked
    this.frames = 0
    this.last = ''
    this.progress = 0
  }
  sample(value: string | null, now: number, hold = 540) {
    if (!value || value.includes('?') || value === this.locked) {
      this.last = ''
      this.frames = this.progress = 0
      return false
    }
    if (value !== this.last || now-this.lastTime>390) {
      this.last = value
      this.since = now
      this.frames = 0
    }
    this.lastTime=now
    this.frames++
    this.progress = Math.min(1, (now-this.since)/hold, this.frames/4)
    return this.progress >= 1
  }
}
