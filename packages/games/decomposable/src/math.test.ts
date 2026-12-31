import { expect,it } from 'vitest'
import { parcels } from './blocks'
import { LIMIT,asPower,collections,extent,key,neighbor,perGroup,place,primes,product,restore,save,shapes,unit } from './math'

it('puts the same 64 blocks into a square, cube, strips and layers',()=>{
  const all=shapes(64)
  expect(all.slice(0,2)).toEqual([[8,8],[4,4,4]])
  expect(all.map(key).sort()).toEqual(['8x8','4x4x4','2x4x8','2x2x16','4x16','2x32','64x1'].sort())
  expect(asPower(64)).toBe('2⁶')
  expect(asPower(729)).toBe('3⁶')
  expect(asPower(216)).toBe('6³')
  expect(asPower(12)).toBe('')
  expect(shapes(12)).toEqual([[3,4],[2,2,3],[2,6],[12,1]])
  expect(primes(64)).toEqual([2,2,2,2,2,2])
  expect(primes(1)).toEqual([])
})
it('includes every factor pair and box exactly once regardless of orientation',()=>{
  const expected=new Map<number,number>()
  for(let a=1;a<=300;a++) for(let b=1;b<=a&&b*a<=300;b++) {
    expected.set(a*b,(expected.get(a*b)??0)+1)
    for(let c=2;c<=b&&a*b*c<=300;c++) expected.set(a*b*c,(expected.get(a*b*c)??0)+1)
  }
  for(const [n,size] of expected) {
    const forms=shapes(n)
    expect(new Set(forms.map(key)).size).toBe(size)
    expect(forms).toHaveLength(size)
    for(const d of forms) {
      const box=extent(d),seen=new Set<number>()
      for(let i=0;i<n;i++) {
        const {x,y,z}=unit(i,box)
        if(x>=box.x||y>=box.y||z>=box.z) throw Error('Unit out of bounds')
        if((d[1]===1?x:y)!==Math.floor(i/perGroup(d))) throw Error('Lost a group')
        seen.add((y*box.z+z)*box.x+x)
      }
      expect(seen.size).toBe(n)
    }
  }
})
it('keeps all explorer paths unlocked, exact and reversible, including a million',()=>{
  for(const n of new Set(Object.values(collections).flat().concat([2,37,65537,999983,LIMIT]))) {
    const forms=shapes(n)
    expect(product(primes(n))).toBe(n)
    for(const d of forms) {
      expect(product(d)).toBe(n)
      if(forms.length>1) expect(neighbor(forms,neighbor(forms,d,1)!,-1)).toEqual(d)
      expect(restore(save({...place(n,d),count:0}))).toEqual({n,d,count:0})
    }
  }
  for(const n of [0,-2,1.5,1e9,NaN]) expect(shapes(n)).toEqual([])
  expect(restore('broken').n).toBe(64)
  expect(restore('{"n":-1}').n).toBe(64)
})

it('moves equal quantities even when a large model has to travel in bundles',()=>{
  for(const n of [64,729,1024,4096,32768,999983,LIMIT]) {
    const forms=shapes(n)
    for(const a of forms) {
      const b=neighbor(forms,a,1)??a
      const group=parcels(a,b)
      expect(n%group.count).toBe(0)
      expect(group.count).toBeLessThanOrEqual(512)
      for(const [d,grid] of [[a,group.from],[b,group.to]] as const) {
        const size=extent(d)
        expect(grid.x*grid.y*grid.z).toBe(group.count)
        for(const k of ['x','y','z'] as const) expect(size[k]%grid[k]).toBe(0)
      }
    }
  }
})

it('starts each family at the selected power while keeping every construction available',()=>{
  expect(collections.Hundred).toEqual(Array.from({length:100},(_,i)=>i+1))
  for(const n of collections.Both.slice(1)) {
    const square=shapes(n,'Squares'),cube=shapes(n,'Cubes')
    expect(square[0]).toEqual([Math.sqrt(n),Math.sqrt(n)])
    const c=Math.round(Math.cbrt(n))
    expect(cube[0]).toEqual([c,c,c])
    expect(cube.map(key).sort()).toEqual(square.map(key).sort())
  }
})
