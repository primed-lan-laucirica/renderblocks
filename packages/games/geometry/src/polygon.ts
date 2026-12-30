import { bearing, clamp, degrees, dist, interior, lengthText, polar, type Point } from './math'

type Box = Point & { w: number, h: number }

// Work in the same 400 × 400 coordinates as the board. Reserve the handles
// and length labels first, even while drawing, so a new side won't move a
// corner's reading. Prefer the interior bisector, then an outside callout.
export function cornerLabels(ps: Point[]) {
  const n = ps.length
  const occupied: Box[] = ps.map(p => ({ ...p, w: 16, h: 16 }))
  if (n <= 6) {
    ps.forEach((p, i) => {
      const q = ps[(i+1) % n]
      occupied.push({ x: (p.x+q.x)/2, y: (p.y+q.y)/2, w: 6*lengthText(p,q).length + 2, h: 12 })
    })
  }
  const compact = n === 4 && ps.some((p,i) => dist(p,ps[(i+1)%n]) < 140)
  return ps.map((p,i) => {
    const angle = interior(ps,i)
    const text = degrees(angle).replace('≈ ', '≈')
    const size = text.length > 5 ? 16 : n > 8 ? 18 : n > 4 ? 20 : 23
    const w = Math.ceil(text.length * size * .32) + 2
    const h = size * .58 + 2
    const direction = bearing(p,ps[(i+1)%n]) + angle/2
    const inside = n <= 4 ? 60 : n <= 6 ? 62 : 48
    const offsets = compact || n >= 10 ? [-44, inside] : [inside, -44]
    for (const turn of [0, 25, -25, 50, -50, 80, -80]) {
      for (const r of [...offsets, inside+18, -63, 85, -85]) {
        const pos = polar(p,r,direction+turn)
        const x = clamp(pos.x, w+3, 397-w)
        const y = clamp(pos.y, h+3, 397-h)
        if (occupied.some(b => Math.abs(b.x-x) < b.w+w && Math.abs(b.y-y) < b.h+h)) continue
        occupied.push({ x, y, w, h })
        return { x, y, size, text, leader: r < 0 || turn !== 0 || r > inside }
      }
    }
    return { ...polar(p, inside, direction), size, text, leader: false }
  })
}

export function angleSum(labels: string[]) {
  const total = (labels.length - 2) * 180 + '°'
  // Rounded readings need not add to the exact interior sum.
  if (labels.some(label => label.includes('≈'))) return 'Total ' + total
  if (labels.length > 6 && labels.every(label => label === labels[0])) {
    return labels.length + ' × ' + labels[0] + ' = ' + total
  }
  return labels.join(' + ') + ' = ' + total
}
