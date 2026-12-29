import { useRef, useState } from 'react'
import { Board, Dot, Label, Lengths, Line, Sector } from './Board'
import { bearing, center, clamp, degrees, dist, interior, movable, shapeName, points, polar, rectangle, regular, shapes, type Shape, type Point } from './math'

export function Shapes({ pick }: { pick: (n: Shape) => void }) {
  return <div className="geo-list">{shapes.map(shape => {
    const rect = shape==='rectangle'
    const n = rect ? 4 : shape
    const ps = rect ? rectangle() : regular(n)
    return <button key={shape} onClick={() => pick(shape)}>
      <svg viewBox="0 0 400 400">
        <polygon points={points(ps)} stroke="#98dcff" strokeWidth="11" fill="#49c1ff26"/>
        {ps.map((p,i) => <Sector key={i} p={p} r={Math.min(54, 350/n)} from={bearing(p,ps[(i+1)%n])} angle={interior(ps,i)} color="#ffc56b" opacity={.85}/>)}
        <Label p={center} size={76}>{n}</Label>
      </svg>
      <b>{rect ? "Rectangle" : shapeName(n)}</b>
      <small>{degrees(180 - 360 / n)} each</small>
    </button>
  })}</div>
}

export function Polygon({ shape, next, solve, speak }: {
  shape: Shape, next: () => void, solve: () => void, speak: (v: number) => void
}) {
  const rect = shape==='rectangle'
  const n = rect ? 4 : shape
  const original = rect ? rectangle() : regular(n)
  const shapeNameForBuild = rect ? 'Rectangle' : shapeName(n)
  const [ps, set] = useState(original)
  const [sides, draw] = useState(0)
  const [pieces, split] = useState(0)
  const [focus, select] = useState(0)
  const grabbed = useRef(-1)
  const closed = sides === n
  const done = pieces === n-2
  const each = 180 - 360/n
  const total = (n-2)*180
  const changed = !rect && ps.some((p,i) => dist(p, original[i]) > .001)
  function add() {
    if (!closed) draw(sides+1)
    else if (!done) {
      split(pieces+1)
      if (pieces+1 === n-2) solve()
    }
  }
  function move(p: Point, start: Point, phase: 'down' | 'move' | 'up') {
    if (!closed) {
      if (phase === 'down') grabbed.current = -1
      if (phase !== 'up' && dist(p, ps[(sides+1)%n]) < 31) add()
      return
    }
    if (phase === 'down') {
      grabbed.current = ps.findIndex(v => dist(v, start) <= 32)
      if (grabbed.current >= 0) select(grabbed.current)
      else if (!done) add()
    }
    if (phase !== 'move' || grabbed.current < 0 || dist(p,start)<3) return
    const i = grabbed.current
    if (rect) {
      const side = (v:number) => clamp(Math.round(Math.abs(v-200)/10), 5, 15)
      set(rectangle(side(p.x), side(p.y)))
      return
    }
    set(movable(ps, i, dist(p,original[i])<9 ? original[i] : p))
  }
  return <div className="geo-work">
    <Board label="Build and bend the polygon" drag={move}>
      {!closed && <polygon points={points(ps)} stroke="#b2d8ff" strokeWidth="3" strokeDasharray="5 8" fill="none"/>}
      {Array.from({length:pieces}, (_,i) => <g key={i} className="geo-appear">
        <polygon points={points([ps[0],ps[i+1],ps[i+2]])} fill={['#4494f6','#ba92ff','#13c5ae'][i%3]} fillOpacity=".42" stroke="#b8eaff" strokeDasharray="5 6" strokeWidth="2"/>
      </g>)}
      {ps.map((p,i) => {
        const q = ps[(i+1)%n]
        return <g key={i}>
          {i < sides && <Line a={p} b={q} width={5}/>}
          {(closed || i>0 && i<sides) && <Sector p={p} from={bearing(p,q)} r={Math.min(41,285/n)} angle={interior(ps,i)}
            opacity={.75} color={i === focus ? '#ffbd52' : '#47ffd4'} />}
        </g>
      })}
      {ps.map((p,i) => <Dot p={p} key={i} hot={i === (closed ? focus : (sides+1)%n)}
        color={closed ? i===focus ? '#ffab39' : '#79dfff' : i === (sides+1)%n ? '#ffab39' : i<=sides ? '#4df3bd' : '#6488ad'}/>)}
      {n<=6 && <Lengths ps={ps} count={sides}/>}
      {closed && !changed && !pieces && <Label p={polar(center, n===3 ? 0 : 12, 270)} size={32}>{degrees(each)}</Label>}
    </Board>
    <section>
      <h2>{!closed ? sides + ' / ' + n + ' sides' : changed ? n + '-sided shape' : shapeNameForBuild}</h2>
      <p>{!closed ? shapeNameForBuild + ' · Follow the dots.' : 'Drag any corner. What stays the same?'}</p>
      {closed && <>
        <strong style={{color:'#ffc26c'}}>{changed ? 'This corner ' + degrees(interior(ps,focus)) : degrees(each) + ' each'}</strong>
        <button className="geo-sum" disabled={!pieces} onClick={() => speak((pieces || n-2)*180)}>
          {pieces ? pieces + ' × 180° = ' + pieces*180 + '°' : 'All corners = ?'}
        </button>
        {done && <strong>{rect ? '4 × 90° = 360°' : changed ? 'Total ' + total + '°' : total + '° ÷ ' + n + ' ' + (each%1 ? '≈ ' : '= ') + degrees(each).replace('≈ ', '')}</strong>}
      </>}
      <div className="geo-row">
        {!done && <button className="geo-go" onClick={add}>{!closed ? '+ Side' : '+ Triangle'}</button>}
        {changed && <button onClick={() => set(original)}>Regular</button>}
        {done && <button className="geo-go" onClick={next}>Next →</button>}
        {(sides>0 || changed) && <button aria-label="Start over" onClick={() => {set(original); select(0); split(0); draw(0)}}>↺</button>}
      </div>
    </section>
  </div>
}
