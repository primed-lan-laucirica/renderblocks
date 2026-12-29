type Pen = CanvasRenderingContext2D
type Point = [number, number]

// Scene changes follow the magnitude. Small bases still reach space, and
// below one the same route runs in reverse into the crystal cavern.
export function world(n: number, e: number) {
  if (e < 0) return e < -3 ? 0 : 1
  if (e === 0) return 2
  const digits = e * Math.log10(n)
  return digits < 2 ? 2 : digits < 3 ? 3 : digits < 6 ? 4 : digits < 9 ? 5 : digits < 12 ? 6 : 7
}

const skies = [
  ['#110c40', '#37229c', '#ef6edc', '#ff9cf1'],
  ['#100e49', '#086198', '#48f2e7', '#86fff2'],
  ['#2254ae', '#58b9ff', '#ffeda0', '#fff9be'],
  ['#352692', '#fe797e', '#ffdf86', '#ffe392'],
  ['#11164f', '#545ad9', '#ff9cc0', '#ffa1d8'],
  ['#07092f', '#183987', '#589dea', '#73faff'],
  ['#0b0735', '#481783', '#ed759a', '#ffb1eb'],
  ['#080729', '#242477', '#30b4bf', '#89fff1'],
]

export function oval(g: Pen, x: number, y: number, w: number, h: number, color: string | CanvasGradient) {
  g.fillStyle = color
  g.beginPath()
  g.ellipse(x, y, w, h, 0, 0, Math.PI * 2)
  g.fill()
}

export function star(g: Pen, x: number, y: number, r: number, color: string) {
  g.fillStyle = color
  g.beginPath()
  for (let j = 0; j < 8; j++) {
    const a = Math.PI * j / 4, d = j % 2 ? r * .28 : r
    g.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d)
  }
  g.closePath()
  g.fill()
}

function poly(g: Pen, points: Point[], fill: string) {
  g.fillStyle = fill
  g.beginPath()
  for (const p of points) g.lineTo(...p)
  g.closePath()
  g.fill()
}

function glow(g: Pen, x: number, y: number, radius: number, color: string) {
  const a = g.createRadialGradient(x, y, 0, x, y, radius)
  a.addColorStop(0, color)
  a.addColorStop(1, color.slice(0, 7) + '00')
  oval(g, x, y, radius, radius, a)
}

function planet(g: Pen, x: number, y: number, r: number, ring: boolean, tint: string) {
  g.save()
  g.translate(x, y)
  g.rotate(-.33)
  glow(g, 0, 0, 1.9 * r, tint + '77')
  const orbit = (start: number) => {
    g.beginPath()
    g.ellipse(0, 0, r * 1.56, r * .33, 0, start, start + Math.PI)
    g.lineWidth = r * .16
    g.strokeStyle = tint
    g.stroke()
    g.lineWidth = r * .055
    g.strokeStyle = '#fff9df'
    g.stroke()
  }
  if (ring) orbit(Math.PI)
  const a = g.createRadialGradient(-r * .44, -r * .51, 0, 0, 0, r * 1.13)
  a.addColorStop(0, '#fffce8')
  a.addColorStop(.45, tint)
  a.addColorStop(.92, '#462273')
  a.addColorStop(1, '#ffceef')
  oval(g, 0, 0, r, r, a)
  if (ring) orbit(0)
  g.restore()
}

// Only the two skies involved in a transition are retained. No animation
// frames or device-sized background images are bundled in the APK.
export function panorama() {
  const cache = new Map<number, HTMLCanvasElement>()
  return (id: number, portrait: boolean) => {
    const key = portrait ? id + 8 : id
    const saved = cache.get(key)
    if (saved) return saved
    const surface = document.createElement('canvas')
    surface.width = 1600
    surface.height = 1000
    const g = surface.getContext('2d')!
    const [top, mid, base, light] = skies[id]
    let seed = 219 + id
    const random = () => (seed = seed * 16807 % 2147483647) / 2147483647
    const sky = g.createLinearGradient(0, 0, 0, 910)
    sky.addColorStop(0, top)
    sky.addColorStop(.54, mid)
    sky.addColorStop(.85, base)
    sky.addColorStop(1, top)
    g.fillStyle = sky
    g.fillRect(0, 0, 1600, 1000)
    glow(g, 800, 440, 450, '#b1fbff44')
    if (id >= 5) {
      for (let i = 0; i < 90; i++) {
        const x = random() * 1600
        glow(g, x, 650 - x / 3 + random() * 130, 38 + random() * 200, light + '0d')
      }
      planet(g, portrait ? 935 : 1280, 284, portrait ? 64 : 75 + (id - 5) * 27, id > 5, id === 5 ? '#79edff' : '#ffb276')
      planet(g, portrait ? 638 : 325, 422, 37, false, light)
      if (id === 5) {
        glow(g, 800, 1160, 710, '#6af8ff')
        oval(g, 800, 1490, 1250, 890, '#86ffff')
        oval(g, 800, 1498, 1250, 890, '#5599ed')
        oval(g, 800, 1525, 1250, 890, '#233884')
      }
    }
    for (let i = 0; i < (id >= 5 ? 700 : 115); i++) {
      const x = random() * 1600, y = random() * 870
      if (i % 18) oval(g, x, y, 1.6, 1.6, '#ffffffaa')
      else star(g, x, y, 4 + random() * 8, '#ffffee')
    }
    if (id >= 2 && id <= 4) {
      const sun = portrait ? 943 : 1220
      glow(g, sun, 305, 225, '#fff9ad99')
      oval(g, sun, 305, portrait ? 49 : 77, portrait ? 49 : 77, '#fff8ce')
      for (let i = 0; i < 13; i++) {
        const x = random() * 1700, y = 210 + random() * 370
        const r = 22 + random() * 60
        for (let j = -2; j <= 2; j++) {
          const d = r * (1 - .26 * Math.abs(j))
          oval(g, x + j * r * .66, y - d * .4, d, d * .74, '#fffaf354')
        }
      }
      for (let i = 0; i < 11; i++) {
        const x = i * 166, y = 450 + random() * 184
        poly(g, [[x - 293, 795], [x, y], [x + 274, 795]], '#6467bc')
        poly(g, [[x - 293, 795], [x, y], [x - 64, 795]], '#909ae7')
        poly(g, [[x - 73, y + (795 - y) / 4], [x, y], [x + 68, y + (795 - y) / 4],
          [x + 20, y + 43], [x - 13, y + 73], [x - 18, y + 49]], '#fff1eb')
      }
      for (let x = 0; x < 1850; x += 140) {
        oval(g, x, 835, 285, 120 + random() * 120, id === 2 ? '#35bbaa' : '#5851ae')
      }
      for (let i = 0; i < 46; i++) {
        const x = random() * 1600, h = 60 + random() * 210
        for (let j = 0; j < 3; j++) {
          const y = 798 - h + j * h * .21
          poly(g, [[x, y], [x + h * .25, y + .63 * h], [x - h * .25, y + .63 * h]], id === 2 ? '#167584' : '#37357e')
        }
      }
    }
    if (id < 2) {
      for (let i = 0; i < 38; i++) {
        const t = random()
        const x = portrait ? 535 + t * 530 : t * 1600
        const y = 245 + Math.sin(Math.PI * t) * 420 + random() * 135
        g.save()
        g.translate(x, y)
        g.rotate((t - .5) * -.9)
        if (portrait) g.scale(.68, .83)
        poly(g, [[0, 0], [57, 90], [57, 690], [-57, 690], [-57, 90]], mid)
        poly(g, [[0, 0], [57, 90], [-4, 132], [-57, 90]], light)
        poly(g, [[-57, 90], [-4, 132], [-4, 640], [-57, 640]], '#afffff88')
        poly(g, [[0, 0], [-4, 132], [-57, 90]], '#ffffffaa')
        g.restore()
      }
    }
    const floor = g.createLinearGradient(0, 735, 0, 1000)
    floor.addColorStop(0, id === 2 ? '#ffcd92' : light)
    floor.addColorStop(.03, id === 2 ? '#ce805d' : mid)
    floor.addColorStop(1, '#141237')
    g.fillStyle = floor
    g.fillRect(0, 735, 1600, 265)
    for (let j = -12; j <= 12; j++) {
      poly(g, [[800 + j * 108, 735], [803 + j * 108, 735], [804 + j * 210, 1000], [800 + j * 210, 1000]], '#23165233')
    }
    if (cache.size >= 2) cache.delete(cache.keys().next().value!)
    cache.set(key, surface)
    return surface
  }
}
