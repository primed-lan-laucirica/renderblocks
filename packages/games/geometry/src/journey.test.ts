import { expect, it } from 'vitest'
import { DURATION, layout, motion, RELEASE, TOUCHDOWN } from '@renderblocks/scene/journey'
import { revolution } from './sequences'

it.each([1,-1])('winds up, flies, then settles one step in direction %i',direction=>{
  const hop={from:4,to:4+direction}
  const start=motion(hop,0)
  const inhale=motion(hop,RELEASE)
  const high=motion(hop,(RELEASE+TOUCHDOWN)/2)
  const hit=motion(hop,TOUCHDOWN)
  const rest=motion(hop,DURATION)
  expect(start.position).toBe(4)
  expect(inhale.position).toBe(4)
  expect(inhale.squash).toBeGreaterThan(0)
  expect(high.lift).toBeGreaterThan(.2)
  expect((high.position-high.camera)*direction).toBeGreaterThan(.2)
  expect(high.fraction).toBeCloseTo(.5,1)
  expect(hit.position).toBe(hop.to)
  expect(hit.camera).toBe(hop.to)
  expect(rest.lift).toBeCloseTo(0)
  expect(rest.squash).toBe(0)
  expect(rest.fraction).toBe(direction>0?1:0)
})

it('keeps the previous landing in the portrait scene',()=>{
  const {x,spacing,floor,rise,size}=layout(390,600)
  expect(x-spacing-.16*size).toBeGreaterThan(0)
  expect(floor-rise-.32*size).toBeGreaterThan(0)
  expect(rise).toBeGreaterThan(.9*size)
})

it('sweeps just the unfinished portion of a turn during a flight',()=>{
  expect(revolution(2.5,30).wedges.map(w=>w.size)).toEqual([30,30,15])
  expect(revolution(3.8,100).wedges.map(w=>w.size)).toEqual([20])
})
