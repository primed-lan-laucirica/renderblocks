import { describe, expect, it } from 'vitest'
import { apply, COLORS, faceRotation, FACES, grid, poses, scramble, solved, turn, type Face, type Size } from './cube'
import { blank, capture, captured, order, reconstruct, replaceFace, scanPose, Stability } from './scan'
import { detect, FRAME_SIZE, guide, mapping, scanHint, type Frame, type Quad } from './vision'
import { observe, Tracker } from './tracker'
import { validate } from './pieces'
import { lesson, solve } from './solver'

const sizes: Size[] = [2,3,4]
function seeded(seed: number) {
  return () => (seed = (Math.imul(seed,1664525) + 1013904223) >>> 0) / 4294967296
}
function frame(): Frame {
  const width=FRAME_SIZE
  return {width,height:width,data:new Uint8ClampedArray(width*width*4)}
}
/** Synthetic lens, independent of detection. Sample dense projected squares
 * with shadows, dark plastic gaps and sensor noise into a raw image. */
function show(img: Frame, cells: string, n: Size, quad: Quad, brightness=1, gap=0.085) {
  const project=mapping(quad), rand=seeded(166)
  const colors=[...cells].map(f => COLORS[f].slice(1).match(/../g)!.map(h=>parseInt(h,16)))
  for (let y=0;y<420;y++) for (let x=0;x<420;x++) {
    const u=x*n/420, v=y*n/420
    const [a,b]=project(x/420,y/420)
    if (a<0 || b<0 || a>=img.width || b>=img.height) continue
    const i=4*(Math.floor(a)+Math.floor(b)*img.width)
    const sticker=Math.min(u%1,v%1,1-u%1,1-v%1)>gap
    const rgb=colors[Math.floor(v)*n+Math.floor(u)]
    for (let k=0;k<3;k++) img.data[i+k]=(sticker ? rgb[k] : 19)*brightness*(0.84+0.15*u/n)+rand()*8
    img.data[i+3]=255
  }
  return img
}

describe('on-device colour and orientation sensing', () => {
  for (const n of sizes) {
    it('finds a ' + n + '×' + n + ' face off-centre and under perspective and reconstructs the whole scramble', () => {
      const state=apply(solved(n),n,scramble(n,23,seeded(784+n)))
      let scan=blank(n)
      for (const f of order) {
        const cells=grid(state,n,f)
        const q: Quad=[[46,23],[221,51],[191,231],[18,187]]
        const result=detect(show(frame(),cells,n,q,0.77),n)
        expect(result.view.F).toBe(cells)
        scan=capture(scan,n,scanPose[f],result.view.F!)
      }
      expect(captured(scan,n)).toEqual(order)
      expect(scan).toBe(state)
      expect(reconstruct(scan,n).issue).toBeNull()
      expect(solve(scan,n).start).toBe(state)
    })
    it('recognizes all six uniform, separated ' + n + '×' + n + ' faces but not an empty wall', () => {
      for (const f of FACES) {
        const cells=f.repeat(n*n)
        expect(detect(show(frame(),cells,n,guide(FRAME_SIZE)),n).view.F).toEqual(cells)
      }
      const empty = frame()
      empty.data.fill(222)
      expect(detect(empty,n).confidence).toBe(0)
    })
  }
  it('uses a second face when two grids share an edge', () => {
    const a: Quad=[[14,46],[140,33],[140,211],[14,192]]
    const b: Quad=[[140,33],[242,56],[242,184],[140,211]]
    const img=frame()
    show(img,'FRFLBDULU',3,a)
    show(img,'LLRDFRUBD',3,b)
    const detected=detect(img,3), {view}=detected
    expect(scanHint(detected)).toBe('Show one side straight on')
    expect(Object.values(view).sort()).toEqual(['FRFLBDULU','LLRDFRUBD'].sort())
  })
  it('does not combine middle columns at the edge of a 4×4, even with a merged pair of stickers',()=>{
    const a:Quad=[[19,51],[132,42],[132,214],[19,205]]
    const b:Quad=[[132,42],[238,51],[238,205],[132,214]]
    const img=frame(), left='BLBFBFRBFFFFDRLD',right='URBBUUBFULUUBLFD'
    show(img,left,4,a)
    show(img,right,4,b)
    for(let y=67;y<70;y++) for(let x=200;x<222;x++) {
      img.data.set([30,101,210,255],4*(y*256+x))
    }
    const seen=detect(img,4)
    expect(seen.main).toBeDefined()
    expect([left,right]).toContain(seen.main!.cells)
    if (seen.other) expect(Object.values(seen.view).sort()).toEqual([left,right].sort())
  })
  it('refuses a sticker-sized obstruction crossing a seam',()=>{
    const img=show(frame(),'DDUFFFFRL',3,guide(FRAME_SIZE))
    for(let y=97;y<157;y++) for(let x=0;x<102;x++) img.data.set([219,149,108,255],4*(y*256+x))
    expect(detect(img,3).view.F).toBeUndefined()
  })
  it('drops a blocked sticker, restarts stability after motion and prevents duplicate capture', () => {
    const img=show(frame(),'FRFLBDULU',3,guide(FRAME_SIZE))
    for(let y=95;y<160;y++) for(let x=95;x<160;x++) img.data.fill(0,4*(y*256+x),4*(y*256+x+1))
    expect(detect(img,3).confidence).toBe(0)
    const gate=new Stability()
    expect([0,190,360,550].map(t => gate.sample('good',t))).toEqual([false,false,false,true])
    gate.reset('good')
    expect(gate.sample('good',2500)).toBe(false)
    expect(gate.sample(null,2700)).toBe(false)
    expect(gate.sample('other',2800)).toBe(false)
  })
  it('restarts the hold after a camera stalls and checks face angle separately from recognition',()=>{
    const gate=new Stability()
    for(const t of [0,150,340,1150]) expect(gate.sample('found',t)).toBe(false)
    const s='DDURFFFRL'
    const clear=detect(show(frame(),s,3,guide(FRAME_SIZE)),3)
    expect(scanHint(clear)).toBe('')
    expect(scanHint({...clear,main:{...clear.main!,width:76}})).toBe('Bring the cube closer')
    expect(scanHint({...clear,main:{...clear.main!,roll:.75}})).toBe('Show one side straight on')
  })
  it('corrects only a uniquely resolvable face rotation', () => {
    const s=apply(solved(3),3,scramble(3,32,seeded(39)))
    const wrong=replaceFace(s,3,'R',faceRotation(grid(s,3,'R'),3))
    expect(validate(wrong,3)).toBeTruthy()
    expect(reconstruct(wrong,3)).toEqual({state:s,issue:null,adjusted:['R']})
  })
})

describe('confidence-gated imitation', () => {
  const faces: Face[]=['F','R','U']
  for (const n of sizes) it('separates expected turns, mistakes and regrips on size ' + n, () => {
    const s=apply(solved(n),n,scramble(n,22,seeded(644+n)))
    const tracker=new Tracker(s,n)
    expect(tracker.read({},'R').status).toBe('lost')
    expect(tracker.read({F:'?'.repeat(n*n)},'R').status).toBe('lost')
    expect(tracker.read(observe(s,n,[],faces),'R').status).toBe('aligned')
    const pose=poses[4]
    expect(tracker.read(observe(s,n,pose,faces),'R').status).toBe('regrip')
    expect(tracker.state).toBe(s)
    const wrong=turn(s,n,"R'")
    expect(tracker.read(observe(wrong,n,pose,faces),'R')).toMatchObject({status:'unexpected',move:"R'",state:wrong})
    expect(tracker.read(observe(s,n,pose,faces),'R')).toMatchObject({status:'correct',move:'R',state:s})
  })
  it('never credits the hidden back layer on a front view alone', () => {
    const s=solved(3),t=new Tracker(s,3)
    expect(t.read(observe(turn(s,3,'B'),3,[]),'B').status).toBe('hidden')
    expect(t.state).toBe(s)
  })
  it('follows a full demonstration one visual confirmation at a time', () => {
    const p=lesson(3,1),t=new Tracker(p.start,3)
    p.moves.forEach((m,i) => expect(t.read(observe(p.states[i+1],3,[],faces),m).status).toBe('correct'))
    expect(t.state).toBe(solved(3))
  })
})
