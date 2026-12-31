import {expect,it} from 'vitest'
import {canonical, collections, extent, groupsFor, key, primes, product, shapes, transfer, type Groups} from './math'

it('turns a flat 8 × 8 square into a 4 × 4 × 4 cube with two prime moves',()=>{
  const square=groupsFor([8,8])
  expect(square).toEqual([8,1,8])
  const a=transfer(square,{bin:0,at:0},1)
  expect(a).toEqual([4,2,8])
  expect(canonical(a)).toEqual([2,4,8])
  const b=transfer(a,{bin:2,at:1},1)
  expect(b).toEqual([4,4,4])
  expect(extent(b)).toEqual({x:4,y:4,z:4})
  expect(square).toEqual([8,1,8])
  expect(transfer(b,{bin:0,at:0},0)).toBe(b)
  expect(transfer(b,{bin:0,at:0},-1)).toBe(b)
  expect(transfer(b,{bin:1,at:2},2)).toBe(b)
  expect(transfer(square,{bin:1,at:0},0)).toBe(square)
})

it('moves the chosen prime and keeps each dimension attached to the same tray',()=>{
  const start:Groups=[6,1,6]
  expect(transfer(start,{bin:0,at:0},2)).toEqual([3,1,12])
  expect(transfer(start,{bin:0,at:1},2)).toEqual([2,1,18])
  expect(transfer(start,{bin:0,at:1},1)).toEqual([2,3,6])
  expect(extent([1,1,12])).toEqual({x:12,y:1,z:1})
  expect(extent([12,1,1])).toEqual({x:1,y:12,z:1})
  expect(extent([1,12,1])).toEqual({x:1,y:1,z:12})
})

it('preserves the whole and can undo any transfer for every explorer construction',()=>{
  let operations=0
  for(const n of new Set(Object.values(collections).flat().concat([510510,999983,524288,999999]))) {
    const options=shapes(n)
    const ids=new Set(options.map(key))
    for(const shape of options) {
      const start=groupsFor(shape)
      if(key(canonical(start))!==key(shape)) throw Error('Changed orientation class')
      if(JSON.stringify(extent(start))!==JSON.stringify(extent(shape))) throw Error('Changed axis')
      for(const [bin,v] of start.entries()) {
        const parts=primes(v)
        for(const [at,p] of parts.entries()) for(let to=0;to<3;to++) {
          if(bin===to) continue
          const next=transfer(start,{bin,at},to)
          if(product(next)!==n||!ids.has(key(canonical(next)))) throw Error('Lost a factor')
          const back=transfer(next,{bin:to,at:primes(next[to]).indexOf(p)},bin)
          if(key(back)!==key(start)) throw Error('Not reversible')
          operations++
        }
      }
    }
  }
  expect(operations).toBeGreaterThan(50000)
})

it('can reach every explorer shape from the same single row without skipping a factor',()=>{
  for(const n of [1,2,4,6,8,12,24,36,64,72,144,216,360,512,729,1296,524288,1000000]) {
    const reached=new Set<string>()
    const todo:Groups[]=[[1,1,n]]
    while(todo.length) {
      const now=todo.pop()!
      const id=key(canonical(now))
      if(reached.has(id)) continue
      reached.add(id)
      for(let bin=0;bin<3;bin++) {
        const parts=primes(now[bin])
        for(const p of new Set(parts)) for(let to=0;to<3;to++) {
          if(bin!==to) todo.push(transfer(now,{bin,at:parts.indexOf(p)},to))
        }
      }
    }
    expect([...reached].sort()).toEqual(shapes(n).map(key).sort())
  }
})
