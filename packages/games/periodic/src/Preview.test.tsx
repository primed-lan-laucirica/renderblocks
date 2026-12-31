import { renderToStaticMarkup } from 'react-dom/server'
import { expect,it } from 'vitest'
import { atom } from './elements'
import { journey,type Experiment } from './experiment'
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
