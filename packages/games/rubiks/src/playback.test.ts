import { describe, expect, it } from 'vitest'
import { apply, complete, grid, invert, poses, relative, solved, token, turn, type Size } from './cube'
import { Connection, facing, ready, sync } from './link'
import { changeMode, confirm, currentMove, done, finish, jump, manual, mirror, player, repeat, restart, shown, step, toggle } from './playback'
import { correction, lesson, solve } from './solver'
import { observe, Tracker } from './tracker'

describe('teacher transport',()=>{
  const p=lesson(3,1)
  it('watches continuously, pauses without seeking, and restarts',()=>{
    let s=toggle(player(p,'Watch'))
    expect(toggle(toggle(s))).toEqual(s)
    for (const m of p.moves) {
      expect(s.playing).toBe(true)
      expect(currentMove(s)).toBe(m)
      s=finish(s)
    }
    expect(done(s)).toBe(true)
    expect(s.playing).toBe(false)
    expect(shown(s)).toBe(solved(3))
    expect(toggle(s)).toMatchObject({index:0,playing:true})
    expect(restart(s)).toMatchObject({index:0,playing:false})
  })
  it('steps forward or reverses exactly one move from a lesson',()=>{
    let s=player(p)
    s=finish(toggle(s))
    expect(s).toMatchObject({playing:false,index:1})
    expect(shown(s)).toBe(p.states[1])
    s=step(s,-1)
    expect(currentMove(s)).toBe(invert(p.moves[0]))
    s=finish(s)
    expect(shown(s)).toBe(p.start)
    expect(finish(step(changeMode(s,'Watch'),1))).toMatchObject({playing:false,index:1})
  })
  it('loops just the selected move, sequence, stage or full solve',()=>{
    const p=solve(apply(solved(3),3,token("U D' F2 L R2 B D2 L'")),3)
    const at=p.sequences[1].begin
    for (const scope of ['move','sequence','stage','all'] as const) {
      let s=repeat(player(p),scope,at)
      const {begin,end}=s.loop
      expect(begin<=at && at<end).toBe(true)
      expect(restart(s)).toMatchObject({index:begin,playing:false})
      if(scope==='move') expect(end).toBe(at+1)
      if(scope==='stage') expect(p.sequences.filter(q=>q.begin>=begin && q.end<=end).every(q=>q.stage===p.sequences[1].stage)).toBe(true)
      if(scope==='all') expect(end).toBe(p.moves.length)
      for (let i=begin;i<end;i++) s=finish(s)
      expect(s).toMatchObject({playing:true,mode:'Repeat',index:begin})
    }
  })
  it('permits swiping at any position and immediately replans from the new state',()=>{
    const next=finish(manual(jump(player(p),2),'F'))
    expect(next.p.start).toBe(turn(p.states[2],3,'F'))
    expect(complete(next.p.states.at(-1)!,3)).toBe(true)
    expect(next.mode).toBe('Follow')
  })
})

describe('live imitation',()=>{
  const p=lesson(3,1)
  const begin=()=>toggle(player(p,'Imitate'))
  it('shows the result and waits. No manual button can manufacture a camera confirmation',()=>{
    const s=finish(begin())
    expect(s).toMatchObject({waiting:true,index:0,confirmed:false})
    expect(shown(s)).toBe(p.states[1])
    expect(step(s,1)).toMatchObject({mode:'Follow',index:1,confirmed:false})
    expect(step(s,-1)).toMatchObject({mode:'Follow',index:1,backwards:true,confirmed:false})
    expect(confirm(s,p.start)).toBe(s)
    const paused=toggle(s)
    expect(confirm(paused,p.states[1])).toBe(paused)
    expect(confirm(s,p.states[1])).toMatchObject({index:1,playing:true,waiting:false})
  })
  it('latches an early correct turn only until its demonstration ends',()=>{
    const s=confirm(begin(),p.states[1])
    expect(s).toMatchObject({confirmed:true,index:0})
    expect(finish(s)).toMatchObject({confirmed:false,index:1})
  })
  it('withholds credit and freezes the teacher when occluded or ambiguous',()=>{
    const s=begin(), c=new Connection(p.start,3,[])
    const image={view:observe(p.start,3,[]),confidence:1}
    for (const t of [0,90,175]) expect(ready(s,c.frame(image,t,s))).toBe(false)
    expect(ready(s,c.frame(image,260,s))).toBe(true)
    expect(ready(s,c.frame({...image,confidence:0.5},360,s))).toBe(false)
    expect(ready(s,c.frame(image,460,s))).toBe(false)
    const t=new Tracker(p.start,3)
    expect(t.read(observe(turn(p.start,3,'F'),3,[]),'F').status).toBe('hidden')
    expect(t.state).toBe(p.start)
    expect(t.pose).toEqual([])
  })
  it('repairs an unexpected turn without skipping the original move',()=>{
    const s=finish(begin()), tracker=new Tracker(p.start,3)
    const wrong=turn(p.start,3,'U')
    const read=tracker.read(observe(wrong,3,[],['F','R']),'R')
    const repair=sync(s,read)
    expect(repair.p.start).toBe(wrong)
    expect(repair.p.moves).toEqual(["U'",...p.moves])
    expect(repair.p.states[1]).toBe(p.start)
  })
  it('does not tell the learner to undo the first quarter of a double turn',()=>{
    for(const m of ['R',"R'"]) {
      const p=solve(turn(solved(3),3,'R2'),3)
      const repair=correction(p,0,m)
      expect(repair.moves).toEqual([m])
      expect(repair.states[1]).toBe(solved(3))
    }
  })
  it('mirrors free exploration without teaching an inverse until the learner presses Play',()=>{
    const live=mirror(begin(),p.start)
    const t=new Tracker(p.start,3)
    const state=turn(p.start,3,'M')
    const next=sync(live,t.read(observe(state,3,[],['F','R'])))
    expect(shown(next)).toBe(state)
    expect(next).toMatchObject({live:true,playing:false,mode:'Imitate'})
    expect(complete(next.p.states.at(-1)!,3)).toBe(true)
    expect(toggle(next)).toMatchObject({live:false,playing:true,mode:'Imitate'})
  })
  it('changes between camera and learner coordinates without mirroring twists',()=>{
    for(const pose of poses) {
      const back=facing(pose,true)
      expect(facing(back,true)).toEqual(pose)
      expect(relative("R'",back)).toBe(relative(relative("R'",pose),['y2']))
    }
  })
  for (const n of [2,3,4] as Size[]) it('synchronizes all the way through a '+n+'×'+n+' demonstration',()=>{
    const p=lesson(n,n===4?4:1), c=new Connection(p.start,n,[])
    let s=toggle(player(p,'Imitate'))
    let now=0
    for (const [i] of p.moves.entries()) {
      const image={view:observe(p.states[i+1],n,[],['F','R','U']),confidence:1}
      s=finish(s)
      for(let j=0;j<4;j++) s=sync(s,c.frame(image,now+=96,s))
      expect(s.index).toBe(i+1)
      expect(grid(shown(s),n,'F')).toBe(image.view.F)
    }
    expect(done(s)).toBe(true)
    expect(s.playing).toBe(false)
  })
})
