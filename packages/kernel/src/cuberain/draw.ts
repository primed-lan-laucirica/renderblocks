/**
 * Cube Raining — 60 fps 2.5D Canvas Renderer
 *
 * Implements the 5 visual worlds + authentic community-inspired character designs
 * + true scale progression + weather-reactive expressions researched across
 * YouTube "Cubes band numberblocks" videos.
 */
import type { RainCharacter, StageThemeId } from './series'

const RAINBOW = ['#EF4444', '#F97316', '#FACC15', '#22C55E', '#38BDF8', '#6366F1', '#A855F7']

/** Optional custom colors from RenderBlocks Designer (`rb:shared:designs`). */
export function readDesignerColors(): Record<number, string> {
  try {
    if (typeof localStorage === 'undefined') return {}
    const raw = localStorage.getItem('rb:shared:designs')
    if (!raw) return {}
    const parsed = JSON.parse(raw) as Record<string, { color?: string }>
    const out: Record<number, string> = {}
    for (const [k, v] of Object.entries(parsed)) {
      const n = Number(k)
      if (Number.isFinite(n) && v && typeof v.color === 'string') {
        out[n] = v.color
      }
    }
    return out
  } catch {
    return {}
  }
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * Math.max(0, Math.min(1, t))
}

function mixHex(hexA: string, hexB: string, t: number): string {
  const c = Math.max(0, Math.min(1, t))
  const pa = parseInt(hexA.slice(1), 16)
  const pb = parseInt(hexB.slice(1), 16)
  const r = Math.round(((pa >> 16) & 255) * (1 - c) + ((pb >> 16) & 255) * c)
  const g = Math.round(((pa >> 8) & 255) * (1 - c) + ((pb >> 8) & 255) * c)
  const b = Math.round((pa & 255) * (1 - c) + (pb & 255) * c)
  return `rgb(${r},${g},${b})`
}

function shadeHex(hex: string, factor: number): string {
  if (!hex.startsWith('#') || hex.length !== 7) return hex
  const p = parseInt(hex.slice(1), 16)
  const r = Math.max(0, Math.min(255, Math.round(((p >> 16) & 255) * factor)))
  const g = Math.max(0, Math.min(255, Math.round(((p >> 8) & 255) * factor)))
  const b = Math.max(0, Math.min(255, Math.round((p & 255) * factor)))
  return `rgb(${r},${g},${b})`
}

export interface BackdropState {
  width: number
  height: number
  time: number
  chaos: number
  beatPulse: number
  lightningFlash: number
  theme: StageThemeId
  notationBadge?: string
}

/** Draw one of the 5 researched stage backdrops reacting smoothly to `chaos` & `beatPulse`. */
export function drawRainBackdrop(ctx: CanvasRenderingContext2D, st: BackdropState): void {
  const { width: w, height: h, time, chaos, beatPulse, lightningFlash, theme } = st

  if (theme === 'studio-squares') {
    // Crisp bright studio (Mint Mango Squares Band) — dims gently only at high chaos
    const bgTop = mixHex('#FFFFFF', '#E2E8F0', chaos * 0.45)
    const bgBot = mixHex('#F8FAFC', '#CBD5E1', chaos * 0.55)
    const grad = ctx.createLinearGradient(0, 0, 0, h)
    grad.addColorStop(0, bgTop)
    grad.addColorStop(1, bgBot)
    ctx.fillStyle = grad
    ctx.fillRect(0, 0, w, h)

    // Floating tiny tilted geometric squares
    ctx.save()
    ctx.strokeStyle = 'rgba(148,163,184,0.35)'
    ctx.lineWidth = 1.6
    for (let i = 0; i < 18; i++) {
      const x = ((i * 197 + time * (12 + (i % 4) * 6)) % (w + 60)) - 30
      const y = ((i * 131 + Math.sin(time + i) * 18) % (h + 40)) - 20
      const sz = 8 + (i % 3) * 5
      ctx.save()
      ctx.translate(x, y)
      ctx.rotate(time * 0.7 + i)
      ctx.strokeRect(-sz / 2, -sz / 2, sz, sz)
      ctx.restore()
    }
    ctx.restore()

    // Signature top-left purple ribbon badge (`4² = 16`)
    if (st.notationBadge) {
      ctx.save()
      ctx.fillStyle = '#C026D3'
      ctx.beginPath()
      ctx.moveTo(0, 58)
      ctx.lineTo(155, 58)
      ctx.lineTo(128, 96)
      ctx.lineTo(0, 96)
      ctx.closePath()
      ctx.fill()
      ctx.fillStyle = '#FFFFFF'
      ctx.font = '900 18px system-ui, -apple-system, sans-serif'
      ctx.textAlign = 'left'
      ctx.textBaseline = 'middle'
      ctx.fillText(st.notationBadge, 14, 77)
      ctx.restore()
    }
    return
  }

  if (theme === 'synthwave-rain') {
    // Glowing retro sunset + neon mountains + rainbow perspective grid (Rain Collab)
    const grad = ctx.createLinearGradient(0, 0, 0, h)
    grad.addColorStop(0, '#0F0728')
    grad.addColorStop(0.55, '#3B0764')
    grad.addColorStop(1, '#1E1B4B')
    ctx.fillStyle = grad
    ctx.fillRect(0, 0, w, h)

    // Twinkling stars
    ctx.fillStyle = 'rgba(255,255,255,0.65)'
    for (let i = 0; i < 24; i++) {
      const sx = ((i * 173) % 100) * 0.01 * w
      const sy = ((i * 89) % 48) * 0.01 * h
      const r = 1.2 + (i % 3) * 0.6 + Math.sin(time * 3 + i) * 0.4
      ctx.beginPath()
      ctx.arc(sx, sy, Math.max(0.5, r), 0, Math.PI * 2)
      ctx.fill()
    }

    // Glowing retro sun
    const sunR = Math.min(w, h) * (0.21 + beatPulse * 0.015)
    const sunY = h * 0.46
    const sunGrad = ctx.createLinearGradient(0, sunY - sunR, 0, sunY + sunR)
    sunGrad.addColorStop(0, '#FDE047')
    sunGrad.addColorStop(0.55, '#FB7185')
    sunGrad.addColorStop(1, '#C026D3')
    ctx.fillStyle = sunGrad
    ctx.beginPath()
    ctx.arc(w * 0.5, sunY, sunR, 0, Math.PI * 2)
    ctx.fill()

    // Mountain silhouettes
    const horizon = h * 0.6
    ctx.fillStyle = '#1E1B4B'
    ctx.beginPath()
    ctx.moveTo(0, horizon)
    ctx.lineTo(w * 0.16, horizon - h * 0.13)
    ctx.lineTo(w * 0.34, horizon - h * 0.04)
    ctx.lineTo(w * 0.5, horizon - h * 0.14)
    ctx.lineTo(w * 0.72, horizon - h * 0.05)
    ctx.lineTo(w * 0.88, horizon - h * 0.15)
    ctx.lineTo(w, horizon)
    ctx.closePath()
    ctx.fill()

    // Neon perspective rainbow floor
    ctx.fillStyle = '#09051A'
    ctx.fillRect(0, horizon, w, h - horizon)
    const strips = RAINBOW.length
    for (let i = 0; i < strips; i++) {
      const f0 = (i - strips / 2) / strips
      const f1 = (i + 1 - strips / 2) / strips
      ctx.fillStyle = `${RAINBOW[i]}44`
      ctx.beginPath()
      ctx.moveTo(w * 0.5 + f0 * w * 0.24, horizon)
      ctx.lineTo(w * 0.5 + f1 * w * 0.24, horizon)
      ctx.lineTo(w * 0.5 + f1 * w * 1.15, h)
      ctx.lineTo(w * 0.5 + f0 * w * 1.15, h)
      ctx.closePath()
      ctx.fill()
    }
    ctx.strokeStyle = 'rgba(56,189,248,0.45)'
    ctx.lineWidth = 1.5
    for (let row = 0; row < 7; row++) {
      const p = ((row / 7 + (time * (0.4 + chaos * 0.6)) % (1 / 7)) % 1) ** 1.7
      const y = horizon + p * (h - horizon)
      ctx.beginPath()
      ctx.moveTo(0, y)
      ctx.lineTo(w, y)
      ctx.stroke()
    }
    if (lightningFlash > 0.02) {
      ctx.fillStyle = `rgba(244,244,255,${lightningFlash * 0.45})`
      ctx.fillRect(0, 0, w, h)
    }
    return
  }

  // Meadow (Cubes Band 1), Teal-Rain (Cubes Band 2), or Storm-Night (Factorials)
  const skyTop =
    theme === 'teal-rain'
      ? mixHex('#2DD4BF', '#1E3A3A', 0.55 + chaos * 0.35)
      : theme === 'storm-night'
        ? mixHex('#475569', '#050814', 0.35 + chaos * 0.65)
        : chaos < 0.5
          ? mixHex('#7DD3FC', '#94A3B8', chaos * 2)
          : mixHex('#94A3B8', '#0F172A', (chaos - 0.5) * 2)

  const skyBot =
    theme === 'teal-rain'
      ? mixHex('#5EEAD4', '#334155', 0.45 + chaos * 0.35)
      : theme === 'storm-night'
        ? mixHex('#64748B', '#0F172A', 0.35 + chaos * 0.65)
        : chaos < 0.5
          ? mixHex('#E0F2FE', '#CBD5E1', chaos * 2)
          : mixHex('#CBD5E1', '#1E293B', (chaos - 0.5) * 2)

  const grad = ctx.createLinearGradient(0, 0, 0, h)
  grad.addColorStop(0, skyTop)
  grad.addColorStop(1, skyBot)
  ctx.fillStyle = grad
  ctx.fillRect(0, 0, w, h)

  // Lightning sky wash
  if (lightningFlash > 0.02) {
    ctx.fillStyle = `rgba(224,242,254,${lightningFlash * 0.55})`
    ctx.fillRect(0, 0, w, h)
  }

  // Warm sun (sunny meadow only)
  if (theme === 'meadow' && chaos < 0.5) {
    const sunAlpha = 1 - chaos * 2
    ctx.save()
    ctx.globalAlpha = sunAlpha * 0.9
    ctx.fillStyle = '#FDE047'
    ctx.beginPath()
    ctx.arc(w * 0.85, h * 0.17, Math.min(w, h) * 0.068 * (1 + beatPulse * 0.05), 0, Math.PI * 2)
    ctx.fill()
    ctx.restore()
  }

  // Signature fluffy cloud bank along the horizon (just like seyis & Keleven!)
  const cloudColor =
    theme === 'teal-rain'
      ? mixHex('#99F6E4', '#475569', 0.45 + chaos * 0.35)
      : theme === 'storm-night'
        ? mixHex('#64748B', '#1E293B', chaos)
        : chaos < 0.5
          ? mixHex('#FFFFFF', '#94A3B8', chaos * 2)
          : mixHex('#94A3B8', '#1E293B', (chaos - 0.5) * 2)
  ctx.fillStyle = cloudColor
  ctx.globalAlpha = theme === 'meadow' ? 0.86 : 0.55
  const cloudY = h * 0.47
  const puffCount = 9
  const drift = (time * (8 + chaos * 24)) % (w / 4)
  for (let i = -2; i <= puffCount + 2; i++) {
    const px = (i / puffCount) * w - drift
    const pr = Math.min(w, h) * (0.09 + (Math.abs(i) % 3) * 0.025)
    ctx.beginPath()
    ctx.arc(px, cloudY + Math.sin(i * 1.4) * 14, pr, 0, Math.PI * 2)
    ctx.fill()
  }
  ctx.globalAlpha = 1

  // Rolling hills (pastel lime -> misty sage -> stormy dark slate)
  const hillBack =
    theme === 'teal-rain'
      ? mixHex('#6EE7B7', '#3F6212', 0.55)
      : theme === 'storm-night'
        ? mixHex('#334155', '#0B1120', chaos)
        : chaos < 0.5
          ? mixHex('#D9F99D', '#94A3B8', chaos * 1.8)
          : mixHex('#64748B', '#1E293B', (chaos - 0.5) * 2)

  const hillFront =
    theme === 'teal-rain'
      ? mixHex('#86EFAC', '#4D7C0F', 0.58)
      : theme === 'storm-night'
        ? mixHex('#1E293B', '#090D16', chaos)
        : chaos < 0.5
          ? mixHex('#BEF264', '#64748B', chaos * 1.8)
          : mixHex('#475569', '#0F172A', (chaos - 0.5) * 2)

  const sway = Math.sin(time * (1.2 + chaos * 2.5)) * (4 + chaos * 8)

  ctx.fillStyle = hillBack
  ctx.beginPath()
  ctx.moveTo(0, h)
  ctx.lineTo(0, h * 0.61)
  ctx.quadraticCurveTo(w * 0.28 + sway, h * 0.45, w * 0.56, h * 0.58)
  ctx.quadraticCurveTo(w * 0.82 - sway, h * 0.46, w, h * 0.59)
  ctx.lineTo(w, h)
  ctx.closePath()
  ctx.fill()

  ctx.fillStyle = hillFront
  ctx.beginPath()
  ctx.moveTo(0, h)
  ctx.lineTo(0, h * 0.72)
  ctx.quadraticCurveTo(w * 0.35 - sway, h * 0.62, w * 0.68, h * 0.72)
  ctx.quadraticCurveTo(w * 0.88 + sway, h * 0.66, w, h * 0.71)
  ctx.lineTo(w, h)
  ctx.closePath()
  ctx.fill()

  // Keleven-style swaying cartoon trees on meadow theme
  if (theme === 'meadow') {
    const trunkColor = mixHex('#92400E', '#1E293B', chaos * 0.7)
    const leafColor = mixHex('#22C55E', '#14532D', chaos * 0.8)
    for (const [txRatio, tyRatio, scale] of [
      [0.11, 0.69, 0.92],
      [0.88, 0.68, 1.05],
    ] as const) {
      const tx = w * txRatio
      const ty = h * tyRatio
      const bend = Math.sin(time * (2 + chaos * 6) + txRatio * 9) * (3 + chaos * 14)
      ctx.save()
      ctx.translate(tx, ty)
      ctx.scale(scale, scale)
      ctx.strokeStyle = trunkColor
      ctx.lineWidth = 10
      ctx.lineCap = 'round'
      ctx.beginPath()
      ctx.moveTo(0, 0)
      ctx.quadraticCurveTo(bend * 0.5, -24, bend, -46)
      ctx.stroke()

      ctx.fillStyle = leafColor
      for (const [lx, ly, r] of [
        [bend, -60, 22],
        [bend - 16, -48, 16],
        [bend + 16, -48, 16],
      ] as const) {
        ctx.beginPath()
        ctx.arc(lx, ly, r, 0, Math.PI * 2)
        ctx.fill()
      }
      ctx.restore()
    }
  }
}

/** Foreground diagonal rain streaks, splashes, and occasional jagged lightning bolts. */
export function drawRainOverlay(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  time: number,
  chaos: number,
  lightningFlash: number,
  theme: StageThemeId,
): void {
  const effectiveRain =
    theme === 'teal-rain'
      ? Math.max(0.45, chaos)
      : theme === 'storm-night'
        ? Math.max(0.55, chaos)
        : theme === 'synthwave-rain'
          ? Math.max(0.4, chaos)
          : theme === 'studio-squares'
            ? Math.max(0, chaos - 0.35)
            : chaos

  if (effectiveRain > 0.14) {
    const count = Math.floor(lerp(24, 170, (effectiveRain - 0.14) / 0.86))
    const speed = lerp(380, 1080, effectiveRain)
    const slant = lerp(-45, -185, effectiveRain)
    const dropLen = lerp(12, 34, effectiveRain)

    ctx.save()
    ctx.strokeStyle =
      theme === 'synthwave-rain'
        ? `rgba(165,243,252,${lerp(0.28, 0.72, effectiveRain)})`
        : `rgba(226,232,240,${lerp(0.24, 0.7, effectiveRain)})`
    ctx.lineWidth = lerp(1.1, 2.2, effectiveRain)
    ctx.lineCap = 'round'
    ctx.beginPath()
    const hash01 = (n: number) => {
      const s = Math.sin(n) * 43758.5453123
      return s - Math.floor(s)
    }
    for (let i = 0; i < count; i++) {
      const seedX = hash01(i * 12.9898 + 1.23)
      const seedY = hash01(i * 78.233 + 4.56)
      const spd = speed * (0.82 + hash01(i * 39.425 + 7.89) * 0.36)
      const rx = ((seedX * (w + 180) + time * Math.abs(slant) * 1.15) % (w + 180)) - 90
      const ry = ((seedY * (h + 60) + time * spd) % (h + 60)) - 30
      ctx.moveTo(rx, ry)
      ctx.lineTo(rx + (slant / speed) * dropLen, ry + dropLen)
    }
    ctx.stroke()

    // Ground puddle splashes in rain/storm
    if (effectiveRain > 0.35) {
      ctx.strokeStyle = `rgba(226,232,240,${lerp(0.18, 0.45, effectiveRain)})`
      ctx.lineWidth = 1.3
      const splashCount = Math.floor(lerp(6, 22, effectiveRain))
      for (let i = 0; i < splashCount; i++) {
        const phase = (time * 3.1 + i * 0.43) % 1
        const sx = ((i * 131.7) % 100) * 0.01 * w
        const sy = h * (0.76 + ((i * 37) % 18) * 0.01)
        ctx.beginPath()
        ctx.ellipse(sx, sy, 4 + phase * 15, 1.5 + phase * 3.5, 0, 0, Math.PI * 2)
        ctx.stroke()
      }
    }
    ctx.restore()
  }

  // Jagged lightning bolt during flash peaks
  if (lightningFlash > 0.25 && theme !== 'studio-squares') {
    ctx.save()
    ctx.strokeStyle = `rgba(254,249,195,${lightningFlash})`
    ctx.shadowColor = '#38BDF8'
    ctx.shadowBlur = 18
    ctx.lineWidth = 3.5
    const bx = w * (0.2 + ((Math.floor(time * 2) * 37) % 60) * 0.01)
    ctx.beginPath()
    ctx.moveTo(bx, 0)
    ctx.lineTo(bx - 22, h * 0.16)
    ctx.lineTo(bx + 14, h * 0.29)
    ctx.lineTo(bx - 16, h * 0.47)
    ctx.lineTo(bx + 10, h * 0.62)
    ctx.stroke()
    ctx.restore()
  }
}

/** Community-authentic per-cube cell color for iconic Cubes Band characters. */
function cellFillColor(
  char: RainCharacter,
  c: number,
  r: number,
  cols: number,
  rows: number,
  designerColors: Record<number, string>,
): { fill: string; stroke: string } {
  const custom = designerColors[char.value]
  if (custom) return { fill: custom, stroke: 'rgba(15,23,42,0.45)' }

  const style = char.faceStyle ?? 'standard'
  const isBorder = c === 0 || c === cols - 1 || r === 0 || r === rows - 1

  if (style === 'rainbow7') {
    return { fill: RAINBOW[(rows - 1 - r) % RAINBOW.length], stroke: 'rgba(15,23,42,0.45)' }
  }
  if (style === 'gray9') {
    const shades = ['#CBD5E1', '#94A3B8', '#64748B']
    return { fill: shades[r % shades.length], stroke: 'rgba(15,23,42,0.45)' }
  }
  if (style === 'white10') {
    return { fill: '#FFFFFF', stroke: '#DC2626' }
  }
  if (style === 'cube27') {
    if (r === 0 && c < 2) return { fill: '#67E8F9', stroke: '#0F172A' }
    if (r === 0 && c === 2) return { fill: '#FB923C', stroke: '#0F172A' }
    return { fill: '#FFF7ED', stroke: '#DC2626' }
  }
  if (style === 'window64') {
    return { fill: isBorder ? '#A855F7' : '#4ADE80', stroke: 'rgba(15,23,42,0.45)' }
  }
  if (style === 'cube125') {
    if (r === 0) return { fill: c % 2 === 0 ? '#DC2626' : '#FCA5A5', stroke: 'rgba(15,23,42,0.4)' }
    if (r === 1) return { fill: c % 2 === 0 ? '#F87171' : '#FEE2E2', stroke: 'rgba(15,23,42,0.4)' }
    if (r === rows - 1) return { fill: c % 2 === 0 ? '#38BDF8' : '#E0F2FE', stroke: 'rgba(15,23,42,0.4)' }
    return { fill: c % 2 === 0 ? '#FDBA74' : '#FFF7ED', stroke: 'rgba(15,23,42,0.4)' }
  }
  if (style === 'cube216') {
    if (isBorder) return { fill: '#EED2A4', stroke: 'rgba(120,53,15,0.45)' }
    if (r === rows - 2 || (r === rows - 3 && c >= 2 && c <= cols - 3)) {
      return { fill: '#6D28D9', stroke: 'rgba(15,23,42,0.4)' }
    }
    return { fill: '#F8FAFC', stroke: 'rgba(15,23,42,0.35)' }
  }
  if (style === 'rainbow343') {
    if (c === 0 && r > 0) return { fill: '#EA580C', stroke: 'rgba(15,23,42,0.4)' }
    if (isBorder) return { fill: '#FEF08A', stroke: 'rgba(15,23,42,0.4)' }
    if (r === Math.floor(rows / 2) && c >= 2 && c <= cols - 3) {
      return { fill: '#EAB308', stroke: 'rgba(15,23,42,0.35)' }
    }
    return { fill: '#86EFAC', stroke: 'rgba(15,23,42,0.35)' }
  }
  if (style === 'octo512') {
    const inWindow = r >= 1 && r <= 3 && c >= 2 && c <= cols - 3
    if (inWindow) return { fill: '#FDE2E4', stroke: 'rgba(15,23,42,0.35)' }
    return { fill: (c + r) % 2 === 0 ? '#22D3EE' : '#06B6D4', stroke: 'rgba(15,23,42,0.42)' }
  }
  if (style === 'mosaic729') {
    if (r === 0) return { fill: c < 5 ? '#DC2626' : '#C026D3', stroke: 'rgba(15,23,42,0.45)' }
    if (r === 1) return { fill: '#94A3B8', stroke: 'rgba(15,23,42,0.5)' }
    if (r >= rows - 2) return { fill: c < 4 ? '#4ADE80' : '#22D3EE', stroke: 'rgba(15,23,42,0.4)' }
    if (c >= cols - 2) return { fill: '#A855F7', stroke: 'rgba(15,23,42,0.4)' }
    if (c < 2) return { fill: '#EED2A4', stroke: 'rgba(15,23,42,0.4)' }
    return { fill: '#FDE047', stroke: 'rgba(15,23,42,0.35)' }
  }
  if (style === 'crimson1000') {
    return { fill: (c + r) % 2 === 0 ? '#991B1B' : '#7F1D1D', stroke: 'rgba(30,10,10,0.65)' }
  }
  if (style === 'rainbow12c') {
    if (isBorder) return { fill: '#DC2626', stroke: 'rgba(15,23,42,0.5)' }
    return { fill: RAINBOW[(r - 1) % RAINBOW.length], stroke: 'rgba(15,23,42,0.35)' }
  }
  if (style === 'orange13c') {
    if (r === 0 && c < 7) return { fill: c % 2 === 0 ? '#DC2626' : '#E2E8F0', stroke: 'rgba(15,23,42,0.4)' }
    if (r === 1 && c < 6) return { fill: RAINBOW[c % RAINBOW.length], stroke: 'rgba(15,23,42,0.4)' }
    return { fill: (c + r) % 2 === 0 ? '#C2410C' : '#9A3412', stroke: 'rgba(15,23,42,0.45)' }
  }
  if (style === 'green16c') {
    if (c >= 3 && c <= 6 && r >= 1) return { fill: r >= 7 ? '#1E293B' : '#64748B', stroke: 'rgba(15,23,42,0.45)' }
    return { fill: '#16A34A', stroke: 'rgba(15,23,42,0.45)' }
  }
  if (style === 'silver17c') {
    if (c >= 3 && c <= 7 && r >= 2 && r <= 7) {
      return { fill: c <= 5 ? '#94A3B8' : '#334155', stroke: 'rgba(15,23,42,0.45)' }
    }
    return { fill: '#15803D', stroke: 'rgba(15,23,42,0.45)' }
  }
  if (style === 'heart19c') {
    const dx = Math.abs(c - (cols - 1) / 2)
    const dy = Math.abs(r - (rows - 1) / 2)
    if (dx + dy <= 2.4) return { fill: '#38BDF8', stroke: 'rgba(15,23,42,0.4)' }
    if (dx + dy <= 3.6) return { fill: '#EC4899', stroke: 'rgba(15,23,42,0.4)' }
    return { fill: '#3730A3', stroke: 'rgba(15,23,42,0.5)' }
  }
  if (style === 'magenta20c') {
    return { fill: (c + r) % 2 === 0 ? '#C026D3' : '#A21CAF', stroke: 'rgba(15,23,42,0.45)' }
  }

  return { fill: char.color, stroke: char.accent ?? 'rgba(15,23,42,0.42)' }
}

/** Draw a dancing 2.5D Numberblock character with true scale, iconic face, arms/legs & exponent badge! */
export function drawDancingCharacter(
  ctx: CanvasRenderingContext2D,
  char: RainCharacter,
  cx: number,
  cy: number,
  maxBox: number,
  time: number,
  chaos: number,
  beatPulse: number,
  designerColors: Record<number, string>,
  options: { compact?: boolean } = {},
): void {
  const cols = char.cols
  const rows = char.rows
  // Respect true Cubes Band scale progression in watch mode, full fill in compact card previews
  const box = options.compact ? maxBox * 0.88 : maxBox * char.scale
  const unit = Math.min(box / Math.max(cols, 1), box / Math.max(rows, 1))
  const bodyW = cols * unit
  const bodyH = rows * unit

  // Extruded 2.5D top + right depth vector
  const depthScale = Math.min(char.depth, 5) * 0.14
  const dx = unit * Math.min(1.4, Math.max(0.26, cols * depthScale * 0.34))
  const dy = -dx * 0.56

  // Beat-synced contrasting "bouncing around" choreography:
  //  - Sunny (<0.4): wide, joyful cartoon hops leaping left-and-right with springy landing squash
  //  - Eerie (0.4-0.7): asymmetrical off-kilter double-bounces & dramatic tilts
  //  - Storm/Dread (>0.7): heavy booming stomps, looming leans & frantic audio-reactive jolts
  const energy = 0.35 + chaos * 0.95
  const hopRate = 3.8 + chaos * 3.6
  const hopPhase = Math.sin(time * hopRate)
  const bounceCurve = Math.abs(hopPhase)
  const landingSquash = Math.pow(1 - bounceCurve, 3)

  // Horizontal bouncing travel (scaled down for towering 10³ blocks so they stay nicely framed)
  const roomFactor = Math.max(0.28, 1.15 - char.scale)
  const roamX = options.compact
    ? 0
    : Math.sin(time * (1.8 + chaos * 1.4)) * maxBox * (0.28 + chaos * 0.16) * roomFactor +
      (chaos > 0.65 ? Math.sin(time * 19.3) * beatPulse * 10 * (chaos - 0.6) : 0)

  const bounce = bounceCurve * (18 + chaos * 30) * (options.compact ? 0.3 : 1)
  let tilt = Math.sin(time * (3.2 + chaos * 4.8)) * (0.11 + chaos * 0.14)
  let squashX = 1 + landingSquash * 0.14 + beatPulse * 0.09 * energy
  let squashY = 1 - landingSquash * 0.12 - beatPulse * 0.07 * energy
  let hopY = -bounce

  if (char.danceStyle === 'spin') {
    tilt = Math.sin(time * (2.8 + chaos * 3.8)) * (0.32 + chaos * 0.34)
    hopY = -bounce * 1.15
  } else if (char.danceStyle === 'wobble') {
    // Off-kilter bouncing polka wobble
    tilt = Math.sin(time * (5.6 + chaos * 5.2)) * (0.18 + chaos * 0.18)
  } else if (char.danceStyle === 'stomp') {
    const stompLift = Math.pow(Math.max(0, Math.sin(time * (3.6 + chaos * 3.8))), 1.7)
    hopY = -stompLift * (20 + chaos * 32) * (options.compact ? 0.3 : 1)
    squashX = 1 + (1 - stompLift) * 0.12 + beatPulse * 0.13 * energy
    squashY = 1 - (1 - stompLift) * 0.1 - beatPulse * 0.1 * energy
  } else if (char.danceStyle === 'fly') {
    hopY = -16 - Math.sin(time * 4.4) * (16 + chaos * 18) * (options.compact ? 0.3 : 1)
    tilt = Math.cos(time * 3.6) * (0.18 + chaos * 0.12)
  } else if (char.danceStyle === 'march') {
    tilt = Math.sin(time * 6.4) * (0.13 + chaos * 0.1)
  }

  const drawCx = cx + roamX

  // Ground shadow tracks horizontal bounce and shrinks as block leaps higher
  const shadowY = cy + bodyH * 0.5 + 14
  ctx.save()
  ctx.fillStyle = 'rgba(15,23,42,0.32)'
  ctx.beginPath()
  ctx.ellipse(
    drawCx,
    shadowY,
    Math.max(14, bodyW * 0.44 * Math.max(0.55, 1 - bounce / 160)),
    Math.max(5, bodyW * 0.085),
    0,
    0,
    Math.PI * 2,
  )
  ctx.fill()
  ctx.restore()

  ctx.save()
  ctx.translate(drawCx, cy + hopY)
  ctx.rotate(tilt)
  ctx.scale(squashX, squashY)

  const x0 = -bodyW / 2
  const y0 = -bodyH / 2

  // 1. Cute cartoon limbs (legs + left arm behind body; right arm drawn AFTER 3D side face so it is never obscured!)
  const limbColor = '#0F172A'
  const limbOutline = 'rgba(255,255,255,0.55)'
  const legSwing = Math.sin(time * (6 + chaos * 5)) * 7
  const armWave = Math.sin(time * (7 + chaos * 6)) * (0.35 + chaos * 0.4)
  const limbWidth = Math.max(3, Math.min(6.5, bodyW * 0.04))
  const legLen = Math.max(9, Math.min(24, bodyH * 0.14))
  const armLen = Math.max(12, Math.min(30, bodyW * 0.17))

  const strokeLimb = (x1: number, y1: number, x2: number, y2: number, withHand = false) => {
    ctx.lineCap = 'round'
    ctx.strokeStyle = limbOutline
    ctx.lineWidth = limbWidth + 2.4
    ctx.beginPath()
    ctx.moveTo(x1, y1)
    ctx.lineTo(x2, y2)
    ctx.stroke()

    ctx.strokeStyle = limbColor
    ctx.lineWidth = limbWidth
    ctx.beginPath()
    ctx.moveTo(x1, y1)
    ctx.lineTo(x2, y2)
    ctx.stroke()

    if (withHand) {
      ctx.fillStyle = limbColor
      ctx.beginPath()
      ctx.arc(x2, y2, limbWidth * 0.72, 0, Math.PI * 2)
      ctx.fill()
    }
  }

  // Legs
  strokeLimb(-bodyW * 0.18, bodyH / 2, -bodyW * 0.2, bodyH / 2 + legLen + legSwing * 0.35)
  strokeLimb(bodyW * 0.18, bodyH / 2, bodyW * 0.2, bodyH / 2 + legLen - legSwing * 0.35)

  // Left arm(s)
  if (char.faceStyle === 'octo512') {
    for (let k = 0; k < 4; k++) {
      const ay = y0 + bodyH * (0.45 + k * 0.1)
      strokeLimb(x0, ay, x0 - armLen * 0.85, ay + Math.sin(time * 8 + k) * 6, true)
    }
  } else {
    strokeLimb(x0, 0, x0 - armLen * Math.cos(armWave), -armLen * Math.sin(armWave) - 4, true)
  }

  // 2. 2.5D Top & Right extruded faces (matched to actual front-face body color)
  const topSample = cellFillColor(char, cols - 1, 0, cols, rows, designerColors).fill
  const sideSample = cellFillColor(char, cols - 1, Math.floor(rows / 2), cols, rows, designerColors).fill
  if (char.depth > 1) {
    ctx.fillStyle = shadeHex(topSample, 1.15)
    ctx.strokeStyle = 'rgba(15,23,42,0.5)'
    ctx.lineWidth = Math.max(1.2, Math.min(2.6, unit * 0.06))
    ctx.beginPath()
    ctx.moveTo(x0, y0)
    ctx.lineTo(x0 + dx, y0 + dy)
    ctx.lineTo(x0 + bodyW + dx, y0 + dy)
    ctx.lineTo(x0 + bodyW, y0)
    ctx.closePath()
    ctx.fill()
    ctx.stroke()

    ctx.fillStyle = shadeHex(sideSample, 0.72)
    ctx.beginPath()
    ctx.moveTo(x0 + bodyW, y0)
    ctx.lineTo(x0 + bodyW + dx, y0 + dy)
    ctx.lineTo(x0 + bodyW + dx, y0 + bodyH + dy)
    ctx.lineTo(x0 + bodyW, y0 + bodyH)
    ctx.closePath()
    ctx.fill()
    ctx.stroke()
  }

  // Right arm(s) drawn AFTER the 2.5D side face, anchored cleanly on the visible right side
  const rightAnchorX = char.depth > 1 ? x0 + bodyW + dx * 0.52 : x0 + bodyW
  const rightAnchorYOff = char.depth > 1 ? dy * 0.52 : 0
  const rightReach = (char.depth > 1 ? dx * 0.48 : 0) + armLen
  if (char.faceStyle === 'octo512') {
    for (let k = 0; k < 4; k++) {
      const ay = y0 + bodyH * (0.45 + k * 0.1) + rightAnchorYOff
      strokeLimb(rightAnchorX, ay, rightAnchorX + rightReach * 0.85, ay - Math.sin(time * 8 + k) * 6, true)
    }
  } else {
    strokeLimb(
      rightAnchorX,
      rightAnchorYOff,
      rightAnchorX + rightReach * Math.cos(armWave),
      rightAnchorYOff + armLen * Math.sin(armWave) - 4,
      true,
    )
  }

  // 3. Front cube grid (or staircase silhouette for Step Triangles!)
  const strokeW = Math.max(1, Math.min(2.6, unit * 0.06))
  const isStairs = char.shapeKind === 'stairs'
  for (let c = 0; c < cols; c++) {
    const colHeight = isStairs ? Math.max(1, rows - c) : rows
    for (let rFromBottom = 0; rFromBottom < colHeight; rFromBottom++) {
      const r = rows - 1 - rFromBottom
      const cxCell = x0 + c * unit
      const cyCell = y0 + r * unit
      const { fill, stroke } = cellFillColor(char, c, r, cols, rows, designerColors)
      ctx.fillStyle = fill
      ctx.fillRect(cxCell, cyCell, unit, unit)
      ctx.strokeStyle = stroke
      ctx.lineWidth = strokeW
      ctx.strokeRect(cxCell, cyCell, unit, unit)
    }
  }

  // Crisp outer silhouette border (only rectangular outline for non-stairs)
  if (!isStairs) {
    ctx.strokeStyle = 'rgba(15,23,42,0.72)'
    ctx.lineWidth = Math.max(2, strokeW * 1.4)
    ctx.strokeRect(x0, y0, bodyW, bodyH)
  }

  // Signature rainbow spiky crown on 343 / 49!
  if (char.faceStyle === 'rainbow343') {
    const spikes = 14
    const sw = bodyW / spikes
    for (let i = 0; i < spikes; i++) {
      ctx.fillStyle = RAINBOW[i % RAINBOW.length]
      ctx.beginPath()
      ctx.moveTo(x0 + i * sw, y0)
      ctx.lineTo(x0 + (i + 0.5) * sw, y0 - Math.max(7, unit * 0.42))
      ctx.lineTo(x0 + (i + 1) * sw, y0)
      ctx.closePath()
      ctx.fill()
    }
  }

  // 4. Expressive Numberblocks Face!
  const isOneEye = char.faceStyle === 'one' || char.faceStyle === 'crimson1000'
  const worried = !options.compact && chaos >= 0.62 && char.naturalChaos >= 0.55
  const faceCx = isStairs && cols >= 3 ? -bodyW * 0.17 : 0
  const faceCy =
    isStairs && rows >= 3
      ? y0 + bodyH * 0.64
      : char.faceStyle === 'octo512'
        ? y0 + bodyH * 0.3
        : char.faceStyle === 'cube216'
          ? y0 + bodyH * 0.34
          : y0 + bodyH * 0.42
  const faceScale = Math.min(bodyW, bodyH) * (isStairs && cols >= 3 ? 0.72 : 1)
  const eyeW = Math.max(5.5, faceScale * (isOneEye ? 0.145 : 0.088))
  const eyeH = eyeW * (isOneEye ? 1.05 : 1.32)
  const eyeGap = faceScale * 0.12
  const pupilShiftX = Math.sin(time * 2.8) * eyeW * 0.22
  const pupilShiftY = Math.cos(time * 2.1) * eyeH * 0.12

  // Optional pink spiky Octoblock mask around eyes on 8, 512, 16³
  if (char.faceStyle === 'octo' || char.faceStyle === 'octo512' || char.faceStyle === 'green16c') {
    ctx.save()
    ctx.fillStyle = '#EC4899'
    const mw = eyeGap * 2.7
    const mh = eyeH * 1.45
    ctx.beginPath()
    ctx.roundRect(faceCx - mw / 2, faceCy - mh / 2, mw, mh, 6)
    ctx.fill()
    ctx.restore()
  }

  const drawEye = (ex: number, ey: number) => {
    ctx.fillStyle = '#FFFFFF'
    ctx.strokeStyle = '#0F172A'
    ctx.lineWidth = Math.max(1.8, eyeW * 0.22)
    ctx.beginPath()
    ctx.ellipse(ex, ey, eyeW, eyeH, 0, 0, Math.PI * 2)
    ctx.fill()
    ctx.stroke()

    ctx.fillStyle = '#0F172A'
    ctx.beginPath()
    ctx.arc(ex + pupilShiftX, ey + pupilShiftY, eyeW * 0.46, 0, Math.PI * 2)
    ctx.fill()

    ctx.fillStyle = '#FFFFFF'
    ctx.beginPath()
    ctx.arc(ex + pupilShiftX - eyeW * 0.16, ey + pupilShiftY - eyeW * 0.16, eyeW * 0.17, 0, Math.PI * 2)
    ctx.fill()
  }

  if (isOneEye) {
    drawEye(faceCx, faceCy)
  } else {
    drawEye(faceCx - eyeGap, faceCy)
    drawEye(faceCx + eyeGap, faceCy)
  }

  // Worried eyebrows in heavy storm (authentic Cubes Band 7³–10³ emotion!)
  if (worried && !isOneEye) {
    ctx.strokeStyle = '#0F172A'
    ctx.lineWidth = Math.max(2, eyeW * 0.26)
    ctx.beginPath()
    ctx.moveTo(faceCx - eyeGap - eyeW, faceCy - eyeH * 1.15)
    ctx.lineTo(faceCx - eyeGap + eyeW * 0.6, faceCy - eyeH * 1.48)
    ctx.moveTo(faceCx + eyeGap + eyeW, faceCy - eyeH * 1.15)
    ctx.lineTo(faceCx + eyeGap - eyeW * 0.6, faceCy - eyeH * 1.48)
    ctx.stroke()
  }

  // Mouth: joyful singing smile when sunny/chill, dramatic worried frown/O in heavy storm!
  const mouthY = faceCy + eyeH + Math.max(6, faceScale * 0.085)
  const mouthR = Math.max(6, faceScale * 0.115)
  ctx.fillStyle = '#1E293B'
  ctx.strokeStyle = '#0F172A'
  ctx.lineWidth = Math.max(1.8, faceScale * 0.02)

  if (worried) {
    ctx.beginPath()
    ctx.arc(faceCx, mouthY + mouthR * 0.55, mouthR * 0.9, Math.PI * 1.15, Math.PI * 1.85)
    ctx.lineTo(faceCx + mouthR * 0.72, mouthY + mouthR * 0.42)
    ctx.closePath()
    ctx.fill()
    ctx.strokeStyle = '#FFFFFF'
    ctx.lineWidth = Math.max(1.5, mouthR * 0.16)
    ctx.beginPath()
    ctx.arc(faceCx, mouthY + mouthR * 0.52, mouthR * 0.62, Math.PI * 1.22, Math.PI * 1.78)
    ctx.stroke()
  } else {
    const mouthOpen = 0.35 + beatPulse * 0.55
    ctx.beginPath()
    ctx.arc(faceCx, mouthY - mouthR * 0.15, mouthR * (0.75 + mouthOpen * 0.22), 0.08 * Math.PI, 0.92 * Math.PI)
    ctx.closePath()
    ctx.fill()
    ctx.stroke()
  }

  // 5. Crisp floating label above the shape showing BOTH notation AND the full number!
  if (!options.compact) {
    const hasNotation = Boolean(char.notation && char.notation !== char.label)
    const topEdgeY = y0 + (char.depth > 1 ? dy : 0)
    const labelCx = char.depth > 1 ? dx * 0.4 : 0
    const labelY = topEdgeY - (char.faceStyle === 'rainbow343' ? Math.max(20, unit * 0.62) : 14)
    ctx.textAlign = 'center'
    ctx.textBaseline = 'bottom'

    const combined = hasNotation ? `${char.notation} = ${char.label}` : char.label
    const singleLine = combined.length <= 15

    if (singleLine) {
      const fontSize = Math.round(Math.max(20, Math.min(34, 22 + bodyW * 0.045)))
      ctx.font = `900 ${fontSize}px system-ui, -apple-system, sans-serif`
      ctx.lineWidth = 6
      ctx.strokeStyle = 'rgba(15,23,42,0.92)'
      ctx.strokeText(combined, labelCx, labelY)
      ctx.fillStyle = '#FFFFFF'
      ctx.fillText(combined, labelCx, labelY)
    } else {
      // Stacked two-line label so huge numbers (e.g. 10,000³ / = 1,000,000,000,000) stay crisp & legible
      const numSize = Math.round(Math.max(16, Math.min(28, 360 / Math.max(12, char.label.length))))
      const notSize = Math.round(Math.max(17, Math.min(26, numSize + 2)))
      ctx.lineWidth = 5
      ctx.strokeStyle = 'rgba(15,23,42,0.92)'

      ctx.font = `900 ${numSize}px system-ui, -apple-system, sans-serif`
      ctx.strokeText(char.label, labelCx, labelY)
      ctx.fillStyle = '#FFFFFF'
      ctx.fillText(char.label, labelCx, labelY)

      ctx.font = `900 ${notSize}px system-ui, -apple-system, sans-serif`
      ctx.strokeText(char.notation, labelCx, labelY - numSize - 3)
      ctx.fillStyle = '#FDE047'
      ctx.fillText(char.notation, labelCx, labelY - numSize - 3)
    }
  }

  ctx.restore()
}

/**
 * Dramatic cinematic vignette that tightens around the frame edges as chaos climbs into storm/dread.
 */
export function drawStormVignette(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  chaos: number,
  lightningFlash: number,
): void {
  const intensity = Math.max(0, Math.min(0.72, (chaos - 0.18) * 0.85 - lightningFlash * 0.45))
  if (intensity <= 0.02) return
  const rInner = Math.min(w, h) * (0.34 - chaos * 0.08)
  const rOuter = Math.hypot(w * 0.56, h * 0.56)
  const grad = ctx.createRadialGradient(w * 0.5, h * 0.48, Math.max(20, rInner), w * 0.5, h * 0.5, rOuter)
  grad.addColorStop(0, 'rgba(0,0,0,0)')
  grad.addColorStop(0.65, `rgba(4,4,14,${(intensity * 0.38).toFixed(3)})`)
  grad.addColorStop(1, `rgba(2,2,10,${intensity.toFixed(3)})`)
  ctx.fillStyle = grad
  ctx.fillRect(0, 0, w, h)
}
