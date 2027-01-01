import { LAYER } from '@renderblocks/designer/draw'
import type { Shape } from '@renderblocks/designer/shapes'

export type Point = { x: number; y: number }

// Orthographic camera looking down from the front right. Choose the tilt
// so that projecting one step back is exactly Designer's (LAYER, LAYER)
// in front-face coordinates. This lets its colours, expression, limbs
// and hat follow the projected faces without duplicating the artwork.
const yaw = Math.atan(LAYER)
const tilt = Math.atan(Math.sin(yaw))
const X = { x: Math.cos(yaw), y: -Math.sin(yaw) * Math.sin(tilt) }
const Y = { x: 0, y: Math.cos(tilt) }
const Z = { x: Math.sin(yaw), y: Math.cos(yaw) * Math.sin(tilt) }

export function project(x: number, y: number, z: number): Point {
  return { x: X.x * x + Z.x * z, y: X.y * x + Y.y * y + Z.y * z }
}

/** The six outside corners of the solid, with its lowest point on the roof. */
export function cubeProfile(s: Shape) {
  const w = Number(s.cols), h = Number(s.rows), d = Number(s.deep ?? s.cols)
  const baseline = -X.y * w
  const at = (x: number, y: number, z: number) => {
    const p = project(x, y, z)
    return { x: p.x, y: p.y + baseline }
  }
  const hull = [at(0, 0, 0), at(w, 0, 0), at(w, 0, d), at(w, h, d), at(0, h, d), at(0, h, 0)]
  return { hull, w: hull[2].x, h: hull[4].y, baseline }
}

export function faceTransform(ctx: CanvasRenderingContext2D, s: Shape) {
  ctx.transform(X.x, X.y, Y.x, Y.y, 0, -X.y * Number(s.cols))
}

export function areaOf(hull: Point[], scale: number) {
  let area = 0
  for (let i = 0; i < hull.length; i++) {
    const a = hull[i], b = hull[(i + 1) % hull.length]
    area += a.x * scale * (b.y * scale) - a.y * scale * (b.x * scale)
  }
  return Math.abs(area) / 2
}
