import { performer, star, oval } from './performer'
import { figure } from './figures'
import type { Series, Diagram } from './catalog'
import { skin, type Skin } from './skin'
import { chapter, reveal } from './sequence'

type Pen = CanvasRenderingContext2D
const tau = Math.PI * 2
const colors = ['#5fffe9', '#ffcf58', '#ff77af', '#a9a1ff', '#82deff']
const accents = ['#71ffec', '#ffd755', '#ff98d9', '#8cecff']
const cycle = (t: number) => t - Math.floor(t)

function platform(c: Pen, accent: string, pulse: number, energy: number) {
  c.save()
  c.translate(0, 82)
  oval(c, 0, 8, 97, 18, '#272052')
  oval(c, 0, 6, 99, 18, accent)
  oval(c, 0, 3, 100, 18, '#39326d')
  oval(c, 0, 0, 100, 18, '#fff8f0')
  oval(c, 0, -1, 96, 16, '#6583cd')
  oval(c, 0, -1, 92, 14.5, accent)
  oval(c, 0, -1, 86, 13, '#414684')
  oval(c, 0, 0, 70 - 7 * energy, 10, '#2320538c')
  for (let i = 0; i < 25; i++) {
    const angle = (i + 0.5) * Math.PI / 25
    const h = 1.3 + 2.9 * Math.abs(Math.sin(i * 0.52 + pulse * Math.PI))
    oval(c, 96 * Math.cos(angle), 17 * Math.sin(angle) + 3, 1.1, h * 0.5, colors[i % colors.length])
  }
  c.restore()
}

// Widen the light show at tens, hundreds and thousands. The lamps swing
// continuously, away from the numbers, without flashing the background.
function lights(c: Pen, n: number, pulse: number, time: number) {
  if (n % 10 || time < reveal) return
  const count = n % 1000 === 0 ? 4 : n % 100 === 0 ? 3 : 2
  c.save()
  c.globalAlpha = Math.min(1, (time - reveal) * 1.5)
  const limit = Math.min(1, (time - reveal) / 2)
  for (let i = 0; i < count; i++) {
    const color = colors[(n / 10 + i) % colors.length]
    const beam = c.createLinearGradient(0, 82, 0, -108)
    beam.addColorStop(0, '#fffee4db')
    beam.addColorStop(0.55, color + '75')
    beam.addColorStop(1, color + '00')
    c.fillStyle = beam
    const spread = 36 * Math.cos(pulse * tau / 16 + i * 0.66)
    for (const sign of [-1, 1]) {
      const x = sign * (78 + i * 7)
      const end = sign * (64 + (46 * i + spread) * limit)
      c.beginPath()
      c.moveTo(x - 3, 82)
      c.lineTo(end - 24, -108)
      c.lineTo(end + 24, -108)
      c.lineTo(x + 3, 82)
      c.fill()
    }
  }
  c.restore()
}

/** Little illuminated notes and falling prisms framing the performer. */
function rain(c: Pen, width: number, height: number, clock: number, world: number) {
  const count = Math.min(58, Math.round(width / 8))
  for (let i = 0; i < count; i++) {
    const distance = 80 + cycle(i * 0.384) * (width / 2 - 82)
    const x = (i % 2 ? 1 : -1) * distance + 8 * Math.sin(i + clock * 1.4)
    const v = cycle(clock * (0.105 + 0.018 * (i % 4)) + i * 0.618)
    const y = (v - 0.5) * height
    const r = 1.7 + (i % 4)
    c.save()
    c.translate(x, y)
    c.rotate(Math.sin(clock + i) * 0.38)
    c.globalAlpha = Math.min(0.82, Math.min(v, 1 - v) * 5)
    if (i % 5 === 0) {
      c.fillStyle = colors[(world + i / 5) % 5]
      c.beginPath()
      c.roundRect(-r, -r, 2 * r, 2 * r, 0.6)
      c.fill()
      c.strokeStyle = '#fff'
      c.lineWidth = 0.7
      c.stroke()
      c.fillStyle = '#ffffff80'
      c.fillRect(-r * 0.7, -r * 0.7, r, r * 0.4)
    } else if (i % 4 === 0) {
      oval(c, -r * 0.45, 0, r * 0.7, r * 0.56, '#fffcdd')
      c.fillStyle = '#fffcdd'
      c.fillRect(-r * 0.15, -r * 2, r * 0.4, r * 2)
      c.fillRect(0, -r * 2, r, r * 0.5)
    } else {
      star(c, 0, 0, r * (0.75 + 0.3 * Math.sin(i + clock * 5)), '#fff')
    }
    c.restore()
  }
}

function burst(c: Pen, t: number, n: number) {
  const milestone = n % 10 === 0
  const length = milestone ? 2.35 : 0.85
  if (t < 0 || t > length) return
  const progress = t / length
  c.save()
  c.globalAlpha = Math.min(1, (1 - progress) * 3)
  for (let i = 0; i < (milestone ? 64 : 14); i++) {
    const a = i * 2.4 + n
    const d = 56 + (1 - (1 - progress) ** 3) * ((milestone ? 98 : 44) + 27 * Math.cos(i))
    const x = Math.sin(a) * d, y = Math.cos(a) * d + progress ** 2 * (milestone ? 180 : 20) - 10
    c.save()
    c.translate(x, y)
    c.rotate(i + t * 4)
    const color = colors[i % colors.length]
    if (i % 3) {
      c.fillStyle = color
      c.fillRect(-1.5, -3.5, 3, 7)
    } else star(c, 0, 0, 6, '#fffcda')
    c.restore()
  }
  c.restore()
}

/** Keep just the current pair of skins across frames and discard the older one on a step. */
export function stage(canvas: HTMLCanvasElement, designerColors: Record<number, string>, series: Series) {
  const c = canvas.getContext('2d')!
  const cache = new Map<number, Skin>()
  function texture(n: number) {
    let surface = cache.get(n)
    if (!surface) {
      surface = skin(n, designerColors[n ** 3])
      if (cache.size === 2) cache.delete(cache.keys().next().value!)
      cache.set(n, surface)
    }
    return surface
  }

  let current = 0
  let diagram: Diagram
  return (n: number, from: number, time: number, clock: number, pulse: number, touch: number, peeling = false, weather = 0) => {
    const w = canvas.clientWidth, h = canvas.clientHeight
    if (!w || !h) return
    const dpr = Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(1_800_000 / (w * h)))
    const width = Math.round(w * dpr), height = Math.round(h * dpr)
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width
      canvas.height = height
    }
    c.resetTransform()
    c.clearRect(0, 0, width, height)
    const scale = Math.min(width / 235, height / 226)
    c.setTransform(scale, 0, 0, scale, width / 2, height / 2)
    c.lineJoin = 'round'
    c.lineCap = 'round'
    const world = chapter(n).world
    const accent = accents[world]
    if (weather < 65) rain(c, width / scale, height / scale, clock, world)
    if (weather < 65) lights(c, n, pulse, time)
    platform(c, accent, pulse, Math.abs(Math.sin(pulse * Math.PI)))
    if (current !== n) {
      current = n
      diagram = series.at(n).diagram
    }
    if (diagram.kind === 'cube') {
      const previous = series.id === 'cubes' ? from : peeling ? Math.max(1, diagram.side - 1) : diagram.side
      performer(c, diagram.side, previous, texture, time, pulse, accent, touch, peeling)
    } else figure(c, diagram, n, time, pulse, touch)
    if (weather < 65) burst(c, time - reveal, n)
    if (weather < 65 && n % 100 === 0) {
      burst(c, time - reveal - 1.5, n)
      if (n % 1000 === 0) burst(c, time - reveal - 3, n)
    }
    if (touch) {
      c.strokeStyle = 'rgba(255,255,255,' + touch + ')'
      c.lineWidth = 1.6 * touch
      c.beginPath()
      c.arc(0, -5, 68 + (1 - touch) * 36, 0, tau)
      c.stroke()
    }
  }
}
