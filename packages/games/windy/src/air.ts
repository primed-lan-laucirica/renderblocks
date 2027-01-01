import { hash } from './sky'

type Brush = CanvasRenderingContext2D
const LEAVES = ['#57ac56', '#f09533', '#92b932', '#ec6e3e']
const wrap = (n: number, span: number) => ((n % span) + span) % span

/** Little wind curls and tapered streaks run behind the characters. */
function stream(g: Brush, x: number, y: number, length: number, curl: boolean) {
  g.beginPath()
  g.moveTo(x - length, y)
  g.bezierCurveTo(x - length * 0.62, y, x - length * 0.28, y - 11, x, y - 5)
  if (curl) {
    g.bezierCurveTo(x + 22, y, x + 24, y - 24, x + 9, y - 23)
    g.bezierCurveTo(x - 2, y - 22, x, y - 12, x + 5, y - 13)
  }
  g.stroke()
  g.beginPath()
  g.moveTo(x - length * 0.68, y + 6)
  g.quadraticCurveTo(x - length * 0.42, y + 7, x - length * 0.28, y + 3)
  g.stroke()
}

function leaf(g: Brush, x: number, y: number, spin: number, id: number) {
  g.save()
  g.translate(x, y)
  g.rotate(spin)
  g.scale(1, 0.42 + 0.58 * Math.abs(Math.sin(spin * 0.7)))
  g.beginPath()
  g.moveTo(-7, 0)
  g.quadraticCurveTo(-1, -8, 8, 0)
  g.quadraticCurveTo(2, 8, -7, 0)
  g.fillStyle = LEAVES[id % LEAVES.length]
  g.fill()
  g.fillStyle = '#fff7b66e'
  g.beginPath()
  g.moveTo(-7, 0)
  g.quadraticCurveTo(-1, -8, 8, 0)
  g.fill()
  g.restore()
}

/** Each object has a different phase along a continuous path. The initial
 * breeze fills the view, and pressing Gust accelerates the existing flow. */
export function drawAir(g: Brush, w: number, h: number, cameraX: number, travel: number, speed: number, fade: number) {
  if (fade <= 0) return
  const u = Math.max(0.62, Math.min(1.6, w / 760, h / 370))
  const width = w / u, height = h / u
  const force = Math.min(1, speed / 32)
  g.save()
  g.scale(u, u)
  g.strokeStyle = '#ffffff'
  g.lineWidth = 1.6 + force * 1.3
  g.lineCap = 'round'
  const count = Math.ceil(width / 33)
  for (let i = 0; i < count; i++) {
    const stroke = i % 3 === 0
    const progress = travel * (9 + 6 * hash(i + 15.6))
    const span = width + 270
    const x = wrap(hash(i + 0.4) * span + progress - cameraX * 6, span) - 48
    const wave = progress * 0.023 + i * 1.8
    const y = height * (0.17 + 0.72 * hash(i + 2.6)) + Math.sin(wave) * 13 + (1 - fade) ** 2 * 52
    const pulse = 0.5 + 0.5 * Math.sin(wave * 0.57)
    if (stroke) {
      g.globalAlpha = fade * (0.29 + 0.56 * force) * pulse
      stream(g, x, y, 38 + force * 80 + hash(i) * 26, i % 2 === 0)
    } else {
      g.globalAlpha = fade * (0.52 + force * 0.32) * (0.32 + 0.68 * pulse)
      leaf(g, x, y, wave * 0.86 + (1 - fade) * 3, i)
    }
  }
  g.restore()
}
