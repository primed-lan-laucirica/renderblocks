import { FACES, type Face, type Size } from './cube'
import type { Observation } from './tracker'

export interface Frame { width: number; height: number; data: Uint8ClampedArray }
export type Point = [number,number]
export type Quad = [Point,Point,Point,Point]
export interface SeenFace { cells: string; quad: Quad; score: number; width: number; center: Point; roll: number }
export interface Detection { view: Observation; main?: SeenFace; other?: SeenFace; confidence: number }
export const FRAME_SIZE = 256
export function guide(w: number): Quad {
  const a = Math.round(w*0.14), b = w-a
  return [[a,a],[b,a],[b,b],[a,b]]
}
const dist = (a: Point,b: Point) => Math.hypot(a[0]-b[0],a[1]-b[1])

/** Homography of the unit square, also used to extrapolate from the four
 * outside sticker centres. Handles perspective without assuming equal cells. */
export function mapping(q: Quad) {
  const [[x0,y0],[x1,y1],[x2,y2],[x3,y3]] = q
  const dx1=x1-x2, dx2=x3-x2, dy1=y1-y2, dy2=y3-y2
  const dx=x0-x1+x2-x3, dy=y0-y1+y2-y3
  const det=dx1*dy2-dx2*dy1
  const a=(dx*dy2-dx2*dy)/det, b=(dx1*dy-dx*dy1)/det
  return (u: number,v: number): Point => {
    const d = a*u+b*v+1
    return [(x0+(x1-x0+a*x1)*u+(x3-x0+b*x3)*v)/d,(y0+(y1-y0+a*y1)*u+(y3-y0+b*y3)*v)/d]
  }
}

export type RGB = [number,number,number]
export type Palette = Partial<Record<Face,RGB>>
const labels = ['?', ...FACES]
function hsv(r: number,g: number,b: number): RGB {
  const high = Math.max(r,g,b), d = high - Math.min(r,g,b)
  const h = !d ? 0 : high===r ? (g-b)/d : high===g ? (b-r)/d+2 : (r-g)/d+4
  return [(h<0 ? h+6 : h)*60, d/(high||1), high]
}
const hueGap = (a: number,b: number) => 180-Math.abs(Math.abs(a-b)-180)
export function classifier(palette: Palette = {}) {
  const trained = FACES.map((f,i) => palette[f] ? {id:i+1,hsv:hsv(...palette[f]!)} : null).filter(a => !!a)
  return (r: number,g: number,b: number) => {
    const [h,s,v] = hsv(r,g,b)
    if (v < 46) return 0
    let best = Infinity, guess = 0
    for (const {id,hsv:[hh,ss,vv]} of trained) {
      const delta = hueGap(h,hh)*Math.min(1,s*2,ss*2) + 34*Math.abs(s-ss) + 0.035*Math.abs(v-vv)
      if (delta < best) { best=delta; guess=id }
    }
    if (best < (trained.length === 6 ? 27 : 11)) return guess
    if (s < 0.23) return v > 100 ? 4 : 0
    if (s < 0.33) return 0
    if (h < 14 || h >= 325) return 5
    if (h < 40) return 2
    if (h < 79) return 1
    if (h < 174) return 3
    if (h < 263) return 6
    return 0
  }
}
export function centerRGB(frame: Frame): RGB {
  const sums = [0,0,0]
  let count = 0
  for (let y=-4;y<=4;y++) for (let x=-4;x<=4;x++) {
    const i = 4*((Math.floor(frame.height/2)+y)*frame.width + Math.floor(frame.width/2)+x)
    for (let c=0;c<3;c++) sums[c] += frame.data[i+c]
    count++
  }
  return sums.map(x => Math.round(x/count)) as RGB
}

interface Cell { center: Point; size: number }
function components(pixels: Uint8Array, w: number, n: Size) {
  const marks = pixels.slice(), todo = new Int32Array(marks.length)
  // Thin bridges from glare, sensor blur or antialiasing can join two
  // same-colour stickers into a single component. Erode just the mask
  // used for fitting. All colour votes still use the original pixels.
  for (let p=0;p<marks.length;p++) {
    const c=pixels[p]
    if (c && (pixels[p-1]!==c || pixels[p+1]!==c || pixels[p-w]!==c || pixels[p+w]!==c)) marks[p]=0
  }
  const cells: Cell[] = []
  const min = Math.max(7, w*0.17/n), max = w*1.04/n
  for (let i=0; i<marks.length; i++) {
    const id = marks[i]
    if (!id) continue
    let end = 1, sx=0, sy=0, x0=w, x1=0, y0=w, y1=0
    todo[0] = i
    marks[i] = 0
    for (let j=0; j<end; j++) {
      const p=todo[j], x=p%w, y=(p/w)|0
      sx+=x; sy+=y; x0=Math.min(x0,x); x1=Math.max(x1,x); y0=Math.min(y0,y); y1=Math.max(y1,y)
      if (x && marks[p-1]===id) { marks[p-1]=0; todo[end++]=p-1 }
      if (x<w-1 && marks[p+1]===id) { marks[p+1]=0; todo[end++]=p+1 }
      if (marks[p-w]===id) { marks[p-w]=0; todo[end++]=p-w }
      if (marks[p+w]===id) { marks[p+w]=0; todo[end++]=p+w }
    }
    const dx=x1-x0+1, dy=y1-y0+1, size=Math.sqrt(end)+2
    if (size<min || size>max || dx>dy*2.4 || dy>dx*2.4 || end < dx*dy*0.42) continue
    cells.push({center:[sx/end,sy/end],size})
  }
  return cells.sort((a,b) => b.size-a.size).slice(0,42)
}

function candidates(cells: Cell[], w: number, n: Size) {
  const candidates: { q: Quad; fit: number }[] = []
  for (const a of cells) {
    const close = cells.filter(b => {
      const ratio = dist(a.center,b.center)/((a.size+b.size)*0.5*(n-1))
      return ratio >= 0.68 && ratio <= 1.85 && b.size/a.size > 0.51 && b.size/a.size < 1.95
    })
    const right = close.filter(b => b.center[0]-a.center[0] > Math.abs(b.center[1]-a.center[1]))
    const down = close.filter(b => b.center[1]-a.center[1] > Math.abs(b.center[0]-a.center[0]))
    for (const b of right) for (const d of down) {
      const bx=b.center[0]-a.center[0], by=b.center[1]-a.center[1]
      const dx=d.center[0]-a.center[0], dy=d.center[1]-a.center[1]
      const len = Math.hypot(bx,by)*Math.hypot(dx,dy)
      if (bx*dy-by*dx < len*0.74) continue
      const predicted: Point = [b.center[0]+dx,b.center[1]+dy]
      let err = Math.min(0.35*Math.sqrt(len), a.size*0.89), c: Cell | undefined
      for (const other of cells) {
        const e = dist(predicted,other.center)
        if (e < err && other !== b && other !== d && other.size > a.size*0.5) { err=e; c=other }
      }
      if (!c) continue
      const m = mapping([a.center,b.center,c.center,d.center]), k=0.5/(n-1)
      const q: Quad = [m(-k,-k),m(1+k,-k),m(1+k,1+k),m(-k,1+k)]
      if (q.some(p => p.some(v => !Number.isFinite(v) || v < -w*0.06 || v > w*1.06))) continue
      const side=q.map((p,i)=>dist(p,q[(i+1)%4]))
      if (side.some((span,i)=>span>1.48*side[(i+2)%4])) continue
      const pitch = Math.sqrt(len)/(n-1)
      if (pitch*n < w*0.26) continue
      let count = 0
      for (let y=0;y<n;y++) for (let x=0;x<n;x++) {
        const pt=m(x/(n-1),y/(n-1))
        if (cells.some(g => dist(g.center,pt) < pitch*0.24)) count++
      }
      const fit=count/(n*n)
      if (fit < 0.61) continue
      // Looking down a vertical or horizontal edge can produce a run of
      // 2n aligned stickers. An n-wide strip *inside* that run has extra
      // aligned columns on BOTH sides and cannot be a physical face.
      const extendsPast = (vertical:boolean, j:number) => {
        let near=0
        for (let i=0;i<n;i++) {
          const pt=vertical ? m(i/(n-1),j/(n-1)) : m(j/(n-1),i/(n-1))
          if (cells.some(g=>dist(g.center,pt)<pitch*0.31)) near++
        }
        return near>=Math.ceil(0.6*n)
      }
      if ((extendsPast(false,-1) && extendsPast(false,n)) || (extendsPast(true,-1) && extendsPast(true,n))) continue
      candidates.push({q,fit})
    }
  }
  candidates.sort((a,b) => b.fit-a.fit)
  // The guide remains usable for stickerless cubes with almost no gaps.
  candidates.length = Math.min(40,candidates.length)
  candidates.push({q:guide(w), fit:0})
  return candidates
}

const offsets: Point[] = [[0,0],[-0.23,-0.23],[-0.23,0.23],[0.23,-0.23],[0.23,0.23],[-0.29,0],[0.29,0],[0,-0.29],[0,0.29]]
function inspect(pixels: Uint8Array,w: number,n: Size,q: Quad,fit: number): SeenFace | null {
  const map=mapping(q)
  const sample = (x: number,y: number) => {
    const [a,b] = map(x/n,y/n)
    return a>=0 && b>=0 && a<w && b<w ? pixels[(b|0)*w+(a|0)] : 0
  }
  let agreement=0, cells='', boundaries=0
  for (let y=0;y<n;y++) for (let x=0;x<n;x++) {
    const votes = new Uint8Array(7)
    for (const [u,v] of offsets) votes[sample(x+0.5+u,y+0.5+v)]++
    let top=1
    for (let i=2;i<=6;i++) if (votes[i]>votes[top]) top=i
    if (votes[top]<7) return null
    agreement += votes[top]/offsets.length
    if (x && (labels[top] !== cells.at(-1) || [-0.05,0,0.05].some(t => !sample(x+t,y+0.5)))) boundaries++
    if (y && (labels[top] !== cells.at(-n) || [-0.05,0,0.05].some(t => !sample(x+0.5,y+t)))) boundaries++
    cells+=labels[top]
  }
  const separation=boundaries/(2*n*(n-1))
  if (separation < 0.44 && fit < 0.8) return null
  if (fit<1) {
    // Check seams from both sides. A finger can look orange or white
    // while covering a sticker and the seam to the next one. Do not
    // treat a consistent skin-coloured patch as a sticker.
    let gaps=0, broken=0
    for (let y=0;y<n;y++) for (let x=0;x<n;x++) for (const vertical of [false,true]) {
      if (vertical ? !y : !x) continue
      const prev=cells[y*n+x-(vertical?n:1)], curr=cells[y*n+x]
      let dark=0, mismatch=0
      for (const j of [0.23,0.5,0.77]) {
        const at=(d:number)=>sample(x+(vertical?j:d),y+(vertical?d:j))
        if (!at(0) || !at(-0.045) || !at(0.045)) dark++
        const a=at(-0.155),b=at(0.155)
        if ((a && labels[a]!==prev) || (b && labels[b]!==curr)) mismatch++
      }
      if (mismatch>=2) return null
      if (dark>=2) gaps++
      if (dark===0) broken++
    }
    if (gaps>=1.42*n*(n-1)) {
      if (broken) return null
      for (let j=0;j<n;j++) {
        // An object coming in from outside can cover a whole sticker
        // and leave the interior seams intact. Check the silhouette.
        for (const edge of [
          (t:number)=>sample(t,j+0.5), (t:number)=>sample(n-t,j+0.5),
          (t:number)=>sample(j+0.5,t), (t:number)=>sample(j+0.5,n-t),
        ]) {
          const c=edge(0.5)
          if (c && [-0.18,-0.08,-0.04,0,0.04,0.08,0.18].every(t=>edge(t)===c)) return null
        }
      }
    }
  }
  const width=(dist(q[0],q[1])+dist(q[0],q[3]))/2
  const score=0.54*agreement/(n*n) + 0.32*separation + 0.14*fit
  return {cells,quad:q,score,width,center:map(0.5,0.5),roll:Math.atan2(q[1][1]-q[0][1],q[1][0]-q[0][0])}
}

/** Guided capture expects one upright, roughly square face. Oblique
 * views are still useful while following a known cube in real time. */
export function scanHint(d:Detection):string {
  const main=d.main
  if (!main) return 'Find the grid'
  if (main.width<86) return 'Bring the cube closer'
  const [a,b,c,e]=main.quad
  const ratio=(dist(a,b)+dist(c,e))/(dist(a,e)+dist(b,c))
  if (d.other || ratio<0.79 || ratio>1.27 || Math.abs(main.roll)>0.48) return 'Show one side straight on'
  if (d.confidence<0.8) return 'Hold the cube steady'
  return ''
}

const adjacent: Face[] = ['U','R','D','L']
function neighbor(a: SeenFace,b: SeenFace) {
  if (dist(a.center,b.center)<a.width*0.52) return
  for (let i=0;i<4;i++) {
    const error = dist(a.quad[i],b.quad[(i+3)%4]) + dist(a.quad[(i+1)%4],b.quad[(i+2)%4])
    if (error < a.width*0.38) return adjacent[i]
  }
}

/** Only a square thumbnail in RAM is passed here. The result contains
 * colour IDs and geometry, never camera pixels. */
export function detect(frame: Frame, n: Size, palette: Palette = {}): Detection {
  const {width:w,data} = frame
  const pixels=new Uint8Array(w*w)
  const classify=classifier(palette)
  for (let i=0;i<w*w;i++) pixels[i]=classify(data[4*i],data[4*i+1],data[4*i+2])
  const faces: SeenFace[] = []
  for (const {q,fit} of candidates(components(pixels,w,n),w,n)) {
    const result=inspect(pixels,w,n,q,fit)
    if (result && result.score >= 0.76) faces.push(result)
  }
  // A complete projected face generally has the largest intact grid.
  // The middle of a corner-on view is *between* faces. Center-bias
  // would push the detector toward that tempting, but invalid, strip.
  const quality = (r: SeenFace) => r.width/w + Math.min(r.score,0.94) + 0.2*Math.max(0,r.score-0.94)
  faces.sort((a,b) => quality(b)-quality(a))
  const main=faces[0]
  if (!main) return {view:{},confidence:0}
  // Prefer two complete, adjoining grids over a tempting "face" formed
  // from the middle columns of both sides of a cube held on a corner.
  for (const front of faces) for (const other of faces) {
    const next=neighbor(front,other)
    if (next && front.score >= 0.83 && other.score >= 0.83) {
      // Near an edge-on tie, keep the same reference face instead of
      // flipping the notation on tiny changes in apparent face size.
      const swap=other.width>=front.width*0.82 && (next==='D' || next==='L')
      const main=swap ? other : front, side=swap ? front : other
      const where=swap ? next==='D' ? 'U' : 'R' : next
      const view: Observation = {F:main.cells,[where]:side.cells}
      return {main,other:side,view,confidence:Math.min(main.score,side.score)}
    }
  }
  // Conflicting overlapping grids have no reliable single front. A
  // fresh angle is better than mutating the twin on that evidence.
  for (const other of faces.slice(1)) {
    if (other.cells===main.cells || quality(main)-quality(other)>0.062) continue
    const delta=dist(main.center,other.center)/main.width
    if (delta<0.76) return {view:{},confidence:0}
  }
  return {main,view:{F:main.cells},confidence:main.score}
}
