import { useState } from 'react'
import { Board, Dot, Label, Lengths, Line, Rocket, Sector } from './Board'
import { angles, lengths, triangles, apex, bearing, center, clamp, corners, dist, left, points, polar, right, turn, unit, xy, type Pair } from './math'

const ticks = Array.from({length:360}, (_,i) =>
  'M'+xy(polar(center,151,i))+'L'+xy(polar(center,154,i))).join('')
const triangleNames = ['Right triangle', '30° · 60° · 90°', 'Flip it over', 'Equilateral', 'Three different angles',
  'An obtuse top', 'An obtuse base', 'Two equal angles']

type Props = { stage: number, speak: (n: number) => void, next: () => void, solve: () => void }

function Guide({ visible, toggle, matched, next }: {
  visible: boolean, toggle: () => void, matched: boolean, next: () => void
}) {
  return <div className="geo-row">
    <button aria-pressed={visible} onClick={toggle}>{visible ? 'Hide guide' : 'Show guide'}</button>
    {matched && <button className="geo-go" onClick={next}>Next →</button>}
  </div>
}

export function Angle({ stage, speak, next, solve }: Props) {
  const target = angles[stage]
  const [value, setValue] = useState(stage ? angles[stage - 1] : 18)
  const [guide, show] = useState(stage < 6)
  const [length, resize] = useState(7)
  const matched = value === target
  const tip = polar(center, length * unit, value)
  const mark = polar(center, 154, target)
  // Center the reading between the rays. A narrow wedge cannot fit the
  // digits, so tuck them just below the fixed ray instead of hiding the turn.
  const readingAt = value < 60 || (length === 3 && value < 85)
    ? { x: center.x + 32, y: center.y + 35 }
    : polar(center, 68 - 18 * clamp((value - 90) / 75, 0, 1), value / 2)
  function change(n: number) {
    setValue(n)
    if (n === target && !matched) solve()
  }
  const kind = value === 0 ? 'Zero turn' : value === 90 ? 'Right angle' : value === 180 ? 'Straight angle'
    : value === 360 ? 'Full turn' : value < 90 ? 'Acute angle' : value < 180 ? 'Obtuse angle' : 'Reflex angle'
  return <div className="geo-work">
    <Board label="Turn the rocket" drag={(p, start, phase) => {
      if (dist(p, center) < 27) return
      const raw = bearing(center, p)
      const n = phase === 'down' && dist(start, tip) > 35 ? Math.round(raw) : turn(value, raw)
      change(phase === 'up' && Math.abs(n - target) <= (target % 5 ? 1 : 4) ? target : n)
    }}>
      <circle cx="200" cy="200" r="154" stroke="#5280a9" strokeWidth="2" fill="#0b2247" fillOpacity=".65"/>
      <path d={ticks} stroke="#a9d2ff" strokeWidth=".85"/>
      {Array.from({ length: 72 }, (_, i) => <Line key={i} a={polar(center, i % 3 ? 147 : 141, i * 5)}
        b={polar(center, 154, i * 5)} color={i % 3 ? '#598ec1' : '#c2e8ff'} width={i % 3 ? 1 : 2}/>)}
      {[0, 90, 180, 270].map(n => <Label key={n} p={polar(center, n === 180 ? 175 : 178, n)} size={17}>{n}°</Label>)}
      <Sector angle={value} r={length * unit - 9} />
      <Line a={center} b={{x:354, y:200}} color="#e3f5ff" width={6}/>
      {guide && !matched && <>
        <Line a={center} b={mark} ghost color="#ffe578" width={5}/>
        <circle cx={mark.x} cy={mark.y} r="12" fill="none" stroke="#ffe578" strokeWidth="3" />
      </>}
      {value === 90 && <path d="M200 173h27v27" stroke="white" fill="none" strokeWidth="3" />}
      <Line a={center} b={tip} color={matched ? '#4cf7b9' : '#ff9e48'} width={6}/>
      {Array.from({length:length-1}, (_,i) => {
        const p = polar(center,(i+1)*unit,value)
        return <circle key={i} cx={p.x} cy={p.y} r="3.2" fill="#fff7df"/>
      })}
      <Dot p={center}/>
      <Label p={readingAt} size={27} color="#94ffdc">{value}°</Label>
      <g transform={'translate(' + xy(tip) + ') rotate(' + (-value - 90) + ')'}>
        <circle r="25" className="geo-pulse" fill="#ffb649"/><Rocket/>
      </g>
    </Board>
    <section>
      <h2 className={matched ? 'geo-win' : ''}>{matched ? '✓ ' : ''}Make {target}°</h2>
      <p>{target === 0 ? 'Unwind the turn back to zero.' : 'Drag the rocket. 360 steps of 1° make a turn.'}</p>
      <div className="geo-row">
        <button aria-label="One degree less" disabled={!value} onClick={() => change(value - 1)}>−</button>
        <button className="geo-value" aria-label="Hear angle" onClick={() => speak(value)}>{value}°</button>
        <button aria-label="One degree more" disabled={value === 360} onClick={() => change(value + 1)}>+</button>
      </div>
      <strong>{kind}</strong>
      <div className="geo-row">
        <button aria-label="Shorter arm" disabled={length===3} onClick={() => resize(length-1)}>−</button>
        <button className="geo-units" onClick={() => speak(length)}>{length} units</button>
        <button aria-label="Longer arm" disabled={length===8} onClick={() => resize(length+1)}>+</button>
      </div>
      <Guide visible={guide} toggle={() => show(!guide)} matched={matched} next={next}/>
    </section>
  </div>
}

export function Triangle({ stage, speak, next, solve }: Props) {
  const goal = triangles[stage]
  const [pair, set] = useState<Pair>(stage ? triangles[stage - 1] : [55, 45])
  const [guide, show] = useState(stage < 4)
  const [join, combine] = useState(false)
  const [a, b] = pair
  const values = [a, b, 180 - a - b]
  const desired = [goal[0], goal[1], 180 - goal[0] - goal[1]]
  const top = apex(pair)
  const vertices = [left, right, top]
  const colors = ['#79daff', '#ffd772', '#75ffcd']
  const matched = a === goal[0] && b === goal[1]
  const starts = [0, 180 - b, 180 + a]
  const joined = [0, 180 - b, a]
  return <div className="geo-work">
    <Board label="Move the top corner" drag={p => {
      const fresh = corners(p, goal)
      set(fresh)
      if (fresh[0] === goal[0] && fresh[1] === goal[1] && !matched) solve()
    }}>
      {guide && !matched && <polygon points={points([left,right,apex(goal)])} fill="#ffda6b12" stroke="#ffe578" strokeWidth="4" strokeDasharray="6 8"/>}
      <polygon points={points(vertices)} fill="#5daaff25" stroke="#d3ecff" strokeWidth="4" strokeLinejoin="round"/>
      {vertices.map((p, i) => <g key={i}>
        <Sector p={p} r={32} angle={values[i]} from={starts[i]} color={colors[i]} opacity={.65} />
        {values[i] === 90 && <path d="M18 0V-18H0" transform={'translate(' + xy(p) + ') rotate(' + -starts[i] + ')'}
          fill="none" stroke="white" strokeWidth="2.5"/>}
        <Dot p={p} hot={i===2} color={i===2 ? undefined : colors[i]} />
        <Label color={colors[i]} p={i===2 ? { x:clamp(p.x, 39, 361), y:p.y-28 } : { x:p.x, y:p.y+24 }}>{values[i]}°</Label>
      </g>)}
      <Lengths ps={vertices}/>
      {join && <>
        <path d="M134 378H266" stroke="white" strokeWidth="3" />
        {vertices.map((p, i) => <g key={i} className="geo-join" style={{
          transform: 'translate(200px,378px) rotate(' + -joined[i] + 'deg)',
          '--origin': 'translate(' + p.x + 'px,' + p.y + 'px) rotate(' + -starts[i] + 'deg)'
        } as React.CSSProperties}><Sector p={{x:0,y:0}} r={40} angle={values[i]} color={colors[i]} opacity={.9}/></g>)}
      </>}
    </Board>
    <section>
      <h2 className={matched ? 'geo-win' : ''}>{matched ? '✓ ' : ''}{triangleNames[stage]}</h2>
      <p>Move the orange corner to make</p>
      <div className="geo-row">{desired.map((n,i) => <button key={i} style={{color:colors[i]}} onClick={() => speak(n)}>{n}°</button>)}</div>
      <strong>{a}° + {b}° + {values[2]}° = {join ? '180°' : '?'}</strong>
      <button aria-pressed={join} onClick={() => {combine(!join); if (!join) speak(180)}}>{join ? 'Separate corners' : 'Join corners'}</button>
      <Guide visible={guide} toggle={() => show(!guide)} matched={matched} next={next}/>
    </section>
  </div>
}


export function Length({ stage, speak, next, solve }: Props) {
  const target = lengths[stage]
  const [value, set] = useState(stage ? lengths[stage - 1] : 0)
  const [guide, show] = useState(stage < 6)
  const [vertical, rotate] = useState(false)
  const matched = value === target
  function change(n: number) {
    set(n)
    if (n === target && !matched) solve()
  }
  return <div className="geo-work">
    <Board label="Measure the segment" drag={p => change(clamp(Math.round(((vertical ? 400-p.y : p.x)-50)/unit),0,15))}>
      <g transform={vertical ? 'rotate(-90 200 200)' : undefined}>
        <path d="M50 221H350" stroke="#8ec8ef" strokeWidth="3"/>
        {Array.from({length:16}, (_,i) => <g key={i} transform={'translate(' + (50+i*unit) + ',200)'}>
          <path d={'M0 21v' + (i%5 ? 9 : 15)} stroke="#b3dbff" strokeWidth="2"/>
          <g transform={'translate(0,' + (i%2 ? 68 : 49) + ') rotate(' + (vertical ? 90 : 0) + ')'}>
            <Label p={{x:0,y:0}} size={15} color={i===value?'#ffb14a':'#c0dcff'}>{i}</Label>
          </g>
          {i<value && <rect x="1" y="-9" width={unit-2} height="18" rx="3" fill={i%2?'#6bbaff':'#58efce'}/>}
        </g>)}
        {guide && !matched && <path d={'M50 161h'+target*unit+'v50'} stroke="#ffe678" fill="none" strokeDasharray="6 5" strokeWidth="4"/>}
        <Dot p={{x:50,y:200}}/>
        <Dot p={{x:50+unit*value,y:200}} hot/>
      </g>
    </Board>
    <section>
      <h2 className={matched ? 'geo-win' : ''}>{matched ? '✓ ' : ''}Make {target} {target===1?'unit':'units'}</h2>
      <p>Pull the orange dot. Each block is 1 unit.</p>
      <div className="geo-row">
        <button aria-label="One less" disabled={!value} onClick={() => change(value-1)}>−</button>
        <button className="geo-value" aria-label="Hear length" onClick={() => speak(value)}>{value}</button>
        <button aria-label="One more" disabled={value===15} onClick={() => change(value+1)}>+</button>
      </div>
      <strong>{value===0?'One point':value===1?'1 unit':value+' units'}</strong>
      <button onClick={() => rotate(!vertical)}>Turn 90°</button>
      <Guide visible={guide} toggle={() => show(!guide)} matched={matched} next={next}/>
    </section>
  </div>
}
