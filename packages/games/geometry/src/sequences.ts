import { center, degrees, names, polar, rad, unit } from './math'

export const activities = [
  { id: 'angle', name: 'Add angles', hint: 'Add a turn', preview: 3, max: 10000 },
  { id: 'draw', name: 'Draw and turn', hint: 'One side, one turn', preview: 4, max: 10000 },
  { id: 'polygon', name: 'Add a side', hint: 'Grow a polygon', preview: 3, max: 997 },
  { id: 'add', name: 'Add length', hint: 'Extend a line', preview: 4, max: 10000 },
  { id: 'double', name: 'Double', hint: 'Twice as long', preview: 3, max: 36 },
  { id: 'halve', name: 'Halve', hint: 'Half as long', preview: 2, max: 20 },
  { id: 'bisect', name: 'Bisect', hint: 'Split every piece', preview: 3, max: 12 },
  { id: 'move', name: 'Translate', hint: 'Slide to the right', preview: 3, max: 1000 },
  { id: 'rotate', name: 'Rotate', hint: 'Spin around a point', preview: 1, max: 10000 },
  { id: 'mirror', name: 'Reflect', hint: 'Flip across a line', preview: 1, max: 1000 },
  { id: 'scale', name: 'Scale', hint: 'Double every side', preview: 2, max: 20 },
  { id: 'tile', name: 'Tessellate', hint: 'Add one tile', preview: 11, max: 1023 },
  { id: 'repeat', name: 'Repeat inside', hint: 'Three copies in each', preview: 3, max: 7 },
] as const

export type Operation = typeof activities[number]['id']
export type Sequence = { step: number, angle: number, length: number }
export function initial(id: Operation): Sequence {
  return { step: 0, angle: id === 'angle' ? 30 : 90, length: id === 'draw' ? 8 : 2 }
}

export function polygonName(n: number) {
  return names[n-3] ?? n + '-gon'
}

// Only the latest revolution needs drawing. Keep the global step index for a
// wedge straddling 360° so the count and the two pieces agree.
export function revolution(step: number, angle: number) {
  const total = step * angle
  const start = Math.max(0, Math.ceil(total / 360)-1)*360
  const wedges = []
  for (let i = Math.floor(start/angle); i < step; i++) {
    const from = Math.max(i*angle-start, 0)
    wedges.push({ index:i, from, size:Math.min(total,(i+1)*angle)-start-from })
  }
  return { total, turns:Math.floor(total/360), wedges }
}

function gcd(a: number, b: number): number {
  return b ? gcd(b, a % b) : a
}

// Equal chords. Start facing east. An integer exterior turn repeats after
// 360/gcd steps, even for a star whose route winds several times.
export function route({ step, angle, length }: Sequence) {
  const period = 360/gcd(360,angle)
  const radius = Math.min(148, length*unit / (2*Math.sin(angle*rad/2)))
  const point = (i: number) => polar(center, radius, -90 - angle/2 + (i % period)*angle)
  const trace = Array.from({length: Math.min(step,period)+1}, (_,i) => point(i))
  const closed = step > 0 && step % period === 0
  return { trace, period, closed, tip:point(step), last:point(step-1), heading:step*angle }
}

export function halfText(step: number) {
  if (!step) return '1'
  return '0.' + String(5**step).padStart(step,'0')
}

function power(base: number, exponent: number) {
  return base + Array.from(String(exponent),d=>'⁰¹²³⁴⁵⁶⁷⁸⁹'[Number(d)]).join('')
}

// Show the same fraction of both bars so the before/after ratio remains
// countable even when a full bar would have thousands of sub-pixel cuts.
export function magnification(id: Operation, step: number) {
  if (id==='bisect') return Math.max(1,2**step/64)
  if (id==='add') return Math.max(1,Math.ceil(step/64))
  return 1
}

export function measure(id: Operation, state: Sequence): [string, string] {
  const {step:s, angle:a, length:l} = state
  const n = s+3
  const turns = Math.floor(s*a/360)
  switch (id) {
    case 'angle':
    case 'rotate':
      return [s+' × '+a+'° = '+s*a+'°', turns+' full '+(turns===1?'turn':'turns')+' + '+s*a%360+'°']
    case 'draw': {
      const { closed, period } = route(state)
      const shape = a === 180 ? 'Back and forth' : period*a === 360 ? polygonName(period) : period+'-point star'
      return [s+' × '+l+' = '+s*l+' units', closed ? '✓ '+shape : period-s%period===1 ? 'One step to close' : 'Closes in '+(period-s%period)+' steps']
    }
    case 'polygon': return [polygonName(n)+' · '+n+' sides', 'Inside '+degrees(180-360/n)+' · Turn '+degrees(360/n)]
    case 'add': return [s+' × '+l+' = '+s*l+' units', 'Add '+l+' '+(l===1?'unit':'units')]
    case 'double': return [power(2,s)+' = '+2**s, 'Length × 2']
    case 'halve': return [halfText(s), (s ? '1 / '+2**s+' · ' : '')+'Length ÷ 2']
    case 'bisect': return [2**s+(s?' pieces':' piece'), 'Each = '+halfText(s)]
    case 'move': return [s+' × '+l+' = '+s*l+' units', 'Slide right '+l+' '+(l===1?'unit':'units')]
    case 'mirror': return [s%2 ? 'Right' : 'Left', s+(s===1?' reflection':' reflections')]
    case 'scale': return ['Side = '+2**s, 'Area = '+4**s+' square units']
    case 'tile': return [s+1+(s?' tiles':' tile'), 'Area = '+(s+1)+' square units']
    case 'repeat': return [power(3,s)+' = '+3**s, 'Side = '+halfText(s)]
  }
}
