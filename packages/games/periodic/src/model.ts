import type { Atom } from './elements'

export type Particle = 'p' | 'n' | 'e'
type Point = { x:number, y:number, z:number }
export type Nucleon = Point & { kind:'p'|'n' }
export type Slot = { level:number, index:number, count:number }
export type Transfer = { from?:Slot, to?:Slot }

const distance = (x:number,y:number,z:number) => Math.hypot(x-.09,y-.11,z-.19)
const lattice:Point[] = []
// Equal spheres on a close-packed lattice. The small offset breaks ties on
// the outside layer, so successive isotopes keep the same compact centre.
for(let z=-7;z<=7;z++) for(let y=-7;y<=7;y++) for(let x=-7;x<=7;x++) {
  if((x+y+z)%2===0) lattice.push({x,y,z})
}
lattice.sort((a,b)=>distance(a.x,a.y,a.z)-distance(b.x,b.y,b.z))

export function nucleus(a:Atom) {
  const points = lattice.slice(0,a.mass)
  const center = points.reduce((c,p)=>({x:c.x+p.x/a.mass,y:c.y+p.y/a.mass,z:c.z+p.z/a.mass}),{x:0,y:0,z:0})
  const sites:{ p:Nucleon[], n:Nucleon[] } = { p:[], n:[] }
  const r = .745
  let extent = r
  for (const p of points) {
    const x=p.x-center.x, y=p.y-center.y, z=p.z-center.z
    extent = Math.max(extent,Math.hypot(x,y,z)+r)
    // Keep existing particles near their original positions when Z changes.
    const kind = sites.p.length<a.z && (sites.p.length<=sites.n.length*.78 || sites.n.length>=a.mass-a.z) ? 'p' : 'n'
    sites[kind].push({kind,x,y,z})
  }
  return { ...sites,r,extent }
}

// Keep electrons where possible, move extras into newly occupied subshells,
// then attach only genuinely new electrons to the incoming flight path.
export function transfers(a:Atom,b:Atom) {
  const paired:Transfer[]=[], loose:Slot[]=[], empty:Slot[]=[]
  for(let i=0;i<Math.max(a.shells.length,b.shells.length);i++) {
    const n=a.shells[i]??0, m=b.shells[i]??0
    for(let j=0;j<Math.max(n,m);j++) {
      const from={level:i,index:j,count:n}, to={level:i,index:j,count:m}
      if (j>=n) empty.push(to)
      else if(j>=m) loose.push(from)
      else paired.push({from,to})
    }
  }
  for(let i=0;i<Math.max(loose.length,empty.length);i++) paired.push({from:loose[i],to:empty[i]})
  return paired
}

export function transition(a:Atom,b:Atom) {
  const start=nucleus(a)
  return { a,b,start, end:a===b?start:nucleus(b), electrons:transfers(a,b) }
}
export type Transition = ReturnType<typeof transition>

// Group by fives inside rows of ten. Large nuclei get two tens per row,
// keeping all of the particles visible without losing the grouping.
export function arrayLayout(red:number,blue:number) {
  const columns=red+blue>124?20:Math.max(1,Math.min(10,Math.max(red,blue)))
  const rows=Math.ceil(red/columns)
  const gap=red && blue ? .55 : 0
  const height=rows+Math.ceil(blue/columns)+gap
  const coord=(i:number)=>i+Math.floor(i/5)*.24+Math.floor(i/10)*.21
  const width=coord(columns-1)+1
  const pitch=1.72/Math.max(width,height,2.4)
  return (i:number,second:boolean)=>({
    x:(coord(i%columns)+.5-width/2)*pitch,
    y:(Math.floor(i/columns)+(second?rows+gap:0)+.5-height/2)*pitch,
    r:.486*pitch,
  })
}

// Each column is one cancellation pair. Missing partners get a hollow slot.
// The order stays fixed as electrons arrive or leave at the end of the row.
export function balanceLayout(z:number,electrons:number) {
  const count=Math.max(z,electrons)
  const columns=Math.min(count,count>80?20:10)
  const rows=Math.ceil(count/columns)
  const coord=(i:number)=>i+Math.floor(i/5)*.2+Math.floor(i/10)*.23
  const pitch=1.72/Math.max(coord(columns-1)+1,2.25*rows,2.7)
  const width=coord(columns-1)
  return (i:number)=>({
    x:(coord(i%columns)-width*.5)*pitch,
    y:(Math.floor(i/columns)-(rows-1)*.5)*pitch*2.25,
    r:pitch*.429,
  })
}
