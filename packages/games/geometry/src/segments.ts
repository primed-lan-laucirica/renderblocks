import { clamp, unit, type Point } from './math'

export const names = ['AB', 'CD', 'EF'] as const
export const trackStart = 60
export const trackY = (row: number) => 98 + row * 116
export const maxLength = 14

export function compareSegments(lengths: number[]) {
  return [[0,1], [0,2], [1,2]].map(([a,b]) => ({ a, b, equal: lengths[a] === lengths[b] }))
}

// Bind to the original row for the whole gesture, even if a finger
// drifts over another line while moving left or right.
export function slide(lengths: number[], start: Point, x: number) {
  const row = names.findIndex((_, i) => Math.abs(start.y - trackY(i)) <= 38)
  if (row < 0) return lengths
  const value = clamp(Math.round((x - trackStart) / unit), 1, maxLength)
  if (lengths[row] === value) return lengths
  return lengths.map((v,i) => i === row ? value : v)
}
