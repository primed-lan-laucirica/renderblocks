import { Dot, Label, Line, Sector } from './Board'
import { smooth } from '@renderblocks/scene/journey'
import { center, degrees, points, polar, regular, xy, type Point } from './math'
import { halfText, magnification, revolution, route, type Operation, type Sequence } from './sequences'

const mint = '#68f8c8'
const gold = '#ffbf63'
const ice = '#89d8ff'
const colors = ['#38bdf8','#a190ff','#2dd4bf','#638bff']

function Arrow({p, heading, size=1}: {p:Point, heading:number, size?:number}) {
  return <g transform={'translate('+xy(p)+') rotate('+ -heading+') scale('+size+')'}>
    <path d="M17 0L-10 11L-6 0L-10 -11Z" fill={gold} stroke="#102343" strokeWidth="2.5"/>
  </g>
}

type Animated = {state:Sequence,mini:boolean,fraction:number}

function Turns({state, mini, fraction}: Animated) {
  const { total, wedges } = revolution(state.step-(1-fraction),state.angle)
  const tip = polar(center,146,total)
  return <>
    <circle cx="200" cy="200" r="146" stroke={ice} strokeWidth={mini?7:3} fill="#3060b026"/>
    {wedges.map(({index, from, size}) => <g key={index} className={index===state.step-1?'geo-appear':''}>
      <Sector r={144} angle={size} from={from} color={index===state.step-1?gold:colors[index%4]} opacity={.67}/>
      {size>=4 && <Line a={center} b={polar(center,146,from)} width={mini?5:1.7}/>}
    </g>)}
    <Line a={center} b={{x:346,y:200}} width={mini?9:4}/>
    <Line a={center} b={tip} color={gold} width={mini?11:5}/>
    <Dot p={center}/><Dot p={tip} color={gold}/>
    {!mini && <Label p={polar(center,72,(total%360 || (total?360:0))/2)} size={24}>{Math.round(total)}°</Label>}
  </>
}

function Trace({state, mini, fraction}: Animated) {
  const {trace,period,tip:end,last,closed,heading:final} = route(state)
  const prev = final-state.angle
  const f = smooth(fraction/.68)
  const tip = {x:last.x+(end.x-last.x)*f, y:last.y+(end.y-last.y)*f}
  const turn = state.angle*smooth((fraction-.68)/.32)
  const heading = prev+turn
  const factor=Math.min(1.52,134/Math.hypot(end.x-200,end.y-200))
  if(state.step && state.step<=period) trace[trace.length-1]=tip
  return <>
    <g transform={'translate(200 200) scale('+factor+') translate(-200 -200)'}>
    {!mini && state.step===0 && <Line a={tip} b={polar(center,Math.hypot(tip.x-200,tip.y-200), -90+state.angle/2)} ghost/>}
    <polyline points={points(trace)} stroke={mint} fill={closed && f===1?'#52f0d425':'none'} fillRule="evenodd"
      strokeWidth={mini?10:period>64?2:4} strokeLinejoin="round"/>
    {state.step>0 && <>
      <path key={state.step} d={'M'+xy(last)+'L'+xy(tip)} className="geo-draw" pathLength="1" stroke={gold} strokeWidth={mini?11:6}/>
      {!mini && <g>
        <Line a={tip} b={polar(tip,36,prev)} ghost width={2}/>
        <Sector p={tip} angle={turn} from={prev} r={27} color={gold} opacity={.5}/>
        {fraction===1 && state.angle<180 && <>
          {closed && period<=10 && period*state.angle===360 && state.length>=5 &&
            trace.slice(1,-1).map((p,i)=><Label key={i} p={polar(p,42,i*state.angle+90+state.angle/2)} size={17}>{180-state.angle}°</Label>)}
          <Label p={polar(tip,42,prev+90+state.angle/2)} size={17}>{180-state.angle}°</Label>
        </>}
      </g>}
    </>}
    <Dot p={trace[0]}/>
    <Arrow p={tip} heading={heading} size={mini?1.6:1}/>
    </g>
    {!mini && <Label p={{x:200,y:378}} size={17} color={gold}>Turn {state.angle}°</Label>}
  </>
}

function PolygonSteps({n,mini,fraction}: {n:number, mini:boolean,fraction:number}) {
  const ps=regular(n,140)
  if(n>3 && fraction<1) {
    // Insert a vertex at the midpoint of the closing side, then spread
    // all corners out to their new positions on the circumcircle.
    const old=regular(n-1,140)
    const last=old[n-2]
    old.push({x:(old[0].x+last.x)/2,y:(old[0].y+last.y)/2})
    ps.forEach((p,i)=>{
      p.x=old[i].x+(p.x-old[i].x)*fraction
      p.y=old[i].y+(p.y-old[i].y)*fraction
    })
  }
  return <>
    <circle cx="200" cy="200" r="140" stroke="#b3caff" strokeDasharray="4 6" strokeWidth="2" fill="none"/>
    <polygon key={n} className="geo-appear" points={points(ps)} fill="#48cef732" stroke={mint} strokeWidth={mini?10:4}/>
    {!mini && n<=24 && ps.slice(2,-1).map((p,i)=><Line key={i} a={ps[0]} b={p} width={1.6} ghost/>)}
    {n<=36 && ps.map((p,i)=><Dot key={i} p={p} color={i?ice:gold}/>)}
    {!mini && fraction===1 && n<=12 && ps.map((p,i)=><Label key={i}
      p={{x:200+(p.x-200)*.67,y:200+(p.y-200)*.67}} size={n<7?19:14}>{degrees(180-360/n)}</Label>)}
    <Label p={center} size={mini?74:37} color={gold}>{n}</Label>
    {!mini && fraction===1 && <>
      <Label p={{x:200,y:25}} size={18}>Radius 7 · Side ≈ {Number((14*Math.sin(Math.PI/n)).toFixed(3))}</Label>
      <Label p={{x:200,y:375}} size={18}>{n-2} {n===3?'triangle':'triangles'} · {(n-2)*180}° total</Label>
    </>}
  </>
}

function Bars({id,state,mini,fraction}: Animated & {id:Operation}) {
  const {step:s,length:l}=state
  const split=id==='bisect'
  const value=(i:number)=>split ? 1 : id==='add' ? i*l : id==='double' ? 2**i : 2**(-i)
  const before=Math.max(0,s-1)
  const zoom=magnification(id,s)
  const longest=Math.max(value(s),value(before))
  const scale=id==='add' ? Math.min(20,320/longest) : 320/longest
  return <>
    {zoom>1 && !mini && <Label p={{x:200,y:346}} size={17} color={gold}>
      {split ? 'Zoom × '+zoom+' · first 1/'+zoom+' of the line' : 'Last 64 steps shown'}
    </Label>}
    {[before,s].map((i,row)=>{
    const pieces=split?2**i/zoom:id==='add'?i-Math.max(0,s-64):1
    const progress=row ? fraction : 1
    const visible=split ? 1 : value(before)+(value(i)-value(before))*progress
    const width=id==='add' && zoom>1 ? 320*(pieces-1+progress)/64 : scale*visible
    const y=row?246:112
    const color=row?mint:ice
    const label=split?2**i+(i===0?' piece':' pieces'):id==='halve'?halfText(i):String(value(i))
    return <g key={row}>
      <rect x="40" y={y} width="320" height="37" rx="7" fill="#254164"/>
      <rect key={i} x="40" y={y} width={width} height="37" rx="6" fill={color}
        className={row && s && !mini && !split ? 'geo-grow' : ''}
        style={{'--previous':id==='halve'?2:id==='double' ? .5 : (pieces-1)/Math.max(1,pieces)} as React.CSSProperties}/>
      {pieces>1 && Array.from({length:pieces-1},(_,j)=>
        <path key={j} d={'M'+(40+width*(j+1)/pieces)+' '+y+'v37'} opacity={split && j%2===0 ? progress : 1} stroke="#103257" strokeWidth={pieces>50?1.1:3}/>)}
      {!mini && <Label p={{x:200,y:y-26}} size={label.length>17?19:24} color={color}>{row?'Now':'Before'} · {label}</Label>}
    </g>
  })}</>
}

function Flag({p, angle=0, flip=false, ghost=false}: {p:Point,angle?:number,flip?:boolean,ghost?:boolean}) {
  return <g transform={'translate('+xy(p)+') rotate('+ -angle+') scale('+(flip?-1:1)+' 1)'}>
    <path d="M-22 32V-32L30 -12L-22 4" stroke={ghost?ice:mint} strokeWidth="6" strokeLinejoin="round"
      strokeDasharray={ghost?'7 5':undefined} fill={ghost?'#5daaff33':'#35c8b6'}/>
    <circle cx="-22" cy="-32" r="6" fill={gold}/>
  </g>
}

function Transform({id,state,fraction}: {id:Operation,state:Sequence,fraction:number}) {
  const {step:s,angle:a,length:l}=state
  const prev=Math.max(0,s-1)
  const phase=prev+(s-prev)*fraction
  if (id==='mirror') {
    const pos=(i:number)=>({x:i%2?290:110,y:200})
    return <>
      <Line a={{x:200,y:42}} b={{x:200,y:358}} ghost/>
      {s>0 && <Flag p={pos(prev)} flip={!!(prev%2)} ghost/>}
      <g transform={'translate(200 0) scale('+Math.cos(Math.PI*phase)+' 1) translate(-200 0)'}><Flag p={pos(0)}/></g>
    </>
  }
  if (id==='move') {
    const dx=Math.min(20*l,180)
    const pos=(i:number)=>({x:62+Math.min(275,s*dx)+(i-s)*dx,y:196})
    return <>
      <Line a={{x:40,y:235}} b={{x:367,y:235}}/>
      {s>0 && <Flag p={pos(prev)} ghost/>}
      <g className="geo-appear" key={s}><Flag p={pos(phase)}/></g>
      <Dot p={{x:pos(phase).x,y:235}} color={gold}/>
      <Label p={{x:pos(s).x,y:270}} size={19}>{s*l}</Label>
    </>
  }
  return <>
    <circle cx="200" cy="200" r="115" stroke={ice} strokeWidth="3" strokeDasharray="6 8" fill="none"/>
    {s>0 && <>
      <Flag p={polar(center,115,a*prev)} angle={a*prev} ghost/>
      <Sector from={a*prev} angle={a*fraction} r={66} color={gold}/>
    </>}
    <Line a={center} b={polar(center,115,a*phase)} width={3}/>
    <g key={s} className="geo-appear"><Flag p={polar(center,115,a*phase)} angle={a*phase}/></g>
    <Dot p={center}/>
  </>
}

function Copies({id,s,fraction}: {id:Operation,s:number,fraction:number}) {
  if (id==='scale') {
    const w=Math.min(280,35*2**s)
    return <>
      <rect className={s?"geo-scale":""} key={s} x="60" y={340-w*(.5+.5*fraction)} width={w*(.5+.5*fraction)} height={w*(.5+.5*fraction)} fill="#50edcb40" stroke={mint} strokeWidth="5"/>
      {s>0 && <>
        <rect x="60" y={340-w/2} width={w/2} height={w/2} fill="#ffc35780" stroke={gold} strokeWidth="4"/>
        <path d={'M60 '+(340-w/2)+'h'+w+'M'+(60+w/2)+' 340v-'+w} stroke={ice} strokeWidth="3" strokeDasharray="5 5"/>
      </>}
      <Label p={{x:60+w/2,y:365}} size={19}>{2**s}</Label>
    </>
  }
  if (id==='tile') {
    const columns=Math.max(4,Math.ceil(Math.sqrt(s+1)))
    const w=320/columns
    return <>{Array.from({length:s+1},(_,i)=>{
      // Grow along the right and bottom edges of each square. A new row
      // never changes the neighbors of the tiles already on the board.
      const edge=Math.floor(Math.sqrt(i))
      const k=i-edge*edge
      const x=k<=edge?edge:2*edge-k
      const y=Math.min(edge,k)
      return <rect key={i} className="geo-appear"
        x={40+w*x} y={40+w*y-(i===s?45*(1-fraction):0)} width={w} height={w} opacity={i===s?fraction:1}
        fill={i===s?gold:colors[(x+y)%4]} stroke="#102645" strokeWidth={Math.min(3,w/12)}/>
    })}</>
  }
  // Midpoints split each triangle into four equal triangles. Keep the three corners.
  let triangles=[regular(3,174)]
  for(let i=0;i<s;i++) {
    const t=i===s-1 ? 1-fraction*.5 : .5
    triangles=triangles.flatMap(ps=>ps.map(p=>ps.map(q=>({x:p.x+(q.x-p.x)*t,y:p.y+(q.y-p.y)*t}))))
  }
  return <path className="geo-appear" key={s} d={triangles.map(ps=>'M'+points(ps)+'Z').join('')} fill={mint}/>
}

export function Figure({id,state,mini=false,fraction=1}: {id:Operation,state:Sequence,mini?:boolean,fraction?:number}) {
  switch(id) {
    case 'angle': return <Turns state={state} mini={mini} fraction={fraction}/>
    case 'draw': return <Trace state={state} mini={mini} fraction={fraction}/>
    case 'polygon': return <PolygonSteps n={state.step+3} mini={mini} fraction={fraction}/>
    case 'add': case 'halve': case 'double': case 'bisect': return <Bars id={id} state={state} mini={mini} fraction={fraction}/>
    case 'move': case 'rotate': case 'mirror': return <Transform id={id} state={state} fraction={fraction}/>
    default: return <Copies id={id} s={state.step} fraction={fraction}/>
  }
}
