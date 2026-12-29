import { describe, expect, it } from 'vitest'
import { sceneIndex, themes } from './backdrop'
import { STAGES, stageOf, WINDOWS } from './road/windows'

describe('Sneeze scenery', () => {
  it('follows unit changes both ways on Classic', () => {
    expect([0, 1, 2, 1, 0].map(k => sceneIndex('Auto', k, 0))).toEqual([0, 1, 2, 1, 0])
  })

  it('opens each stop in the same scene as its map section', () => {
    for (const stop of WINDOWS) {
      const index = stageOf(stop)
      expect(sceneIndex('Auto', 0, index)).toBe(index)
      expect(sceneIndex('Auto', 2, index)).toBe(2)
    }
  })

  it('keeps a chosen background across every section and scale', () => {
    for (const [i, name] of themes.slice(1).entries()) {
      STAGES.forEach((_, start) => {
        for (let k = 0; k <= 2; k++) expect(sceneIndex(name, k, start)).toBe(i)
      })
    }
  })
})
