import { expect, it } from 'vitest'
import { elements } from './elements'
import { chargeWords,digits,label,word } from './speech'

const available=import.meta.glob('../../../app/public/games/{shared/number,shared/quick,periodic/labels,periodic/voice,periodic/facts}/*.mp3')
const files=new Set(Object.keys(available).map(path=>path.slice(path.indexOf('/games/'))))

it('can play all reachable Periodic numbers, signs, nouns and equations offline with either voice',()=>{
  for(const voice of ['quick','classic'] as const) {
    const shared='/games/shared/'+(voice==='classic'?'number':'quick')+'/'
    const names=new Set(['minus','plus','equals'])
    for(let n=0;n<=294;n++) {
      for(const name of digits(n,voice)) names.add(name)
      for(const name of chargeWords(-n,voice)) names.add(name)
      for(const name of chargeWords(n,voice)) names.add(name)
    }
    for(const key of ['proton','neutron','electron','charge','neutral']) names.add(label(key))
    for(const key of ['protons','neutrons','electrons']) names.add(label(key))
    for(const {z} of elements) { names.add(word(z));names.add('/games/periodic/facts/'+z) }
    const paths=Array.from(names,name=>(name.startsWith('/')?name:shared+name)+'.mp3')
    expect(paths.filter(path=>!files.has(path))).toEqual([])
    expect(chargeWords(-2,voice)).toEqual([label('negative'),'two'])
    expect(chargeWords(0,voice)).toEqual(['zero'])
  }
})
