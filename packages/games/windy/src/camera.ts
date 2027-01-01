import type { riderBounds } from './sim'

export interface Camera {
  x: number
  w: number
  top: number
}

type Bounds = ReturnType<typeof riderBounds>

/** Frame the visible bodies, including the back of each cube. Following
 * the middle of the silhouette avoids a wobble as the local origin rolls. */
export function framing(bounds: Bounds[], focus: number, width: number, skyHeight: number): Camera {
  const centers = bounds.map(b => (b.left + b.right) / 2)
  const followed = bounds[focus]
  const left = Math.min(...bounds.map(b => b.left))
  const right = Math.max(...bounds.map(b => b.right))
  const fits = right - left + 10 <= 90
  const x = followed ? centers[focus] + 3
    : fits ? (left + right) / 2 + 1
      : centers.sort((a, b) => a - b)[Math.floor(centers.length / 2)] + 5
  const w = followed ? Math.max(28, Math.min(width / 17, 48))
    : fits ? Math.max(Math.min(34, width / 15), right - left + 10)
      : Math.max(36, Math.min(90, width / 11))
  const high = followed?.hi ?? Math.max(...bounds.map(b => b.hi))
  const headroom = Math.min(skyHeight * 0.35, Math.max(80, skyHeight * 0.2))
  return { x, w, top: Math.max(21, (high + 0.5) * skyHeight / (skyHeight - headroom)) }
}

/** Ease in seconds, so a phone at 30 Hz follows at the same speed as a
 * tablet at 120 Hz. Start already framed, and make room for fast throws. */
export function follow(current: Camera | null, target: Camera, dt: number): Camera {
  if (!current) return target
  const smooth = (a: number, b: number, speed: number) => a + (b - a) * (1 - Math.exp(-dt * speed))
  return {
    x: smooth(current.x, target.x, 5.4),
    w: smooth(current.w, target.w, 3.7),
    top: smooth(current.top, target.top, target.top > current.top ? 12 : 3.7),
  }
}
