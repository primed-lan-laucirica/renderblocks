import { expect, it } from 'vitest'
import { renderToStaticMarkup } from 'react-dom/server'
import { elements } from './elements'
import { pictures } from './pictures'
import { Picture } from './Picture'

it('pairs a caption and an original drawing with every element, in order',()=>{
  expect(Object.keys(pictures)).toEqual(elements.map(el=>el.symbol))
  const cards=new Set<string>()
  for(const el of elements) {
    const [title,line]=pictures[el.symbol]
    expect(title.length).toBeGreaterThan(1)
    expect(line.endsWith('.')).toBe(true)
    const picture=renderToStaticMarkup(<Picture z={el.z}/>)
    expect(picture).toMatch(/<(path|rect|ellipse|circle) /)
    expect(picture).not.toMatch(/(NaN|href=|undefined)/)
    cards.add(picture)
  }
  expect(cards.size).toBe(elements.length)
})
