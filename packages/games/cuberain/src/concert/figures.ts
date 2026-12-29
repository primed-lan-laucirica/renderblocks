import { ear, visor } from './performer'
import { label, reveal } from './sequence'
import type { Diagram } from './catalog'

type Pen = CanvasRenderingContext2D
const aqua = '#42e5f6', gold = '#ffce42', rose = '#ff729c', violet = '#a993ff'
const palette = [aqua, gold, rose, violet, '#7affb0']
const ink = '#19153d'

// One path per grid. Beyond the legible scale show the solid face, never
// substitute a smaller, countable number of cells for the actual quantity.
function panel(c: Pen, x: number, y: number, w: number, h: number, color: string, cols = 1, rows = 1) {
  if (w <= 0 || h <= 0) return
  const r = Math.min(5, w / 5, h / 5)
  const fill = c.createLinearGradient(x, y, x, y + h)
  fill.addColorStop(0, '#fff')
  fill.addColorStop(.08, color)
  fill.addColorStop(.85, color)
  fill.addColorStop(1, '#5351a1')
  c.beginPath()
  c.roundRect(x, y, w, h, r)
  c.strokeStyle = ink
  c.lineWidth = 2.6
  c.stroke()
  c.fillStyle = fill
  c.fill()
  if (w / cols < 3 || h / rows < 3) return
  c.beginPath()
  for (let i = 1; i < cols; i++) {
    const px = x + w * i / cols
    c.moveTo(px, y)
    c.lineTo(px, y + h)
  }
  for (let i = 1; i < rows; i++) {
    const py = y + h * i / rows
    c.moveTo(x, py)
    c.lineTo(x + w, py)
  }
  c.strokeStyle = '#201643ac'
  c.lineWidth = Math.min(1.6, w / cols / 5, h / rows / 5)
  c.stroke()
}
function tag(c: Pen, value: string, x: number, y: number, width: number, size = 17) {
  c.fillStyle = ink
  c.font = '900 ' + Math.min(size, width * 1.45 / value.length) + 'px system-ui'
  c.textAlign = 'center'
  c.textBaseline = 'middle'
  c.fillText(value, x, y, width)
}

export function figure(c: Pen, d: Diagram, n: number, time: number, pulse: number, touch: number) {
  const phase = pulse * Math.PI
  const sway = Math.sin(phase / 2)
  const gap = 18 * (1 - Math.min(1, time / reveal)) ** 1.65
  const hit = Math.max(touch, Math.max(0, 1 - Math.abs(time - reveal) * 3))
  const scale = 1 + hit * .045
  c.save()
  c.translate(5 * sway, 6 - 6 * Math.abs(Math.sin(phase)))
  c.rotate(.045 * sway)
  c.scale(scale, scale)
  c.save()
  c.translate(-33, -106 + 2 * Math.cos(phase))
  c.scale(.66, .66)
  ear(c, 9, 49, -1, pulse, gold)
  ear(c, 91, 49, 1, pulse, gold)
  visor(c, n, pulse, hit, aqua)
  c.restore()
  switch (d.kind) {
    case 'square': {
      const k = d.side
      const unit = Math.max(3, 112 / k), edge = 112 - unit
      panel(c, -56, -56, edge, edge, aqua, k - 1, k - 1)
      panel(c, 56 - unit + gap, -56, unit, edge, gold, 1, k - 1)
      panel(c, -56, 56 - unit + gap, edge, unit, gold, k - 1)
      panel(c, 56 - unit + gap, 56 - unit + gap, unit, unit, rose)
      break
    }
    case 'grid': {
      const { cols, rows, extra = 0 } = d
      const unit = Math.min(150 / (cols + Number(!!extra)), 106 / rows)
      const w = cols * unit, h = Math.max(12, rows * unit)
      const strip = Math.max(3, unit)
      const x = -(w + (extra ? strip : 0)) / 2
      panel(c, x, -h / 2, w, h, aqua, cols, rows)
      if (extra) panel(c, x + w + gap, -h / 2, strip, h * extra / rows, rose, 1, extra)
      break
    }
    case 'copies': {
      const { count, unit } = d
      const cols = count <= 3 ? count : count <= 6 ? 3 : 5
      const rows = Math.ceil(count / cols)
      const w = Math.min(102, 156 / cols), h = Math.min(92, 110 / rows)
      for (let i = 0; i < count; i++) {
        const x = (i % cols - (cols - 1) / 2) * (w + gap * .5)
        const y = (Math.floor(i / cols) - (rows - 1) / 2) * (h + gap * .4)
        let a = Math.floor(Math.sqrt(unit))
        if (unit <= 64) while (unit % a) a--
        const small = unit <= 64 && a >= 1
        panel(c, x - w / 2, y - h / 2, w - 1, h - 1, palette[i % palette.length],
          small ? a : 1, small ? unit / a : 1)
        if (!small || unit === 1) tag(c, label(unit), x, y, w - 5)
      }
      break
    }
  }
  c.restore()
}
