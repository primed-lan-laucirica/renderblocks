import { createNamespacedStorage } from '@renderblocks/kernel'
import { dumpTruck, engine, excavator, rescue, rocket } from './vehicles'

export const themes = ['Auto', 'Construction', 'Storm rescue', 'Space'] as const
export type Theme = typeof themes[number]
const storage = createNamespacedStorage('sneeze')
export function preference(): Theme {
  const name = storage.get('background')
  return themes.find(theme => theme === name) ?? 'Auto'
}
export function selectTheme(theme: Theme) {
  storage.set('background', theme)
}
export function sceneIndex(theme: Theme, depth: number, start: number) {
  return theme === 'Auto' ? Math.min(2, Math.max(start, depth)) : themes.indexOf(theme) - 1
}

type G = CanvasRenderingContext2D
const tau = 2 * Math.PI
const palette = [
  ['#0063b3', '#57c6fc', '#ffe0a3', '#4689b5', '#225486'],
  ['#0f1940', '#465a9e', '#ffad66', '#40487a', '#18274e'],
  ['#050f31', '#26398c', '#27bfdb', '#433980', '#222252'],
]

function dot(g: G, x: number, y: number, r: number, fill: string | CanvasGradient) {
  g.fillStyle = fill
  g.beginPath()
  g.arc(x, y, r, 0, tau)
  g.fill()
}

function glow(g: G, x: number, y: number, radius: number, tint: string) {
  const light = g.createRadialGradient(x, y, 0, x, y, radius)
  light.addColorStop(0, tint)
  light.addColorStop(1, tint.slice(0, 7) + '00')
  dot(g, x, y, radius, light)
}

function planet(g: G, x: number, y: number, r: number) {
  g.save()
  g.translate(x, y)
  g.rotate(-.34)
  glow(g, 0, 0, r * 1.65, '#ff6956a8')
  const ring = (from: number) => {
    for (const [radius, width, color] of [[1.73,.07,'#fff9e9'],[1.49,.26,'#ffc05b'],[1.26,.07,'#ec805d']] as const) {
      g.strokeStyle = color
      g.lineWidth = r * width
      g.beginPath()
      g.ellipse(0, 0, radius * r, radius * r * .21, 0, from, from + Math.PI)
      g.stroke()
    }
  }
  ring(Math.PI)
  const gas = g.createLinearGradient(0, -r, 0, r)
  for (const [i, col] of ['#fff0a0','#ffba48','#ff9643','#ffdc87','#fc7b35','#ffac52','#db593e','#993757','#52285d'].entries()) gas.addColorStop(i / 8, col)
  dot(g, 0, 0, r, gas)
  ring(0)
  g.restore()
}

function crane(g: G, x: number, y: number, r: number) {
  g.save()
  g.translate(x, y)
  g.scale(r / 200, r / 200)
  g.lineWidth = 2.5
  g.strokeStyle = '#875121'
  g.stroke(new Path2D('M-38 0L5 -38L149 0M111 2V63M117 2V63'))
  g.fillStyle = '#db650d'
  g.fillRect(-40, -1, 200, 12)
  g.fillRect(0, 0, 14, 426)
  g.fillStyle = '#fca524'
  g.fillRect(-40, -3, 200, 11)
  g.fillRect(0, 0, 11, 426)
  g.strokeStyle = '#ffe282'
  for (let k = 0; k < 19; k++) {
    g.beginPath()
    g.moveTo(-39 + k * 10, k % 2 ? -2 : 7)
    g.lineTo(-29 + k * 10, k % 2 ? 7 : -2)
    g.stroke()
  }
  g.fillStyle = '#ff9c13'
  g.fill(new Path2D('M-2 0L5 -43L15 0Z'))
  g.fillStyle = '#274161'
  g.fillRect(-37, 8, 26, 16)
  g.fillRect(13, 10, 17, 20)
  g.fillStyle = '#b2e7ff'
  g.fillRect(16, 12, 11, 11)
  g.fillStyle = '#fd9222'
  g.fillRect(108, 56, 13, 11)
  g.strokeStyle = '#192b46'
  g.stroke(new Path2D('M114 65v10q-7 9 -11 0'))
  g.restore()
}

/** Cache the detailed skyline at the screen's aspect ratio. The moving equipment is drawn separately. */
function skyline(index: number, width: number, height: number) {
  const c = document.createElement('canvas')
  c.width = width
  c.height = height
  const g = c.getContext('2d')!
  const w = c.width, h = c.height, r = Math.min(w, h)
  const colors = palette[index]
  const sky = g.createLinearGradient(0, 0, 0, h)
  sky.addColorStop(0, colors[0])
  sky.addColorStop(.56, colors[1])
  sky.addColorStop(1, colors[2])
  g.fillStyle = sky
  g.fillRect(0, 0, w, h)
  if (index === 2) {
    glow(g, .7*w, .4*h, r*.72, '#8836e7b3')
    glow(g, .18*w, .64*h, r*.52, '#05cbf5b3')
    for (let i = 0; i < 230; i++) {
      const x = ((i * .7757) % 1) * w, y = ((i * i * .15391) % 1) * h
      dot(g, x, y, r * (.0008 + (i % 7) * .00033), i % 2 ? '#fffffa' : '#82ebff')
      if (i % 13 === 0) {
        glow(g, x, y, .016 * r, '#4edfffb0')
        g.fillStyle = '#dcfbff'
        g.fillRect(x - r*.006, y - .7, r*.012, 1.4)
        g.fillRect(x - .7, y - r*.008, 1.4, r*.016)
      }
    }
    const moon = g.createRadialGradient(.46*w, h*3.77, 0, .46*w, h*3.77, h*2.99)
    moon.addColorStop(.94, '#132b78')
    moon.addColorStop(.989, '#387be9')
    moon.addColorStop(1, '#aeffff')
    dot(g, .46*w, h*3.77, h*2.99, moon)
  } else {
    const storm = index === 1
    glow(g, .73*w, .36*h, .52*r, storm ? '#868dffb3' : '#fffcbfdd')
    if (!storm) dot(g, .73*w, .36*h, .066*r, '#fffbd1')
    for (let i = 0; i < 9; i++) {
      const x = ((i * .38) % 1) * w, y = (.22 + i * .143 % .46) * h
      const a = r * (.062 + .018 * (i % 3))
      g.save()
      g.translate(x, y)
      g.scale(1, storm ? .72 : .46)
      const mist = g.createLinearGradient(0, -a*1.4, 0, a*.55)
      mist.addColorStop(0, storm ? '#19264ac9' : '#fffffff5')
      mist.addColorStop(1, storm ? '#272e6063' : '#efffff55')
      g.fillStyle = mist
      g.scale(a, a)
      g.fill(new Path2D('M-2.7 .44Q-2.72 -.23 -1.65 -.32Q-1.4 -1.6 -.35 -1.25Q.25 -1.18 .52 -.52Q1.5 -.93 1.88 -.15Q2.5 -.25 2.7 .44Q2.4 .9 -2.2 .65Z'))
      g.restore()
    }
    if (storm) {
      g.fillStyle = '#192449'
      g.fillRect(0, 0, w, h * .17)
      for (let j = 0; j <= 12; j++) dot(g, j * w / 12, .145*h, w/22 + r * (.06 + .028*Math.sin(j*2)), '#192449')
    } else {
      crane(g, .08*w, .45*h, .42*r)
      crane(g, .84*w, .61*h, .27*r)
    }
  }
  for (let row = 0; row < 2; row++) {
    if (index === 2) {
      // Low lunar ridges silhouetted against the atmosphere.
      g.fillStyle = colors[3 + row]
      g.beginPath()
      g.moveTo(0, h)
      for (let j = 0; j <= 46; j++) {
        const u = j / 46
        const ridge = .051 * Math.cos(14*u + row) + .017 * Math.sin(38*u) + .012 * Math.cos(143*u)
        g.lineTo(u * w, (.875 + row*.075 - ridge) * h)
      }
      g.lineTo(w, h)
      g.fill()
      continue
    }
    for (let j = 0; j < 25; j++) {
      const x = j * w / 24
      const y = h * (.64 + row * .18 + .17 * ((j * .379 + row * .12) % 1))
      g.fillStyle = colors[3 + row]

      const a = w / 24
      g.fillRect(x, y, a + 1, h - y)
      if (j % 3 === 0) g.fillRect(x + .25*a, y - .025*h, a*.55, .026*h)
      g.fillStyle = index ? '#ffd47fb5' : '#8fe7ff75'
      for (let k = 0; k < 12; k++) {
        if ((j * 11 + k) % 5 < 2) continue
        g.fillRect(x + a * (.16 + .43 * (k % 2)), y + (.024 + .03 * (k >> 1)) * h, .23 * a, .012*h)
      }
    }
  }
  return c
}

// Keep the machines outside the main play area. On tall phones they travel along a high bridge.
function action(g: G, index: number, w: number, h: number, time: number, gust: number, map: boolean, finish: number) {
  const tall = h > w * 1.32 && !map
  const y = map ? h * .974 : tall ? h * (.423 + .14 * finish) : h * .968
  const unit = Math.min(w * (map || tall ? .35 : h > w ? .174 : .217), h * (map ? .27 : .39)) / 200
  const vehicle = (x: number, scale: number, draw: (g: G, t: number) => void) => {
    g.save()
    g.translate(x, y)
    g.scale(unit * scale, unit * Math.abs(scale))
    draw(g, time)
    g.restore()
  }
  if (index === 2) {
    const x = w * .845 + unit * 9 * Math.sin(.65 * time)
    const orbit = h * (.33 + (tall ? .18 * finish : 0))
    planet(g, .185*w, orbit, .104*Math.min(w,h))
    const ry = map ? y - unit * 96 : tall ? orbit : .48 * h
    g.save()
    g.translate(x, ry + Math.cos(time) * unit * 8)
    g.scale(unit * .95, unit * .95)
    rocket(g, time, gust)
    g.restore()
    for (let i = 0; i < 4; i++) {
      const u = (time * .09 + .27*i) % 1
      const x = w * (1.2 - u * 1.5)
      const y = h * (.07 + .17 * i + .4 * u)
      const light = g.createLinearGradient(x, y, x + .08*w, y - .022*h)
      light.addColorStop(0, '#dcffff')
      light.addColorStop(1, '#87f6ff00')
      g.strokeStyle = light
      g.lineWidth = 2
      g.beginPath()
      g.moveTo(x, y)
      g.lineTo(x + .08*w, y - .022*h)
      g.stroke()
    }
    return
  }
  const rain = index === 1
  if (rain) {
    g.save()
    g.strokeStyle = '#baeaff42'
    g.lineWidth = 1.2
    g.beginPath()
    for (let i = 0; i < 96; i++) {
      const p = (i * .4117 + time * (.53 + .08*(i%3))) % 1
      const x = ((i * .618 + 1 - p * .093) % 1) * w
      g.moveTo(x, p * h)
      g.lineTo(x - .002*w, (p + .018)*h)
    }
    g.stroke()
    // A local glow along a fork of lightning, never a full-screen flash.
    g.globalAlpha *= Math.min(1, .18 + .19 * (1 + Math.sin(time * 1.26)) + .7*gust)
    g.translate(w * .79, h * .15)
    g.scale(Math.min(w, h) / 520, h / 520)
    g.lineJoin = 'round'
    const bolt = new Path2D('M10 0L-22 60L-4 57L-47 125L-20 117L-70 191M-22 60L-55 84L-54 102L-81 121M-27 124L10 136L22 158')
    for (const [size,color] of [[19,'#7f8bff46'],[9,'#89c5ff75'],[4,'#ebffff']] as const) {
      g.strokeStyle = color
      g.lineWidth = size
      g.stroke(bolt)
    }
    g.restore()
  }
  const deck = Math.max(7, unit*14)
  g.fillStyle = rain ? '#202d4b' : '#31455c'
  g.fillRect(0, y - 2, w, deck + 2)
  g.fillStyle = rain ? '#7396c5' : '#91adc5'
  g.fillRect(0, y + deck, w, 3)
  g.fillStyle = rain ? '#d5ecff' : '#ffbd30'
  for (let j = 0; j < w; j += 42) g.fillRect(j, y + 2, 24, 2.5)
  if (tall) {
    g.fillStyle = '#2a4b754d'
    for (const x of [.05, .33, .64, .92]) g.fillRect(w*x, y + deck + 3, .03*w, h - y)
  }
  if (rain) {
    vehicle(w * .023, 1.12, engine)
    const lampX = .975*w - unit * .92 * 37
    const lampY = y - unit * .92 * 87
    const sweep = w * (.24 + Math.sin(time * .62) * .075)
    const beam = g.createLinearGradient(0, lampY, 0, lampY - unit * 123)
    beam.addColorStop(0, '#ffffc7af')
    beam.addColorStop(1, '#fffabc00')
    g.fillStyle = beam
    g.beginPath()
    g.moveTo(lampX, lampY)
    g.lineTo(lampX - sweep, lampY - 123*unit)
    g.lineTo(lampX - sweep + w*.13, lampY - 123*unit)
    g.fill()
    vehicle(.975*w, -.92, rescue)
  } else {
    for (let j = 0; j < 16; j++) {
      const x = 120 + j * 6, a = 5 + 11 * Math.sin(j / 15 * Math.PI)
      dot(g, .014*w + x * unit, y - a * unit, a * unit, j % 2 ? '#955739' : '#bc7140')
    }
    vehicle(.014*w, 1, excavator)
    vehicle(.978*w, -1, dumpTruck)
  }
}

export function backdrop(start = 0, theme = preference(), map = false) {
  const skies: HTMLCanvasElement[] = []
  const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  let horizon = 0, finish = 0
  let active = -1, from = -1, fade = 1, time = 0, last = 0
  return (g: G, w: number, h: number, floor: number, t: number, depth: number, gust: number, complete = false) => {
    if (w < 1 || h < 1) return
    const dt = Math.min(.08, Math.max(0, t - last))
    last = t
    // Move the orbital scene clear of the final sum on narrow screens.
    finish += (Number(complete) - finish) * (still ? 1 : 1 - Math.exp(-dt*7))
    if (!still) time += dt * (1 + 1.35 * gust)
    const y = Math.max(1, Math.min(h, floor))
    // Avoid resizing the cached sky on every frame of a camera move.
    if (Math.abs(y - horizon) > horizon * .15) horizon = y
    const scale = Math.min(1600 / w, 1100 / horizon)
    const width = Math.round(w * scale), height = Math.round(horizon * scale)
    const next = sceneIndex(theme, depth, start)
    if (active !== next) {
      from = active
      active = next
      fade = from < 0 || still ? 1 : 0
    }
    fade = Math.min(1, fade + dt * 1.65)
    const paint = (index: number, alpha: number) => {
      if (skies[index]?.width !== width || skies[index].height !== height) skies[index] = skyline(index, width, height)
      g.save()
      g.globalAlpha = alpha
      g.drawImage(skies[index], 0, 0, w, y)
      g.beginPath()
      g.rect(0, 0, w, y)
      g.clip()
      action(g, index, w, y, time, still ? 0 : gust, map, finish)
      g.restore()
    }
    if (fade < 1) paint(from, 1)
    paint(active, fade)
    if (y === h) return
    const ground = g.createLinearGradient(0, y, 0, h)
    ground.addColorStop(0, '#8299b5')
    ground.addColorStop(.22, '#b5ccdf')
    ground.addColorStop(1, '#e4eff7')
    g.fillStyle = ground
    g.fillRect(0, y, w, h - y)
    g.fillStyle = '#17355326'
    for (let x = 0; x <= w; x += 96) {
      g.beginPath()
      g.moveTo(x, y)
      g.lineTo(x + 2, y)
      g.lineTo(x + 2 + (x - w / 2) * .45, h)
      g.lineTo(x + (x - w / 2) * .45, h)
      g.fill()
    }
    g.fillStyle = '#1a314c'
    g.fillRect(0, y, w, 7)
    g.fillStyle = ['#ffcf36','#ff7d42','#71ffff'][active]
    for (let x = 0; x < w; x += 28) {
      g.beginPath()
      g.moveTo(x, y)
      g.lineTo(x + 15, y)
      g.lineTo(x + 10, y+7)
      g.lineTo(x - 5, y+7)
      g.fill()
    }
  }
}
