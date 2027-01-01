import { beforeAll, describe, expect, it, vi } from 'vitest'
import { standard } from './characters'
import { CHUNK, START } from './course'
import { drawTown, supportAt } from './scene'
import { follow, framing } from './camera'
import { initPhysics, riderBounds, Town } from './sim'

beforeAll(initPhysics)

// Record painted rectangles without requiring a browser or a GPU.
function recordingCanvas() {
  const fillRect = vi.fn()
  const noop = () => {}
  const gradient = () => ({ addColorStop: noop })
  const ctx = new Proxy({ fillRect, createLinearGradient: gradient, createRadialGradient: gradient }, {
    get: (target, key) => Reflect.get(target, key) ?? noop,
  }) as unknown as CanvasRenderingContext2D
  return { ctx, fillRect }
}

describe('the roof under a long lineup', () => {
  for (const kind of ['ordinary', 'cubes']) {
    it('paints the support beneath ' + kind + ' at the beginning, middle and end of the lineup', () => {
      const cast = Array.from({ length: 100 }, (_, i) =>
        standard(kind === 'cubes' ? BigInt(i + 1) ** 3n : [2n, 3n, 4n, 6n, 9n][i % 5]))
      const town = new Town(cast)
      try {
        town.setWind(false)
        town.setGravity(11)
        for (let i = 0; i < 120; i++) town.step()
        expect(town.offset).toBeGreaterThan(CHUNK)
        for (const index of [0, 4, 49, 99]) {
          const rider = town.riders[index]
          const { left, right, lo } = riderBounds(rider, rider.cur)
          expect(lo).toBeCloseTo(START.h, 1)
          const x = (left + right) / 2
          expect(supportAt(town, x, lo).y).toBe(START.h)
          const { ctx, fillRect } = recordingCanvas()
          drawTown(ctx, town, x - 25, x + 25, 20, 4)
          expect(fillRect).toHaveBeenCalledWith(START.x, 0, START.w + town.offset, START.h)
        }
        const { ctx, fillRect } = recordingCanvas()
        const edge = START.x + START.w + town.offset
        expect(supportAt(town, edge + 0.5, START.h).y).toBe(0)
        const past = edge + CHUNK
        drawTown(ctx, town, past, past + 50, 20, 4)
        expect(fillRect).not.toHaveBeenCalledWith(START.x, 0, START.w + town.offset, START.h)
      } finally {
        town.dispose()
      }
    })
  }
})

describe('camera motion', () => {
  it('starts with every nearby body framed and its label below the controls', () => {
    const bounds = [{ left: -12, right: -8, lo: 6, hi: 10 }, { left: 42, right: 51, lo: 6, hi: 15 }]
    const target = framing(bounds, -1, 768, 254)
    expect(follow(null, target, 0)).toEqual(target)
    expect(target.x - target.w / 2).toBeLessThan(-12)
    expect(target.x + target.w / 2).toBeGreaterThan(51)
    expect((1 - 15 / target.top) * 254).toBeGreaterThanOrEqual(80)
  })
  it('follows a fixed target by elapsed time at 30, 60 and 120 fps', () => {
    const target = { x: 35, w: 48, top: 29 }
    const afterHalfASecond = (hz: number) => {
      let camera = { x: 0, w: 90, top: 21 }
      for (let i = 0; i < hz / 2; i++) camera = follow(camera, target, 1 / hz)
      return camera
    }
    const reference = afterHalfASecond(60)
    expect(reference.x).toBeGreaterThan(30)
    expect(reference.x).toBeLessThan(target.x)
    for (const rate of [30, 120]) {
      const camera = afterHalfASecond(rate)
      expect(camera.x).toBeCloseTo(reference.x, 8)
      expect(camera.w).toBeCloseTo(reference.w, 8)
      expect(camera.top).toBeCloseTo(reference.top, 8)
    }
  })
})
