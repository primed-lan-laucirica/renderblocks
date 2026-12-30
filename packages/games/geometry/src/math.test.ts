import { describe, expect, it } from 'vitest'
import { apex, bearing, corners, degrees, interior, left, lengthText, movable, polar, rectangle, regular, right, sizes, triangles, turn, unit } from './math'
import { angleSum, cornerLabels } from './polygon'

describe('Geometry', () => {
  it('distinguishes a full turn from zero at the same ray', () => {
    expect(turn(357,0)).toBe(360)
    expect(turn(3,0)).toBe(0)
    expect(turn(360,356)).toBe(356)
    expect(turn(0,4)).toBe(4)
  })
  it('measures length independently of direction', () => {
    for (const n of [1,4,8,15]) for (const a of [0,30,90,173,270]) {
      const tip = polar(left,n*unit,a)
      expect(lengthText(left,tip)).toBe(String(n))
      expect(bearing(left,tip)).toBeCloseTo(a)
    }
  })
  it('constructs every triangle from its two given angles', () => {
    for (const goal of triangles) {
      const c = apex(goal)
      expect(corners(c, goal)).toEqual(goal)
      expect(c.x).toBeGreaterThan(20)
      expect(c.y).toBeGreaterThan(30)
      const ps = [left,right,c]
      expect(interior(ps,0)).toBeCloseTo(goal[0])
      expect(interior(ps,1)).toBeCloseTo(goal[1])
      expect(interior(ps,2)).toBeCloseTo(180-goal[0]-goal[1])
    }
  })
  it.each(sizes)('keeps the sum in a %i-sided polygon', n => {
    const ps=regular(n)
    expect(interior(ps,0)).toBeCloseTo(180-360/n)
    const bent=movable(ps,0,{x:ps[0].x+10,y:ps[0].y-10})
    expect(bent).not.toBe(ps)
    expect(bent.reduce((sum,_,i)=>sum+interior(bent,i),0)).toBeCloseTo((n-2)*180)
    expect(movable(ps,0,ps[1])).toBe(ps)
  })
  it('gives every side of the regular hexagon the same whole length', () => {
    const ps = regular(6)
    expect(ps.map((p,i) => lengthText(p,ps[(i+1)%6]))).toEqual(Array(6).fill('7'))
  })

  it('shows all four angles of a square and their sum', () => {
    const labels = cornerLabels(regular(4)).map(label => label.text)
    expect(labels).toEqual(['90°','90°','90°','90°'])
    expect(angleSum(labels)).toBe('90° + 90° + 90° + 90° = 360°')
    expect(angleSum(cornerLabels(regular(7)).map(label => label.text))).toBe('Total 900°')
  })

  it.each(sizes)('reports each of %i corner readings when a vertex moves', n => {
    const ps = regular(n)
    const moved = movable(ps,0,{x:ps[0].x+10,y:ps[0].y-10})
    const labels = cornerLabels(moved)
    expect(labels).toHaveLength(n)
    labels.forEach((label,i) => {
      expect(label.text).toBe(degrees(interior(moved,i)).replace('≈ ', '≈'))
      expect(label.x).toBeGreaterThan(0)
      expect(label.y).toBeGreaterThan(0)
      expect(label.x).toBeLessThan(400)
      expect(label.y).toBeLessThan(400)
    })
    expect(angleSum(labels.map(label => label.text)).endsWith((n-2)*180+'°')).toBe(true)
  })

  it('allows unequal sides with right angles and flags rounded measures', () => {
    const ps=rectangle(12,6)
    expect(lengthText(ps[0],ps[1])).toBe('6')
    expect(lengthText(ps[1],ps[2])).toBe('12')
    expect(ps.map((_,i)=>interior(ps,i))).toEqual([90,90,90,90])
    expect(degrees(900/7)).toBe('≈ 128.6°')
  })
})
