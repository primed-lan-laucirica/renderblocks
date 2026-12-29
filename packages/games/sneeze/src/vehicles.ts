/** Original side views. Vehicle coordinates are in design units with the tyres resting at y=0. */
type G = CanvasRenderingContext2D
const ink = '#142541', steel = '#91b2c8', yellow = '#ffbb0c', red = '#ee3634'

function panel(g: G, color: string, x: number, y: number, w: number, h: number, radius = 0) {
  g.beginPath()
  g.roundRect(x, y, w, h, radius)
  g.fillStyle = color
  g.fill()
}
function disc(g: G, color: string, x: number, y: number, r: number) {
  g.beginPath()
  g.arc(x, y, r, 0, Math.PI * 2)
  g.fillStyle = color
  g.fill()
}
function shape(g: G, color: string, path: string) {
  g.fillStyle = color
  g.fill(new Path2D(path))
}

function wheels(g: G, centers: number[], radius: number, hub: string) {
  for (const x of centers) {
    disc(g, ink, x, -radius, radius)
    disc(g, '#384b62', x, -radius, radius * .82)
    disc(g, '#0e192e', x, -radius, radius * .66)
    disc(g, hub, x, -radius, radius * .53)
    disc(g, '#43516a', x, -radius, radius * .23)
    disc(g, '#eaf9ff', x - radius * .12, -radius * 1.33, radius * .09)
  }
}

function beacon(g: G, x: number, y: number, t: number, blue = false) {
  const lit = .5 + .5 * Math.sin(3.4 * t)
  panel(g, ink, x - 9, y, 18, 4)
  panel(g, blue ? '#1683ff' : '#ff6104', x - 7, y - 8, 14, 8, 3)
  const halo = g.createRadialGradient(x, y - 3, 1, x, y - 3, 23)
  halo.addColorStop(0, blue ? '#c9ffff' : '#fff392')
  halo.addColorStop(1, blue ? '#3fdcff00' : '#ff971600')
  g.save()
  g.globalAlpha *= .3 + .7 * lit
  g.fillStyle = halo
  g.fillRect(x - 24, y - 27, 48, 48)
  g.restore()
}

export function dumpTruck(g: G, t: number) {
  panel(g, ink, 8, -37, 173, 21, 5)
  panel(g, steel, 89, -31, 30, 15, 3)
  panel(g, ink, 120, -88, 7, 40)
  panel(g, steel, 121, -87, 3, 31)
  shape(g, yellow, 'M117 -24V-71Q117 -78 124 -78H157L176 -44H188V-21H171L165 -33H144L136 -24Z')
  panel(g, '#ffe369', 118, -78, 43, 5, 2)
  shape(g, ink, 'M126 -70H155L169 -44H126Z')
  shape(g, '#62cee1', 'M130 -66H153L162 -48H130Z')
  shape(g, '#e2ffff', 'M134 -66H144L137 -48H130Z')
  panel(g, '#9b4904', 126, -40, 11, 3)
  panel(g, '#fffce0', 177, -40, 11, 8, 2)
  panel(g, ink, 181, -26, 12, 10, 2)
  beacon(g, 141, -83, t)
  g.save()
  g.translate(13, -38)
  g.rotate(-.14 * (1 + Math.sin(t * .65)))
  shape(g, '#81503c', 'M0 -26L16 -42L32 -38L46 -49L64 -40L76 -44L90 -27Z')
  shape(g, '#bf5c09', 'M-12 -43H91L99 -50H118V-42H106L94 0H7Z')
  shape(g, '#ffab00', 'M-12 -43H91L99 -50H118V-44H104L91 -6H6Z')
  panel(g, '#ffe65b', -13, -44, 108, 6, 2)
  for (let i = 0; i < 4; i++) {
    g.translate(20, 0)
    shape(g, '#dd7404', 'M-18 -34H-3L1 -11H-12Z')
    shape(g, '#ffdf56', 'M-18 -34H-3V-30H-17Z')
  }
  g.restore()
  wheels(g, [27, 70, 155], 20, '#ffbe1c')
}

/** Two linked hydraulic arms. The bucket pivots around the end of the stick. */
export function excavator(g: G, t: number) {
  panel(g, ink, 2, -30, 108, 30, 15)
  panel(g, '#40506a', 8, -25, 96, 19, 10)
  for (let x = 18; x < 100; x += 19) {
    disc(g, ink, x, -15, 9)
    disc(g, steel, x, -15, 5)
  }
  panel(g, '#465569', 28, -39, 57, 10)
  panel(g, '#f18309', 0, -66, 103, 30, 7)
  panel(g, yellow, 0, -65, 99, 22, 7)
  panel(g, '#ffea7e', 8, -65, 45, 4)
  for (let x = 9; x <= 34; x += 6) panel(g, ink, x, -58, 3, 10)
  shape(g, ink, 'M42 -46V-93Q42 -98 48 -98H78L95 -68V-46Z')
  shape(g, '#75d5ee', 'M48 -91H74L87 -67V-56H48Z')
  shape(g, '#d5ffff', 'M55 -91H66L55 -56H48Z')
  panel(g, ink, 66, -94, 4, 43)
  panel(g, yellow, 38, -101, 44, 6, 2)
  beacon(g, 52, -106, t)
  const lift = .5 + .5 * Math.sin(t * .82)
  g.save()
  g.translate(90, -48)
  g.rotate(.16 - lift * .42)
  shape(g, '#c16100', 'M-9 -1L21 -78L68 -99L76 -87L38 -62L11 5Z')
  shape(g, yellow, 'M-9 -5L20 -78L68 -99L74 -91L35 -69L7 4Z')
  shape(g, '#ffeb8d', 'M-7 -4L20 -78L65 -97L23 -73Z')
  shape(g, ink, 'M8 -1L34 -51L40 -49L14 1Z')
  shape(g, steel, 'M28 -41L51 -78L54 -76L32 -40Z')
  disc(g, ink, 0, 0, 8)
  disc(g, steel, 0, 0, 4)
  g.translate(68, -93)
  g.rotate(-.04 + lift * .43)
  shape(g, '#be5a04', 'M-11 -13H7L24 87L15 89Z')
  shape(g, yellow, 'M-10 -15H8L24 84L18 85Z')
  panel(g, ink, -24, -12, 22, 6, 3)
  disc(g, ink, 0, 0, 6)
  disc(g, steel, 0, 0, 3)
  g.translate(20, 85)
  g.rotate(-.18 + lift * .85)
  shape(g, ink, 'M-5 -7L7 -7Q26 29 -1 34L-31 32L-37 25L-16 25Z')
  shape(g, '#596478', 'M-3 0L5 0Q16 22 0 27H-13Z')
  disc(g, steel, 0, 0, 4)
  g.restore()
}

export function engine(g: G, t: number) {
  panel(g, ink, 0, -40, 223, 26, 5)
  panel(g, red, 1, -71, 136, 50, 4)
  panel(g, '#aa162b', 4, -32, 135, 10)
  panel(g, '#ffdd59', 0, -66, 138, 5)
  for (const x of [9, 51, 93]) {
    panel(g, ink, x, -58, 36, 26, 2)
    panel(g, '#cbdfec', x + 2, -56, 32, 22)
    for (let y = -52; y < -35; y += 5) panel(g, '#7896af', x + 2, y, 32, 2)
  }
  shape(g, red, 'M138 -19V-83H204L221 -55V-19Z')
  panel(g, '#fff6e2', 136, -85, 71, 10, 4)
  panel(g, '#fff', 139, -39, 82, 6)
  shape(g, ink, 'M145 -71H203L216 -49V-45H145Z')
  shape(g, '#53bce7', 'M149 -67H201L211 -49H149Z')
  shape(g, '#c5fbff', 'M158 -67H171L163 -49H150Z')
  panel(g, ink, 175, -71, 5, 25)
  panel(g, '#ffef93', 212, -37, 10, 10, 2)
  panel(g, steel, 207, -24, 20, 9, 2)
  beacon(g, 190, -90, t, true)
  beacon(g, 162, -90, t + .87)
  wheels(g, [30, 74, 179], 19, '#ddddea')
  g.save()
  g.translate(28, -75)
  g.rotate(-.26 - .14 * Math.sin(t * .63))
  panel(g, ink, -10, -12, 178, 17, 3)
  for (let i = 0; i < 15; i++) panel(g, '#9caec9', 1 + i * 11, -10, 4, 12)
  for (const y of [-12, 1]) panel(g, '#e5f2ff', -9, y, 180, 4)
  panel(g, red, 160, -18, 24, 23, 4)
  panel(g, '#ffcf3b', 160, -15, 24, 5)
  g.restore()
  disc(g, ink, 28, -74, 13)
  disc(g, '#e1e8ff', 28, -74, 8)
  disc(g, red, 28, -74, 4)
}

/** A shorter rescue 4×4 carries the searchlight on the other side of the scene. */
export function rescue(g: G, t: number) {
  panel(g, ink, 3, -49, 16, 37, 6)
  panel(g, '#ba1b2f', 12, -68, 68, 44, 5)
  panel(g, '#fff7d8', 17, -62, 56, 27, 3)
  for (let y = -59; y < -36; y += 6) panel(g, steel, 19, y, 52, 2)
  shape(g, '#f54229', 'M10 -18V-35H78V-74H119L141 -46L170 -41V-18Z')
  shape(g, ink, 'M84 -69H116L133 -46H84Z')
  shape(g, '#77d8ef', 'M88 -65H114L125 -50H88Z')
  shape(g, '#e2ffff', 'M99 -65H106L100 -50H93Z')
  panel(g, '#fff2b6', 10, -31, 153, 6)
  panel(g, '#ffc327', 13, -24, 145, 4)
  panel(g, '#ffe98c', 157, -39, 14, 10, 2)
  panel(g, ink, 163, -24, 12, 10, 2)
  panel(g, '#e7effb', 72, -76, 50, 6, 2)
  beacon(g, 94, -80, t + .76, true)
  panel(g, ink, 25, -74, 24, 6)
  panel(g, '#688799', 29, -88, 16, 16, 4)
  disc(g, ink, 37, -87, 11)
  disc(g, '#fffaab', 37, -87, 8)
  disc(g, '#fff', 37, -87, 5)
  wheels(g, [45, 134], 20, steel)
}

export function rocket(g: G, t: number, thrust: number) {
  g.save()
  g.rotate(-.68)
  const jet = .85 + .09 * Math.sin(t * 14) + .34 * thrust
  g.save()
  g.scale(1, jet)
  shape(g, '#ff771a', 'M-18 44Q-22 68 0 113Q22 68 18 44Z')
  shape(g, '#ffe64a', 'M-12 46Q-14 68 0 94Q14 68 12 46Z')
  shape(g, '#fffde5', 'M-7 46L0 75L7 46Z')
  g.restore()
  shape(g, '#394a73', 'M-14 29H14L20 50H-20Z')
  shape(g, '#ff3835', 'M-18 2L-41 30V58L-14 36H14L41 58V30L18 2Z')
  shape(g, '#e5f5ff', 'M0 -87Q-33 -44 -20 38H20Q33 -44 0 -87Z')
  shape(g, '#93b6df', 'M0 -87Q20 -33 9 38H20Q33 -44 0 -87Z')
  shape(g, '#ff4745', 'M0 -87Q-13 -70 -18 -48H18Q13 -70 0 -87Z')
  panel(g, '#f54143', -22, 22, 44, 9)
  disc(g, '#2d426e', 0, -15, 16)
  disc(g, '#28c2ed', 0, -15, 12)
  disc(g, '#b6ffff', 4, -19, 5)
  g.restore()
}
