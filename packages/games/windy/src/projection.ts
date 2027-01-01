import { LAYER } from '@renderblocks/designer/draw'
import type { Shape } from '@renderblocks/designer/shapes'

export type Point = { x: number; y: number }

// Cabinet-style projection. The front grid stays square and both bottom
// corners touch the roof even before the physics simulation starts. Each
// step in depth matches the top and right planes of the shared cube.
export function project(x: number, y: number, z: number): Point {
  return { x: x + LAYER * z, y: y + LAYER * z }
}

export function cubeProfile(s: Shape) {
  const w = Number(s.cols), h = Number(s.rows), d = Number(s.deep ?? s.cols)
  const hull = [
    project(0, 0, 0), project(w, 0, 0), project(w, 0, d),
    project(w, h, d), project(0, h, d), project(0, h, 0),
  ]
  return { hull, w: hull[2].x, h: hull[4].y }
}

export function areaOf(hull: Point[], scale: number) {
  let area = 0
  for (let i = 0; i < hull.length; i++) {
    const a = hull[i], b = hull[(i + 1) % hull.length]
    area += a.x * scale * (b.y * scale) - a.y * scale * (b.x * scale)
  }
  return Math.abs(area) / 2
}
