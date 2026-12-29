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
    case 'triangle': {
      const k = d.side
      const u = 112 / k
      if (k <= 36) {
        for (let j = 1; j <= k; j++) {
          panel(c, -56, -56 + (j - 1) * u + (j === k ? gap : 0), j * u, u,
            j === k ? gold : j % 2 ? aqua : violet, j)
        }
      } else {
        c.beginPath()
        c.moveTo(-56, -56)
        c.lineTo(-56, 53)
        c.lineTo(53, 53)
        c.closePath()
        c.fillStyle = aqua
        c.fill()
        c.strokeStyle = ink
        c.stroke()
        panel(c, -56, 53 + gap, 112, 3, gold)
      }
      break
    }
    case 'odd':
    case 'even':
    case 'oblong': {
      const k = d.side
      const width = d.kind === 'odd' ? k : k + 1
      const unit = Math.min(112 / k, 135 / width)
      const x = -width * unit / 2, y = -k * unit / 2
      const u = Math.max(3, unit)
      const w = -2 * x, h = -2 * y
      if (d.kind === 'oblong') panel(c, x, y, w - u, h - u, violet, k, k - 1)
      if (d.kind === 'even') {
        panel(c, -70, -38 - gap, 140, 38, aqua, k)
        panel(c, -70, gap, 140, 38, gold, k)
      } else {
        panel(c, -x - u + gap, y, u, h, gold, 1, k)
        panel(c, x, -y - u + gap, w - u, u, aqua, width - 1)
      }
      break
    }
    case 'fourth':
    case 'cubeSum': {
      const k = d.side
      // The corner added to T(k-1)² has width k, so its area is k³.
      if (d.kind === 'cubeSum') {
        const side = k * (k + 1) / 2, strip = Math.max(3, 112 * k / side)
        const rest = 112 - strip
        panel(c, -56, -56, rest, rest, aqua, side - k, side - k)
        panel(c, 56 - strip + gap, -56, strip, rest, gold, k, side - k)
        panel(c, -56, 56 - strip + gap, 112, strip, gold, side, k)
      } else if (k <= 9) {
        const u = 112 / k
        for (let i = 0; i < k; i++) for (let j = 0; j < k; j++) {
          const pitch = u + gap * 1.4 / k
          panel(c, (i - (k - 1) / 2) * pitch - u / 2, (j - (k - 1) / 2) * pitch - u / 2,
            u, u, (i + j) % 2 ? aqua : gold, k, k)
        }
      } else {
        panel(c, -56, -56, 112, 112, aqua, k, k)
        if (gap) panel(c, 56 - 112 / k + gap, 56 - 112 / k + gap, 112 / k, 112 / k, gold, k, k)
      }
      break
    }
    case 'shell': {
      // Three n by n−1 faces and one corner, arranged around a shared axis.
      const k = d.side
      const size = k === 1 ? 66 : Math.max(5, 69 / k)
      if (k > 1) for (let i = 0; i < 3; i++) {
        c.save()
        c.rotate(i * Math.PI * 2 / 3)
        c.translate(gap * .8, -gap * .5)
        c.transform(.87, -.5, 0, 1, 0, 0)
        const h = 69 - size
        panel(c, 0, -h, 69, h, palette[i], k, k - 1)
        c.restore()
      }
      panel(c, -size / 2, -size / 2, size, size, violet)
      break
    }
    case 'pyramid': {
      const k = d.side
      const layers = Math.min(k, 16)
      for (let i = layers; i > 0; i--) {
        const width = 88 * i / layers
        c.save()
        c.translate(0, 54 * (i / layers - .62) + (i === layers ? gap : 0))
        c.transform(.82, .37, -.82, .37, 0, 0)
        panel(c, -width / 2, -width / 2, width, width, i === layers ? gold : i % 2 ? aqua : rose, k > 16 ? 1 : i, k > 16 ? 1 : i)
        c.restore()
      }
      break
    }
    case 'binary': {
      const cols = Math.min(8, d.digits.length)
      const pitch = Math.min(46, 168 / cols)
      for (let i = 0; i < d.digits.length; i++) {
        const bit = d.digits[i]
        const x = (i % cols - (cols - 1) / 2) * pitch
        const y = (d.digits.length > cols ? (i < cols ? -27 : 27) : 0) + (bit === '1' ? -1 : 1) * gap * .45
        panel(c, x - pitch / 2, y - 21, pitch - 1, 42, bit === '1' ? gold : violet)
        tag(c, bit, x, y, pitch - 3, 23)
      }
      break
    }
    case 'split': {
      for (let i = 0; i < d.count; i++) {
        const width = 148 / d.count
        const x = -74 + i * width
        panel(c, x - (i === 0 ? gap : 0), -43, width, 86, i === 0 ? gold : violet)
      }
      break
    }
    case 'fib': {
      const total = d.a + d.b
      if (!total) {
        tag(c, '0', 0, 0, 90, 74)
        break
      }
      const left = 154 * d.a / total
      if (d.a) {
        panel(c, -77 - gap / 2, -38, left, 76, aqua)
        tag(c, label(d.a), -77 - gap / 2 + left / 2, 0, left - 4)
      }
      panel(c, -77 + left + gap / 2, -38, 154 - left, 76, gold)
      tag(c, label(d.b), (left + gap) / 2, 0, 150 - left)
      break
    }
    case 'grid': {
      const { cols, rows, extra = 0 } = d
      if (!extra && gap > 0) {
        // Unfold an exact rectangle into one strip on a hold.
        const w = Math.min(150, 106 * cols / rows)
        const width = w / cols
        const h = Math.min(106, 150 * rows / cols)
        const stretch = gap / 18
        const side = width * (1 - stretch) + 150 / (cols * rows) * stretch
        const height = Math.max(12, h * (1 - stretch) + 28 * stretch)
        if (rows <= 24) {
          for (let j = 0; j < rows; j++) {
            const x = -w / 2 + (w / 2 - 75 + j * 150 / rows) * stretch
            const y = -height / 2 + j * height / rows * (1 - stretch)
            panel(c, x, y, side * cols, height / rows * (1 - stretch) + height * stretch,
              j % 2 ? gold : aqua, cols)
          }
        } else panel(c, -75, -height / 2, 150, height, aqua)
        break
      }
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
