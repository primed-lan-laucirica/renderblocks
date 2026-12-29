import { placeBands, placeBandParts } from '@renderblocks/kernel'

// Textures are only ever made for the outside of a cube. A row is read left to
// right on the image, starting at the bottom. Layers fill from front to back.
type Plane = 'front' | 'right' | 'top'
export type Skin = Record<Plane, HTMLCanvasElement>

/** How many visible cells precede a place-value boundary in the solid? */
export function before(plane: Plane, n: number, boundary: number) {
  const step = plane === 'right' ? n : 1
  const stride = plane === 'top' ? n : n * n
  const origin = plane === 'top' ? (n - 1) * n * n : plane === 'right' ? n - 1 : 0
  const index = Math.max(0, boundary - origin)
  const rows = Math.floor(index / stride)
  return Math.min(n * n, rows * n + Math.min(n, Math.ceil((index % stride) / step)))
}

export function skin(n: number, color?: string): Skin {
  const bands = placeBands(BigInt(n ** 3)).flatMap(placeBandParts)
  const size = 480
  const cell = size / n

  function surface(plane: Plane) {
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = size
    const c = canvas.getContext('2d', { alpha: false })!
    c.fillStyle = color || bands[0].fill
    c.fillRect(0, 0, size, size)
    // A place can span billions of cells. There is only one partial row
    // at each end of a band, so its cost is independent of the side length.
    if (!color) {
      for (const band of bands) {
        const a = before(plane, n, Number(band.start))
        const b = before(plane, n, Number(band.start + band.count))
        if (a >= b) continue
        const row = Math.floor(a / n)
        const end = Math.floor(b / n)
        c.fillStyle = band.fill
        const paint = (x: number, y: number, w: number, h: number) => {
          if (!h || !w) return
          c.fillRect(x * cell, size - (y + h) * cell, w * cell + 0.5, h * cell + 0.5)
          if (band.edge && band.edge !== band.fill) {
            c.fillStyle = band.edge
            c.globalAlpha = 0.76
            c.fillRect(x * cell, size - (y + h) * cell, w * cell, Math.min(4, cell * 0.16))
            c.globalAlpha = 1
            c.fillStyle = band.fill
          }
        }
        if (row === end) paint(a % n, row, b - a, 1)
        else {
          paint(a % n, row, n - (a % n), 1)
          paint(0, row + 1, n, end - row - 1)
          paint(0, end, b % n, 1)
        }
      }
    }
    const shade = c.createLinearGradient(0, 0, size * 0.3, size)
    if (plane === 'right') {
      shade.addColorStop(0, '#34195540')
      shade.addColorStop(1, '#17084087')
    } else if (plane === 'top') {
      shade.addColorStop(0, '#fffef4ad')
      shade.addColorStop(1, '#fffef432')
    } else {
      shade.addColorStop(0, '#fffaf446')
      shade.addColorStop(0.54, '#fcf3ff00')
      shade.addColorStop(1, '#531b6033')
    }
    c.fillStyle = shade
    c.fillRect(0, 0, size, size)
    // Fade subdivisions before they alias. Never imply a different cell count.
    if (n <= 72) {
      c.globalAlpha = Math.min(1, (73 - n) / 36)
      for (const [ink, offset] of [['#21113e7d', 0], ['#ffffff99', 1]] as const) {
        c.lineWidth = Math.min(5, cell * 0.078 + 0.55)
        c.strokeStyle = ink
        c.beginPath()
        for (let i = 1; i < n; i++) {
          const p = i * cell + offset * c.lineWidth
          c.moveTo(0, p)
          c.lineTo(size, p)
          c.moveTo(p, 0)
          c.lineTo(p, size)
        }
        c.stroke()
      }
      c.globalAlpha = 1
    }
    const rim = Math.min(cell, 46) * 0.26 + 2
    c.lineWidth = rim
    c.strokeStyle = '#ffffff8c'
    c.strokeRect(rim / 2, rim / 2, size - rim, size - rim)
    c.strokeStyle = '#29134843'
    c.lineWidth = rim * 0.7
    c.beginPath()
    c.moveTo(rim, size - rim)
    c.lineTo(size - rim, size - rim)
    c.lineTo(size - rim, rim)
    c.stroke()
    return canvas
  }
  return { front: surface('front'), right: surface('right'), top: surface('top') }
}
