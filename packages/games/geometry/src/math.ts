export type Point = { x: number, y: number }
export const center = { x: 200, y: 200 }
export const rad = Math.PI / 180
export const clamp = (n: number, a: number, b: number) => Math.max(a, Math.min(b, n))
export const dist = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y)
export const polar = (p: Point, r: number, angle: number) =>
  ({ x: p.x + r * Math.cos(rad * angle), y: p.y - r * Math.sin(rad * angle) })
export const bearing = (a: Point, b: Point) =>
  (Math.atan2(a.y - b.y, b.x - a.x) / rad + 360) % 360
export const xy = (p: Point) => p.x + ',' + p.y
export const points = (ps: Point[]) => ps.map(xy).join(' ')

// Keep the two ends of one revolution distinct even across the positive x axis.
export function turn(previous: number, raw: number) {
  const delta = (raw - previous + 540) % 360 - 180
  return clamp(Math.round(previous + (delta === -180 && previous < 180 ? 180 : delta)), 0, 360)
}

export const left = { x: 100, y: 307 }
export const right = { x: 300, y: 307 }
export type Pair = [number, number]
export function apex([a, b]: Pair) {
  return polar(left, (right.x - left.x) * Math.sin(b * rad) / Math.sin((a + b) * rad), a)
}

export function corners(p: Point, goal: Pair): Pair {
  if (dist(p, apex(goal)) < 19) return goal
  const q = { x: clamp(p.x, 36, 364), y: clamp(p.y, 43, 250) }
  // Reconstruct the vertex from two whole-degree readings. The sectors and
  // the displayed sum then agree exactly, including near a right angle.
  const whole = (x: number) => Math.abs(x - 90) < 2 ? 90 : Math.round(x)
  return [whole(bearing(left, q)), whole(180 - bearing(right, q))]
}

export const names = ['Triangle', 'Square', 'Pentagon', 'Hexagon', 'Heptagon',
  'Octagon', 'Nonagon', 'Decagon', 'Hendecagon', 'Dodecagon']
export function shapeName(n:number) {
  return n === 3 ? 'Equilateral triangle' : n === 4 ? 'Square' : 'Regular ' + names[n-3].toLowerCase()
}
export const sizes = names.map((_, i) => i + 3)
export function regular(n: number, r = n === 4 ? Math.SQRT2*100 : n === 3 ? 240 / Math.sqrt(3) : n === 6 ? 7*unit : 139) {
  return Array.from({ length: n }, (_, i) =>
    polar(center, r, 90 + (n % 2 === 0 ? 180 / n : 0) + i * 360 / n))
}
export function interior(ps: Point[], i: number) {
  const n = ps.length
  return (bearing(ps[i], ps[(i + n - 1) % n]) - bearing(ps[i], ps[(i + 1) % n]) + 360) % 360
}

export function rectangle(w = 14, h = 8) {
  return [{x:200-w*10,y:200-h*10},{x:200-w*10,y:200+h*10},
    {x:200+w*10,y:200+h*10},{x:200+w*10,y:200-h*10}]
}

export const unit = 20
export function lengthText(a: Point, b: Point) {
  const value = dist(a,b)/unit
  const tenth = Math.round(value*10 + 1e-9)/10
  return (Math.abs(value-tenth) > 1e-7 ? '≈' : '') + tenth
}

export function movable(ps: Point[], i: number, p: Point) {
  const next = ps.slice()
  next[i] = { x: clamp(p.x, 42, 358), y: clamp(p.y, 42, 358) }
  // A strictly convex outline keeps every diagonal of the fan inside.
  // Check the winding as well so a large pointer jump cannot form a star.
  const sum = next.reduce((total, _, j) => total + interior(next,j), 0)
  return Math.abs(sum - (next.length-2)*180) < .001 && next.every((v, j) => {
    const a = interior(next, j)
    return a > 16 && a < 178 && dist(v, next[(j + 1) % next.length]) > 42
  }) ? next : ps
}
export function degrees(n: number) {
  const tenth = Math.round(n * 10) / 10
  return (Math.abs(tenth - n) > 1e-7 ? '≈ ' : '') + tenth + '°'
}

export const angles = [90, 180, 45, 60, 30, 120, 135, 270, 360, 0, 15, 75, 150, 225, 315, 1, 89, 179, 359]
export const triangles: Pair[] = [[90, 45], [90, 30], [30, 90], [60, 60], [45, 75], [30, 30], [105, 45], [40, 70]]
export const lengths = [1, 2, 3, 5, 10, 12, 15, 8, 4, 7, 0, 6, 11, 9, 13, 14]
export const shapes = [3, 4, 'rectangle' as const, ...sizes.slice(2)]
export type Shape = typeof shapes[number]
