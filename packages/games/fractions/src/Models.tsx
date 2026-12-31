import { digits, groups, units } from './fractions'

export function Fraction({n,d}:{n:number,d:number}) {
  return <span className="fr-ratio" aria-label={n+'/'+d}><span>{String(n).replace('-','−')}</span><span>{d}</span></span>
}

export function Value({n,d}:{n:number,d:number}) {
  const {prefix,repeat}=digits(n,d)
  return <span>{prefix.replace('-','−')}{repeat && <span className="fr-repeat">{repeat}</span>}</span>
}

// Lay the wedges clockwise from twelve o'clock. Only the arriving or
// departing piece has a separate trajectory, even across a whole boundary.
function Disc({d,count,join=1}:{d:number,count:number,join?:number}) {
  const color=units[d-1][1]
  const angle=2*Math.PI/d
  const sector='M0 0 V-46 A46 46 0 0 1 '+46*Math.sin(angle)+' '+(-46*Math.cos(angle))+' Z'
  return <>
    <circle r="47" fill="#fafcff" stroke={color} strokeWidth="2"/>
    {Array.from({length:d},(_,i)=>{
      const flying=i===count-1 && join<1
      const out=flying ? 1-join : 0
      const fill=i<count ? color : '#eef4ff'
      return <g key={i} opacity={flying ? Math.min(1,join*5) : 1}
        transform={'translate('+out*34+' '+(-out*51)+') rotate('+(i*360/d+out*36)+')'}
        stroke={i<count?'white':color} strokeOpacity={i<count ? .95:.45} strokeWidth="1.15" fill={fill}>
        {d===1?<circle r="46"/>:<path d={sector}/>}
      </g>
    })}
  </>
}

export function Badge({d}:{d:number}) {
  return <div className="fr-badge" style={{color:units[d-1][1]}}>
    <Fraction n={1} d={d}/>
    <svg viewBox="-50 -50 100 100" aria-hidden="true"><Disc d={d} count={1}/></svg>
    <div><Value n={1} d={d}/> = <Value n={100} d={d}/>%</div>
  </div>
}

function grid(count:number, i:number) {
  const cols=Math.ceil(Math.sqrt(count))
  const rows=Math.ceil(count/cols)
  const size=94/cols
  return {
    x:50+(i%cols-(cols-1)/2)*size,
    y:50+(Math.floor(i/cols)-(rows-1)/2)*size,
    size,
  }
}

export function Circles({n,d,join=1}:{n:number,d:number,join?:number}) {
  const {full,pieces}=groups(n,d)
  const count=full+1
  const newWhole=pieces===1 && full>0
  return <svg viewBox="0 0 100 100" aria-hidden="true" className="fr-circles">
    {Array.from({length:count},(_,i)=>{
      const end=grid(count,i)
      const start=newWhole && i<full ? grid(full,i) : end
      const x=start.x+(end.x-start.x)*join
      const y=start.y+(end.y-start.y)*join
      const size=start.size+(end.size-start.size)*join
      return <g key={i} transform={'translate('+x+' '+y+') scale('+size/100+')'}
        opacity={newWhole && i===full ? join : 1}>
        <circle r="49" fill="white"/>
        <g transform={n<0 ? 'scale(-1 1)' : undefined}>
          <Disc d={d} count={i===full ? pieces : d} join={i===full ? join : 1}/>
        </g>
        {n<0 && <>
          <circle r="10" fill="#282050" stroke="white" strokeWidth="1.5"/>
          <path d="M-6 0H6" stroke="white" strokeWidth="3.5" strokeLinecap="round"/>
        </>}
      </g>
    })}
  </svg>
}

export function Bar({n,d,pick}:{n:number,d:number,pick:(n:number)=>void}) {
  const {full,pieces}=groups(n,d)
  const sign=n<0 ? -1 : 1
  return <div className="fr-strip">
    {full>0 && <strong>{n<0?'−':''}{full} +</strong>}
    <div className="fr-bar" data-negative={n<0}>
      {Array.from({length:d},(_,i)=>{
        const target=sign*(full*d+i+1)
        return <button key={i} type="button" aria-label={'Show '+target+'/'+d}
          data-filled={i<pieces} onClick={()=>pick(target)}><Fraction n={sign} d={d}/></button>
      })}
    </div>
  </div>
}
