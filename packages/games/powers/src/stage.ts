import { model } from './model'
import { world, panorama, oval, star } from './worlds'
import type { State, Phase } from './rules'
import type { LookFor } from './draw'

export const LAND_MS = 610
const tau = Math.PI * 2
const clamp = (x: number) => Math.min(1, Math.max(0, x))

export function theater() {
  const sky = panorama()
  return (el: HTMLCanvasElement, arena: HTMLElement, s: State, look: LookFor,
    phase: Phase | undefined, t: number, elapsed: number) => {
    const g = el.getContext('2d')
    const w = el.clientWidth, h = el.clientHeight
    if (!w || !h || !g) return 0
    const dpr = Math.min(2, window.devicePixelRatio || 1, Math.sqrt(1600000 / (w * h)))
    if (el.width !== Math.round(w * dpr)) el.width = Math.round(w * dpr)
    if (el.height !== Math.round(h * dpr)) el.height = Math.round(h * dpr)
    g.setTransform(dpr, 0, 0, dpr, 0, 0)
    const zoom = phase?.kind === 'zoom'
    const z = zoom ? Math.sin(t * Math.PI) : 0
    const landing = phase ? 0 : clamp(1 - elapsed / LAND_MS)
    const room = arena.offsetHeight
    const foot = arena.offsetTop + room * .91
    const id = world(s.n, s.e)
    const target = phase ? world(s.n, phase.to.e) : id
    const scale = Math.max(w / 1600, h / 1000)
    const drawSky = (index: number) => {
      const sw = 1600 * scale * (1 + z * .11)
      const sh = 1000 * scale * (1 + z * .11)
      const top = Math.max(h - sh, Math.min(0, foot - sh * .74))
      g.drawImage(sky(index, w < h), (w - sw) / 2, top, sw, sh)
    }
    drawSky(id)
    if (target !== id) {
      g.globalAlpha = t * t * (3 - 2 * t)
      drawSky(target)
      g.globalAlpha = 1
    }

    const r = Math.min(.435 * w, .55 * room)
    const x = w / 2
    const accent = id <= 1 ? '#fdadff' : id >= 5 ? '#61fffd' : '#fff1ac'
    const halo = g.createRadialGradient(x, foot - r * .62, 0, x, foot - r * .62, 1.36 * r)
    halo.addColorStop(0, '#fffefa99')
    halo.addColorStop(1, '#fffefa00')
    oval(g, x, foot - r * .62, 1.36 * r, 1.36 * r, halo)
    if (zoom && z > 0) {
      for (let i = 0; i < 65; i++) {
        const a = 2.4 * i
        const progress = phase.dir === 'out' ? 1 - t : t
        const k = (i * .618 + progress) % 1
        const radius = r * (.34 + k * 1.8)
        g.strokeStyle = '#e2fdff'
        g.lineWidth = (1 + i % 3) * z
        g.globalAlpha = z * .6
        g.beginPath()
        g.moveTo(x + radius * Math.cos(a), foot - .66 * r + radius * Math.sin(a))
        g.lineTo(x + radius * 1.21 * Math.cos(a), foot - .66 * r + radius * 1.21 * Math.sin(a))
        g.stroke()
      }
      g.globalAlpha = 1
    }

    // Turntable, lit rim and contact shadow.
    oval(g, x, foot + .11 * r, r, r * .16, '#1b143b62')
    oval(g, x, foot + .055 * r, r, r * .18, '#231752')
    oval(g, x, foot + .029 * r, r, r * .18, accent)
    oval(g, x, foot + .013 * r, r, r * .18, '#504892')
    oval(g, x, foot, r, r * .18, '#fff7e7')
    const floor = g.createLinearGradient(0, foot - .2 * r, 0, foot + .2 * r)
    floor.addColorStop(0, '#9fdfff')
    floor.addColorStop(.55, '#dde5ff')
    floor.addColorStop(1, '#989cee')
    oval(g, x, foot, .973 * r, r * .16, floor)
    for (let i = 0; i < 24; i++) {
      const a = ((i + (zoom ? t * 3 : 0)) / 24) * tau
      oval(g, x + Math.cos(a) * r * .9, foot + Math.sin(a) * r * .135, r * .016, r * .007, '#ffffff')
    }
    oval(g, x, foot - .023 * r, r * .54, r * .068, '#25185728')
    oval(g, x, foot - .018 * r, r * .39, r * .042, '#25185742')
    const tagRoom = Math.min(52, room * .15)
    const y = model(g, s, look, phase, t, w * .94, room * .87 - tagRoom, foot, landing)
    if (landing > 0) {
      const count = s.cube ? 36 : 14
      for (let i = 0; i < count; i++) {
        const a = i * 2.4 + s.e
        const k = (.55 + (1 - landing ** 3) * .48) * (1 + Math.cos(i) * .13)
        g.globalAlpha = Math.min(1, landing * 3)
        star(g, x + r * Math.cos(a) * k, foot - r * (.65 + Math.sin(a) * k),
          r * (.023 + .03 * (i % 4) / 3) * landing, i % 2 ? '#fff' : '#ffdc4d')
      }
      g.globalAlpha = 1
    }
    return y - arena.offsetTop
  }
}
