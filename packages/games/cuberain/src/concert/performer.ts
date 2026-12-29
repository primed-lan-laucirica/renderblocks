import type { Skin } from './skin'
import { reveal, shell } from './sequence'

type Pen = CanvasRenderingContext2D
type Point = [number, number]
const tau = Math.PI * 2
const ink = '#1d2047'
const clamp = (x: number) => Math.max(0, Math.min(1, x))
const ease = (x: number) => x * x * (3 - 2 * x)

export function oval(c: Pen, x: number, y: number, w: number, h: number, fill: string) {
  c.fillStyle = fill
  c.beginPath()
  c.ellipse(x, y, w, h, 0, 0, tau)
  c.fill()
}

function pill(c: Pen, x: number, y: number, w: number, h: number, r: number, fill: string | CanvasGradient) {
  c.fillStyle = fill
  c.beginPath()
  c.roundRect(x, y, w, h, r)
  c.fill()
}

export function star(c: Pen, x: number, y: number, r: number, fill: string) {
  c.fillStyle = fill
  c.beginPath()
  c.moveTo(x, y - r)
  c.quadraticCurveTo(x + r * 0.16, y - r * 0.16, x + r, y)
  c.quadraticCurveTo(x + r * 0.16, y + r * 0.16, x, y + r)
  c.quadraticCurveTo(x - r * 0.16, y + r * 0.16, x - r, y)
  c.quadraticCurveTo(x - r * 0.16, y - r * 0.16, x, y - r)
  c.fill()
}

export function visor(c: Pen, n: number, pulse: number, hit: number, accent: string) {
  const gleam = c.createLinearGradient(0, 26, 0, 72)
  gleam.addColorStop(0, '#465981')
  gleam.addColorStop(0.45, '#172043')
  gleam.addColorStop(1, '#0b102e')
  pill(c, 9, 29, 82, 47, 21, '#20134350')
  pill(c, 9, 26, 82, 46, 21, ink)
  pill(c, 10.3, 27.3, 79.4, 43.4, 20, '#fffdf5')
  pill(c, 12.6, 29.6, 74.8, 38.8, 18, gleam)
  pill(c, 26, 31, 38, 1.9, 1, '#ffffff55')
  const blink = Math.max(0.1, Math.min(1, Math.abs((pulse + n * 0.7) % 6 - 4) * 6))
  const glance = 1.6 * Math.sin(pulse * 1.4 + n)
  for (const sign of [-1, 1]) {
    const x = 50 + 17.5 * sign + glance
    oval(c, 50 + 26 * sign, 55.5, 4.6, 2.6, '#ff749c')
    if (hit > 0.41) {
      c.beginPath()
      c.moveTo(x - 5, 48)
      c.quadraticCurveTo(x, 38, x + 5, 48)
      c.lineWidth = 3.8
      c.strokeStyle = accent
      c.stroke()
    } else {
      pill(c, x - 4.5, 46.5 - 7.5 * blink, 9, 15 * blink, 4.5, accent)
      oval(c, x - 1.2, 46 - 3.5 * blink, 2.4, 2.4 * blink, '#ffffff')
    }
  }
  c.strokeStyle = '#fff'
  c.lineWidth = 2.7
  c.beginPath()
  c.moveTo(44 + glance, 54)
  c.quadraticCurveTo(50 + glance, 61 + hit * 5, 56 + glance, 54)
  c.stroke()
}

export function ear(c: Pen, x: number, y: number, sign: number, pulse: number, accent: string) {
  c.save()
  c.translate(x, y)
  c.scale(sign, 1)
  c.rotate(-0.08)
  pill(c, -9, -17, 18, 34, 8, ink)
  pill(c, -5, -14, 18, 28, 8, '#8094b8')
  pill(c, -4, -14, 17, 25, 8, '#fffdf1')
  pill(c, -1.5, -10.5, 12.5, 19.5, 6, ink)
  for (let i = 0; i < 3; i++) {
    const height = 3 + 5 * Math.abs(Math.cos(pulse * Math.PI - i))
    pill(c, 0.7 + i * 3, -1 - height / 2, 2, height, 1, accent)
  }
  c.restore()
}

// Coordinates are in side lengths. Camera angles stay in the positive octant,
// so +Z, +X and +Y are always the visible faces of each rectangular solid.
function camera(c: Pen, yaw: number, tilt: number) {
  const cos = Math.cos(yaw), sin = Math.sin(yaw), pitch = Math.sin(tilt)
  function at(x: number, y: number, z: number): Point {
    const dx = (x - 0.5) * 100, dy = (y - 0.5) * 100, dz = (z - 0.5) * 100
    return [dx * cos - dz * sin, (dx * sin + dz * cos) * pitch - dy * Math.cos(tilt)]
  }

  function project(a: Point, b: Point, d: Point) {
    c.transform((b[0] - a[0]) / 100, (b[1] - a[1]) / 100,
      (d[0] - a[0]) / 100, (d[1] - a[1]) / 100, ...a)
  }

  function face(a: Point, b: Point, d: Point, paint: HTMLCanvasElement | string, shade: number,
    cols = 1, rows = 1) {
    c.beginPath()
    c.moveTo(...a)
    c.lineTo(...b)
    c.lineTo(b[0] + d[0] - a[0], b[1] + d[1] - a[1])
    c.lineTo(...d)
    c.closePath()
    if (typeof paint === 'string') {
      c.fillStyle = paint
      c.fill()
      if (shade) {
        c.fillStyle = shade > 0 ? '#fff8' : '#30245160'
        c.fill()
      }
      c.lineWidth = 1.1
      c.strokeStyle = '#fffffa'
    } else {
      c.save()
      project(a, b, d)
      c.drawImage(paint, 0, 0, 100, 100)
      c.restore()
      c.lineWidth = 1.45
      c.strokeStyle = ink
    }
    c.stroke()
    if (typeof paint === 'string' && (cols > 1 || rows > 1)) {
      // Keep each unit countable while the sheets and rods are separated.
      c.beginPath()
      for (let i = 1; i < cols; i++) {
        const dx = (b[0] - a[0]) * i / cols, dy = (b[1] - a[1]) * i / cols
        c.moveTo(a[0] + dx, a[1] + dy)
        c.lineTo(d[0] + dx, d[1] + dy)
      }
      for (let i = 1; i < rows; i++) {
        const dx = (d[0] - a[0]) * i / rows, dy = (d[1] - a[1]) * i / rows
        c.moveTo(a[0] + dx, a[1] + dy)
        c.lineTo(b[0] + dx, b[1] + dy)
      }
      c.strokeStyle = '#24234e66'
      c.lineWidth = Math.min(0.7, 9 / Math.max(cols, rows))
      c.stroke()
    }
  }

  function box(x: number, y: number, z: number, w: number, h: number, depth: number, material: Skin | string, n = 1) {
    const tl = at(x, y + h, z + depth)
    const tr = at(x + w, y + h, z + depth)
    const back = at(x + w, y + h, z)
    const top = at(x, y + h, z)
    const cells = (v: number) => n <= 32 ? Math.round(v * n) : 1
    face(top, back, tl, typeof material === 'string' ? material : material.top, 1, cells(w), cells(depth))
    face(tr, back, at(x + w, y, z + depth), typeof material === 'string' ? material : material.right, -1, cells(depth), cells(h))
    face(tl, tr, at(x, y, z + depth), typeof material === 'string' ? material : material.front, 0, cells(w), cells(h))
    if (n > 32 && Math.max(w, h, depth) < 0.04) {
      star(c, tr[0], tr[1], 4.5, '#fff')
      oval(c, tr[0], tr[1], 1.8, 1.8, '#ff577c')
    }
  }
  return { box, front: () => project(at(0, 1, 1), at(1, 1, 1), at(0, 0, 1)) }
}

const pieces = ['#32bcff', '#ffad26', '#57e9ba', '#ffc446', '#ffc446', '#ffc446', '#ff577c']

/** A fixed set of shapes, even at 10,000³. The flights run in reverse on Back. */
export function performer(
  c: Pen, n: number, from: number, texture: (side: number) => Skin,
  time: number, pulse: number, accent: string, touch: number, peeling: boolean,
) {
  const expanding = from < n
  const split = from !== n && time < reveal
  const movement = n % 5
  const phase = (pulse + movement) * Math.PI
  const groove = Math.sin(phase / 2)
  const bounce = Math.abs(Math.sin(phase))
  const elapsed = time - reveal
  const onStage = ease(clamp(elapsed * 3))
  const hit = Math.max(touch, elapsed > 0 ? Math.max(0, 1 - elapsed * 1.6) : 0)
  const leap = (movement === 0 || n % 10 === 0) ? 15 : 9
  const sway = movement === 2 ? Math.sin(phase) : groove
  const yaw = 0.48 + onStage * (movement === 3 ? 0.3 : 0.16) * groove
  const tilt = 0.32 + onStage * 0.07 * Math.cos(phase)
  const intro = from === n ? ease(clamp(time * 2)) : 1
  const zoom = (0.48 + 0.52 * intro) * (1 + hit * 0.075)
  c.save()
  c.translate(onStage * sway * (movement === 4 ? 12 : 5),
    -8 - onStage * bounce * leap - hit * 3 - (1 - intro) * 59)
  c.scale(zoom, zoom)
  c.rotate(onStage * (movement === 1 ? 0.12 : 0.062) * sway + (1 - intro) * 0.38)
  const cam = camera(c, yaw, tilt)
  if (split) {
    const side = Math.max(from, n)
    const u = 1 / side
    const small = 1 - u
    cam.box(0, 0, 0, small, small, small, texture(side - 1))
    const t = expanding ? time : reveal - time
    for (const [i, { x, y, z }] of shell.entries()) {
      const group = x + y + z - 1
      const remaining = 1 - ease(clamp((t - group * 0.5) * 2))
      const shift = remaining * (0.3 + group * 0.04)
      c.save()
      c.globalAlpha = (1 - remaining * (peeling ? 0.13 : 0.78)) * 0.92
      cam.box(x * (small + shift), y * (small + shift), z * (small + shift),
        x ? u : small, y ? u : small, z ? u : small, pieces[i], side)
      c.restore()
    }
    // Dissolve from the highlighted new layer into its final place-value colours.
    c.globalAlpha = ease(clamp((time - reveal + 0.16) / 0.16))
  }
  if (!split || c.globalAlpha > 0) cam.box(0, 0, 0, 1, 1, 1, texture(n))
  if (!split) {
    const dx = (Math.cos(yaw) + Math.sin(yaw)) * 50
    const dy = (Math.sin(yaw) - Math.cos(yaw)) * Math.sin(tilt) * 50
    ear(c, -dx, -dy, -1, pulse, accent)
    ear(c, dx, dy, 1, pulse, accent)
    c.save()
    cam.front()
    visor(c, n, pulse, hit, accent)
    c.restore()
  }
  c.restore()
}
