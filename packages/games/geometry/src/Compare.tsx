import { useState } from 'react'
import { Board, Dot, Label, Line } from './Board'
import { unit } from './math'
import { family, rules } from './rules'
import { compareSegments, maxLength, names, slide, trackStart, trackY } from './segments'

const green = '#5af497'
const blue = '#78ceff'

export function Compare({ stage, next }: { stage: number, next: () => void }) {
  const [lengths, setLengths] = useState([5, 9, 12])
  const [title, hint, rule] = rules[stage]
  const pairs = compareSegments(lengths)
  const allEqual = pairs.every(pair => pair.equal)
  return <div className="geo-work geo-compare">
    <Board label={title} drag={(p, start) => setLengths(old => slide(old, start, p.x))}>
      {names.map((name, i) => {
        const value = lengths[i]
        const matched = pairs.some(({ a, b, equal }) => equal && (a === i || b === i))
        const color = matched ? green : blue
        const y = trackY(i)
        const left = {x: trackStart, y}
        const tip = {x: trackStart + value * unit, y}
        return <g key={name} role="slider" tabIndex={0} aria-label={name}
          aria-valuemin={1} aria-valuemax={maxLength} aria-valuenow={value}
          onKeyDown={event => {
            const targets: Record<string, number> = {
              ArrowLeft: value-1, ArrowDown: value-1, ArrowRight: value+1, ArrowUp: value+1,
              Home: 1, End: maxLength,
            }
            const target = targets[event.key]
            if (target === undefined) return
            event.preventDefault()
            setLengths(old => slide(old, left, trackStart + unit*target))
          }}>
          <Label p={{x:200, y:y-42}} size={26} color={color}>{name} = {value}</Label>
          <Line a={left} b={{x:trackStart+maxLength*unit, y}} width={9} color="#324f73"/>
          <Line a={left} b={tip} width={10} color={color}/>
          {Array.from({length:maxLength}, (_,j) => <circle key={j} cx={trackStart+(j+1)*unit}
            cy={y} r="2.6" fill={j<value ? '#123758' : '#96b2c9'}/>)}
          <Dot p={left} color={color}/>
          <Dot p={tip} hot/>
          <Label p={{x:trackStart-23,y}} size={19}>{name[0]}</Label>
          <Label p={{x:tip.x,y:y+31}} size={19}>{name[1]}</Label>
        </g>
      })}
    </Board>
    <section>
      <small>{family(stage)}</small>
      <h2>{title}</h2>
      <strong>{allEqual ? 'AB = CD = EF' : hint}</strong>
      <div className="geo-pairs" aria-live="polite">
        {pairs.map(({ a, b, equal }) => <div key={a+'-'+b} className={equal ? 'geo-equal' : ''}>
          <span>{names[a]} {equal ? '=' : '≠'} {names[b]}</span>
          <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke={equal ? green : '#ff7979'}
            strokeWidth="4" strokeLinecap="round" strokeLinejoin="round">
            <path d={equal ? 'M3 12L9 18L21 5' : 'M5 5L19 19M5 19L19 5'}/>
          </svg>
        </div>)}
      </div>
      <p>{rule}</p>
      <button className="geo-go" onClick={next}>Next →</button>
    </section>
  </div>
}
