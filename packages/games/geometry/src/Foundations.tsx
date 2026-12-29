import { useState } from 'react'
import { Board, Dot, Label, Line, Sector } from './Board'
import { bearing, center, clamp, dist, lengthText, points, polar, xy, type Point } from './math'
import { family, rules } from './rules'

export function Foundations({ pick }: { pick: (i: number) => void }) {
  return <div className="geo-rules">
    <p>An axiom is a starting rule. Try it on a flat plane. The drawings show examples. The angle sums in the other rooms are discoveries we can explain using these rules.</p>
    {['Euclid’s postulates', 'Common notions', 'Tarski’s plane geometry'].map((name, i) =>
      <section key={name}><h2>{name}</h2>
        {i===2 && <p>A modern alternative using points, equal distances and “between” (including the ends). A screen can only show part of a line and a sample of its points.</p>}
        <div>{rules.slice(i*5,i===2 ? undefined : (i+1)*5).map(([title], j) =>
          <button key={title} onClick={() => pick(i*5+j)}>{j+1} · {title}</button>)}</div>
      </section>)}
  </div>
}

const pt = (x:number,y:number) => ({x,y})
const gold = '#ffd16f'
const aqua = '#59f4cc'
function mark(p:Point, t:string, y=26) {
  return <Label p={pt(p.x,p.y+y)} size={18}>{t}</Label>
}
function bar(a:Point,b:Point,color=aqua) {
  return <Line a={a} b={b} color={color} width={9}/>
}
function diagram(i:number, p:Point) {
  const x = clamp(p.x,50,350)
  const y = clamp(p.y,50,350)
  const a = pt(50,200)
  const b = pt(x,200)
  const count = clamp(Math.round((x-50)/20),1,14)
  const q = pt(x,y)
  switch (i) {
    case 0:
    case 1:
    case 2: {
      const start = i===2 ? center : a
      const end = i===2 ? polar(center,clamp(dist(center,q),20,153),bearing(center,q))
        : i===1 ? pt(Math.max(x,150),200) : q
      return <>
        {i===2 && <circle cx="200" cy="200" r={dist(center,end)} fill="#63caff19" stroke={aqua} strokeWidth="3"/>}
        {i===1 && <Line a={a} b={pt(395,200)} ghost/>}
        <Line a={start} b={end}/>
        {i===1 && <Dot p={pt(150,200)}/>}
        <Dot p={start}/><Dot p={end} hot/>
        <Label p={pt(200,377)}>{lengthText(start,end)} units</Label>
      </>
    }
    case 3:
      return [pt(105,200),pt(295,200)].map((v,k) => {
        const from = k ? bearing(v,q) : 0
        return <g key={k}>
          <Sector p={v} r={54} angle={90} from={from}/>
          <Line a={v} b={polar(v,77,from)}/><Line a={v} b={polar(v,77,from+90)}/>
          <Dot p={polar(v,77,from)} hot={!!k}/>
          {mark(v,'90°',122)}
        </g>
      })
    case 4: {
      const slope = Math.abs(y-140)<9 ? 0 : clamp((y-140)/150,-.65,1)
      const z = pt(200,140)
      const meet = slope ? 200+100/slope : 0
      return <>
        <Line a={pt(200,35)} b={pt(200,305)}/>
        <Line a={pt(35,240)} b={pt(365,240)}/>
        <Line a={pt(50,140-150*slope)} b={pt(350,140+150*slope)} color={aqua}/>
        <Dot p={pt(350,140+150*slope)} hot/>
        <Sector p={z} angle={90-Math.atan(slope)*180/Math.PI} from={270} r={40}/>
        <Sector p={pt(200,240)} angle={90} r={40}/>
        {meet>=50 && meet<=350 && <Dot p={pt(meet,240)} color={gold}/>}
        <Label p={pt(200,345)}>{!slope ? 'Parallel' : slope>0 ? 'Meet on the right →' : '← Meet on the left'}</Label>
      </>
    }
    case 5:
    case 11:
      return ['CD','AB','EF'].map((id,j) => <g key={id}>
        {bar(pt(50,100+j*100),pt(50+20*count,100+j*100),j===1?gold:aqua)}
        {j===1 && <Dot p={pt(50+20*count,200)} hot/>}
        {mark(pt(200,100+j*100),id+' = '+count,-25)}
      </g>)
    case 6:
    case 7:
    case 9: {
      const base = i===6 ? 3 : 15
      const n = i===9 ? count : i===6 ? Math.max(3,count) : count
      return [140,260].map((v,j) => <g key={j}>
        {Array.from({length:15},(_,k) => <rect key={k} x={51+k*20} y={v-12} width="18" height="24" rx="3"
          fill={i===9 && j ? gold : k>=n ? '#325074' : k<base ? aqua : gold}/>)}
        {mark(pt(200,v),i===9 ? String(j ? 15 : n) : base + (i===6 ? ' + ' : ' − ')+Math.abs(n-base)+' = '+n,-35)}
        {!j && <Dot p={pt(50+n*20,v)} hot/>}
      </g>)
    }
    case 8: {
      const offset = Math.abs(x-120)<18 ? 120 : clamp(x,120,280)
      return <>
        <path d="M50 260L120 140L190 260Z" stroke={aqua} strokeWidth="5" fill="#79ffdd26"/>
        <path d="M-70 260L0 140L70 260Z" transform={'translate('+offset+' 0)'} stroke={gold} strokeWidth="3" fill="#ffad3155"/>
        <Dot p={pt(offset,140)} hot/>
        {offset===120 && mark(pt(200,290),'✓ Same shape')}
      </>
    }
    case 10:
    case 12:
    case 15: {
      const end = x<65 ? a : b
      return <>
        {bar(a,end)}
        <Dot p={a}/><Dot p={end} hot/>
        {mark(a,'A')}{mark(end,'B',-28)}
        <Label p={pt(200,305)}>AB {lengthText(a,end).startsWith('≈')?'':'= '}{lengthText(a,end)}</Label>
        {i===10 && <Label p={pt(200,106)}>BA {lengthText(a,end).startsWith('≈')?'':'= '}{lengthText(a,end)}</Label>}
        {end===a && mark(pt(200,323),'A = B')}
      </>
    }
    case 13: {
      const len=clamp(x-50,20,215)
      return <>
        {bar(pt(50,120),pt(50+len,120))}
        {bar(pt(50,260),pt(135,260),'#91b9df')}{bar(pt(135,260),pt(135+len,260))}
        {mark(pt(50,120),'B')}{mark(pt(50+len,120),'C')}
        {mark(pt(50,260),'Q')}{mark(pt(135,260),'A')}{mark(pt(135+len,260),'X')}
        <Dot p={pt(50+len,120)} hot/>
      </>
    }
    case 14:
      return [175,345].map((v,j) => {
        const peak=pt(x,v-105)
        return <g key={v}>
          <Line a={pt(50,v)} b={pt(350,v)}/>
          {[50,185,350].map((u,k) => <g key={u}>
            <Line a={pt(u,v)} b={peak} color={k===2 ? gold : aqua}/>{mark(pt(u,v),'ABC'[k])}
          </g>)}
          {mark(peak,'D',-28)}<Dot p={peak} hot={!j}/>
        </g>
      })
    case 16:
    case 17: {
      const A=pt(50,310), B=pt(350,310), C=i===16 ? pt(200,60) : pt(x,Math.min(y,310))
      const f=clamp((310-y)/250,.14,.86)
      const P=pt(50+150*f,310-250*f), Q=pt(275,185)
      const cross=pt(50+225*2*f/(1+f),310-250*f/(1+f))
      return <>
        <polygon points={points([A,B,C])} stroke="#abdfff" strokeWidth="4" fill="#4494f620"/>
        {mark(A,'A')}{mark(B,'B')}{mark(C,'C',-25)}
        {i===16 ? <>
          <Line a={P} b={B} color={gold}/><Line a={Q} b={A} color={aqua}/>
          <Dot p={P} hot/><Dot p={Q}/><Dot p={cross} color="white"/>
          {mark(pt(P.x-26,P.y),'P',0)}{mark(pt(Q.x+22,Q.y),'Q',0)}
        </> : <Dot p={C} hot/>}
      </>
    }
    case 18:
      return <>
        <Line a={pt(200,24)} b={pt(200,376)} ghost/>
        {[80,320].map(u => <g key={u}>
          <Line a={pt(u,200)} b={pt(200,y)} color={aqua}/><Dot p={pt(u,200)}/>
          {mark(pt(u,200),u===80?'A':'B')}
        </g>)}
        {[75,200,325].map(v=><Dot key={v} p={pt(200,v)}/>)}<Dot p={pt(200,y)} hot/>
      </>
    case 19: {
      const h=clamp(y,180,340)
      return <>
        <path d="M50 340L200 40L350 340M200 40V355M130 180H270" stroke="#9edbff" fill="none" strokeWidth="3"/>
        <path d={'M'+xy(pt(200-(h-40)/2,h))+'h'+(h-40)} stroke={gold} strokeWidth="5"/>
        <Dot p={pt(200,h)} hot/>
        {mark(pt(200,40),'A',-18)}{mark(pt(200,180),'D',-23)}
        {mark(pt(118,180),'B',-12)}{mark(pt(282,180),'C',-12)}
        {mark(pt(200,h),'T',31)}{mark(pt(200-(h-40)/2,h),'X')}{mark(pt(200+(h-40)/2,h),'Y')}
      </>
    }
    default:
      return <>{bar(a,b)}{bar(b,pt(350,200),gold)}<Dot p={b} hot/>
        {mark(pt(50,200),'U')}{mark(pt(350,200),'V')}</>
  }
}

export function Rule({ stage, next }: { stage:number, next:()=>void }) {
  const [p,set] = useState(pt(274,104))
  const [title,hint,rule] = rules[stage]
  return <div className="geo-work">
    <Board label={title} drag={v => set(v)}>{diagram(stage,p)}</Board>
    <section><small>{family(stage)}</small><h2>{title}</h2><strong>{hint}</strong>
      <p>{rule}</p>
      <button className="geo-go" onClick={next}>Next →</button>
    </section>
  </div>
}
