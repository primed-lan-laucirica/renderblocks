import { clamp } from './math'

export type Hop = { from: number, to: number }
export const RELEASE = 220 // burst in choo3.mp3
export const TOUCHDOWN = RELEASE + 740
export const DURATION = TOUCHDOWN + 330
export const smooth = (x: number) => {
  const t = clamp(x,0,1)
  return t*t*(3-2*t)
}

// The camera starts after the launch. The same path runs left for a sniff.
// Distances on the trail are in steps, vertical offsets are in figure heights.
export function motion(hop: Hop, elapsed: number) {
  const {from,to} = hop
  const dir = to-from
  const wind = smooth(elapsed/RELEASE)
  const flight = clamp((elapsed-RELEASE)/(TOUCHDOWN-RELEASE),0,1)
  const land = clamp((elapsed-TOUCHDOWN)/(DURATION-TOUCHDOWN),0,1)
  const arc = 4*flight*(1-flight)
  const follow = smooth((flight-.12)/.88)
  const travel = flight*(1.45-.45*flight)
  const change = smooth((flight-.1)/.76)
  const squash = .16*wind*(1-smooth(flight*6)) + .095*Math.sin(land*Math.PI*2)*(1-land)
  return {
    source:from, direction:dir, camera:from + dir*follow, position:from + dir*travel, arc, flight, land, squash,
    lift:.27*arc + .043*Math.sin(land*Math.PI)**2,
    size:1-.24*arc, tilt:dir*(-5*wind*(1-flight)+12*arc),
    fraction:dir>0 ? change : 1-change,
    inhale:elapsed < RELEASE ? wind : 0,
  }
}
export type Motion = ReturnType<typeof motion>

export function layout(w:number,h:number) {
  // In portrait the road curves up into the distance, keeping both
  // neighboring platforms in view without shrinking the main construction.
  const tall=h>w*1.26
  const size=Math.min((tall ? .84 : .94)*w,.85*h)
  const spacing=tall ? .33*w : Math.max(w*.38, size*.64)
  const rise=tall ? Math.min(.98*size,.85*h-.35*size) : 0
  return {w,h,size,spacing,rise, floor:h*.85, x:w/2}
}
export type Layout = ReturnType<typeof layout>
