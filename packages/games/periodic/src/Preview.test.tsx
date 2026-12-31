import { renderToStaticMarkup } from 'react-dom/server'
import { expect,it } from 'vitest'
import { atom } from './elements'
import { journey,type Experiment } from './experiment'
import { FlightEquation } from './Lab'
import { Preview } from './Preview'

function preview(z:number,step:Experiment) {
  const now=atom(z)
  const path=journey(now,step)
  return renderToStaticMarkup(<Preview now={now} left={path.at(-1)} right={path.at(1)} mode={step.unit}/>)
}

it('compares a full column step in both directions without introducing any jump buttons',()=>{
  const html=preview(19,{unit:'rows',size:1})
  expect(html).toContain('Sniff −8')
  expect(html).toContain('Sneeze +18')
  expect(Array.from(html.matchAll(/data-z="(\d+)"/g),m=>m[1])).toEqual(['11','19','37'])
  expect(html).not.toMatch(/<button|<input/)
})

it('labels particle counts, separates charge from electron count and shows zero',()=>{
  const html=preview(8,{unit:'electrons',size:2})
  expect(html).toContain('10</strong><small>electrons')
  expect(html).toContain('8 − 10 = <b>−2</b>')
  expect(html).toContain('O²⁻')
  const hydrogen=preview(1,{unit:'neutrons',size:1})
  expect(hydrogen).toContain('0</strong><small>neutrons')
  expect(hydrogen).toContain('1</strong><small>neutron</small>')
  expect(hydrogen).toContain('pt-blank')
})

it('shows the actual arithmetic of a flight, including uneven row gaps and zero',()=>{
  function flight(z:number,step:Experiment,dir:1|-1=1) {
    const from=atom(z)
    const to=journey(from,step).at(dir)!
    return renderToStaticMarkup(<FlightEquation jump={{from,to,step,dir,wind:0}} landed={false}/>)
  }
  expect(flight(19,{unit:'rows',size:1})).toContain('Atomic number 19 + 18 = 37')
  expect(flight(19,{unit:'rows',size:1},-1)).toContain('Atomic number 19 − 8 = 11')
  expect(flight(11,{unit:'rows',size:2})).toContain('Atomic number 11 + 26 = 37')
  expect(flight(118,{unit:'elements',size:117},-1)).toContain('Atomic number 118 − 117 = 1')
  expect(flight(6,{unit:'protons',size:1})).toContain('Protons 6 + 1 = 7')
  expect(flight(1,{unit:'neutrons',size:1})).toContain('Neutrons 0 + 1 = 1')
  expect(flight(8,{unit:'electrons',size:2})).toContain('Electrons 8 + 2 = 10')
})
