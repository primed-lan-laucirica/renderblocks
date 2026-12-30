import { expect, it } from 'vitest'
import { dist } from './math'
import { activities, halfText, initial, magnification, measure, revolution, route } from './sequences'

it('adds turns without dropping the last part of a step across zero',()=>{
  expect(revolution(12,30)).toMatchObject({total:360,turns:1})
  expect(revolution(13,30).wedges).toEqual([{index:12,from:0,size:30}])
  expect(revolution(5,100).wedges).toEqual([{index:3,from:0,size:40},{index:4,from:40,size:100}])
  expect(revolution(10000,1).wedges.length).toBeLessThanOrEqual(360)
})

it.each([[120,3],[90,4],[72,5],[60,6],[45,8],[36,10],[144,5],[1,360]])(
  'a %i degree turn first closes after %i sides',(angle,period)=>{
    const state={step:period,angle,length:5}
    const path=route(state)
    expect(path.closed).toBe(true)
    expect(path.period).toBe(period)
    expect(path.tip).toEqual(path.trace[0])
    expect(route({...state,step:period-1}).closed).toBe(false)
    path.trace.slice(1).forEach((p,i)=>expect(dist(path.trace[i],p)).toBeCloseTo(dist(path.trace[0],path.trace[1])))
    expect(route({...state,step:period*10}).trace).toHaveLength(period+1)
  })

it('distinguishes a star from a pentagon and changes the unit length',()=>{
  const pentagon={step:5,length:4,angle:72}
  const star={...pentagon,angle:144}
  expect(measure('draw',pentagon)[1]).toContain('Pentagon')
  expect(measure('draw',star)[1]).toContain('5-point star')
  expect(measure('draw',{...star,length:10})[0]).toContain('50 units')
})

it('retains every decimal place and gives finite results up to each limit',()=>{
  expect(halfText(0)).toBe('1')
  expect(halfText(20)).toBe('0.00000095367431640625')
  for(const {id,max} of activities){
    for(const step of [0,1,max]){
      const result=measure(id,{...initial(id),step})
      expect(result.join(' ')).not.toMatch(/NaN|Infinity|undefined/)
    }
  }
})

it('keeps the two halves of each visible section countable during bisection',()=>{
  for(let step=1;step<=12;step++){
    const zoom=magnification('bisect',step)
    const before=2**(step-1)/zoom
    const after=2**step/zoom
    expect(after).toBe(before*2)
    expect(after).toBeLessThanOrEqual(64)
  }
})
