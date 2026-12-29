import { afterEach, describe, expect, it, vi } from 'vitest'
import { numberVoice, reading, setNumberVoice } from './numberReader'

describe('number voice preference', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('defaults to Quick and shares the choice without changing game preferences', () => {
    const data = new Map([['rb:cuberain:voice', 'false']])
    vi.stubGlobal('localStorage', {
      getItem: (key: string) => data.get(key) ?? null,
      setItem: (key: string, value: string) => data.set(key, value),
    })
    expect(numberVoice()).toBe('quick')
    setNumberVoice('classic')
    expect(data.get('rb:shared:numberVoice')).toBe('classic')
    expect(numberVoice()).toBe('classic')
    setNumberVoice('quick')
    expect(numberVoice()).toBe('quick')
    expect(data.get('rb:cuberain:voice')).toBe('false')
  })

  it('uses the same value for the preview and concert with either voice', () => {
    expect(reading(64, 0, 'quick')).toEqual(['n64'])
    expect(reading(64, 0, 'classic')).toEqual(['sixty', 'four'])
    expect(reading(0.0625, 4, 'quick')).toEqual(['d0625'])
    expect(reading(0.0625, 4, 'classic')).toEqual(['zero', 'point', 'zero', 'six', 'two', 'five'])
    expect(reading(2 ** -20, 20, 'classic')).toEqual(reading(2 ** -20, 20, 'quick'))
  })
})
