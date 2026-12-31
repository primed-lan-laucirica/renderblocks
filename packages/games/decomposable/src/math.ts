/** Positive whole numbers, counted in unit blocks. Each shape is one
 * unordered factor pair or triple. Turns of the same model cost no step. */
export const LIMIT = 1_000_000
export type Shape = readonly [number,number] | readonly [number,number,number]
export const numbers=(length:number,f:(n:number)=>number)=>Array.from({length},(_,i)=>f(i+1))
export const collections={
  Picks: [64,12,36,8,24,27,16,18,32,48,60,72,81,96,100,120,125,144,180,216,240,256,360,512,720,729,900,1000,1296,1728,2025,4096,8000,10000,27000,32768,46656,1000000],
  Hundred: numbers(100,i=>i),
  Doubles: numbers(20,i=>2**(i-1)),
  Squares: numbers(100,i=>i*i),
  Cubes: numbers(100,i=>i**3),
  Both: numbers(10,i=>i**6),
}
export type Collection=keyof typeof collections
export const tabs=Object.keys(collections) as Collection[]
export const fmt=(n:number)=>n.toLocaleString('en-US')
export function valid(n:number) {return Number.isSafeInteger(n)&&n>0&&n<=LIMIT}

export function primes(n:number) {
  if(!valid(n)) return []
  const parts:number[]=[]
  for(let p=2;p*p<=n;p++) while(n%p===0) {parts.push(p); n/=p}
  if(n>1) parts.push(n)
  return parts
}

export function product(d:readonly number[]) {return d.reduce((a,b)=>a*b,1)}
export const same=(d:Shape)=>d.every(n=>n===d[0])
export const power=(d:Shape)=>same(d) ? d[0]+(d.length===2?'²':'³') : ''
export const expression=(d:Shape)=>d.map(fmt).join(' × ')
export const brief=(d:Shape)=>power(d)||expression(d)
export const key=(d:Shape)=>d.join('x')
export const perGroup=(d:Shape)=>product(d.slice(1))

const superscript=(n:number)=>String(n).replace(/\d/g,d=>'⁰¹²³⁴⁵⁶⁷⁸⁹'[+d])
/** The highest whole exponent. For example 64 is also 2⁶. */
export function asPower(n:number) {
  const parts=primes(n)
  for(let e=parts.length;e>=2;e--) {
    if(parts.length%e) continue
    const root=Math.round(n**(1/e))
    if(root**e===n) return root+superscript(e)
  }
  return ''
}

export function shapes(n:number,collection?:Collection):Shape[] {
  if(!valid(n)) return []
  const flat:Shape[]=[], solid:Shape[]=[]
  for(let a=2;a*a<=n;a++) {
    if(n%a) continue
    const area=n/a
    flat.push([a,area])
    for(let b=a;b*b<=area;b++) if(area%b===0) solid.push([a,b,area/b])
  }
  flat.reverse()
  solid.sort((a,b)=>(a[2]!-a[0])-(b[2]!-b[0])||b[0]-a[0])
  // Start with the most square array and the most compact solid beside it.
  // Start the Cubes collection with the cube even for sixth powers.
  const out:Shape[]=[]
  if(solid.length && same(solid[0]) && (!same(flat[0])||collection==='Cubes')) out.push(solid.shift()!)
  for(let i=0;i<Math.max(flat.length,solid.length);i++) {
    if(flat[i]) out.push(flat[i])
    if(solid[i]) out.push(solid[i])
  }
  // Count a line as n individual blocks. It also makes 1 and primes playable.
  out.push([n,1])
  return out
}

export function neighbor(list:Shape[],d:Shape,dir:-1|1) {
  if(list.length<2) return
  const i=list.findIndex(s=>key(s)===key(d))
  return list[(i+dir+list.length)%list.length]
}

export type Place={n:number;d:Shape;count:number}
export function place(n:number,d=shapes(n)[0]):Place {return {n,d,count:d[0]}}
export function restore(raw:string|null):Place {
  try {
    const {n,id,count}=JSON.parse(raw??'null')
    if(valid(n)) {
      const all=shapes(n)
      const d=all.find(x=>key(x)===id)??all[0]
      return {n,d,count:Number.isInteger(count)&&count>=0&&count<=d[0]?count:d[0]}
    }
  } catch { /* Start on the two sixth-power constructions. */ }
  return place(64)
}
export function save({n,d,count}:Place) {return JSON.stringify({n,id:key(d),count})}

export const dimensionName=(d:Shape)=>d.length===3?'layers':d[1]===1?'blocks':'rows'
/** x = across, y = up, z = towards us. In a slab the bottom row is
 * group zero. In a solid each horizontal layer has b × c units. */
export type Size={x:number;y:number;z:number}
export function extent(d:Shape):Size {
  if(d.length===2&&d[1]===1) return {x:d[0],y:1,z:1}
  return {x:d.at(-1)!,y:d[0],z:d.length===3?d[1]:1}
}
export function unit(i:number,box:Size):Size {
  return {x:i%box.x,y:Math.floor(i/(box.x*box.z)),z:Math.floor(i/box.x)%box.z}
}

/** Keep the three axes in place as factors move. Even a flat array has
 * depth one. Moving a factor into that tray makes a box. */
export type Groups=readonly [number,number,number]
export function groupsFor(d:Shape):Groups {
  const {x,y,z}=extent(d)
  return [y,z,x]
}

/** The explorer lists rotations only once. The work surface keeps them. */
export function canonical(groups:Groups):Shape {
  const [a,b,c]=[...groups].sort((x,y)=>x-y)
  if(b===1) return [c,1]
  return a===1?[b,c]:[a,b,c]
}

export type Piece={bin:number;at:number}
export function transfer(groups:Groups,piece:Piece,to:number):Groups {
  const p=primes(groups[piece.bin])[piece.at]
  if(!p||!Number.isInteger(to)||to<0||to>=3||piece.bin===to) return groups
  const result:[number,number,number]=[...groups]
  result[piece.bin]/=p
  result[to]*=p
  return result
}
