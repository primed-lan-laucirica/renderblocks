import type { ReactNode } from 'react'

export const ink='#17204b', white='#fff7df', silver='#c5e0f4', steel='#7797c5'
export const red='#ff626d', rose='#ff80c4', amber='#ff9954', gold='#ffda59', blue='#5389fa'
export const violet='#a786ff', ice='#73edfc', mint='#64e9b6', leaf='#3cbe92', plum='#774bb9'

export const shape=(d:string,fill:string,stroke=ink,width=3)=>
  <path d={d} fill={fill} stroke={stroke} strokeWidth={width}/>
export const line=(d:string,color=ink,width=3)=>shape(d,'none',color,width)
export const rect=(x:number,y:number,w:number,h:number,color:string,r=5,stroke=ink,width=3)=>
  <rect x={x} y={y} width={w} height={h} rx={r} fill={color} stroke={stroke} strokeWidth={width}/>
export const dot=(cx:number,cy:number,r:number,color:string,stroke=ink,width=3)=>
  <circle {...{cx,cy,r,stroke}} fill={color} strokeWidth={width}/>
export const oval=(cx:number,cy:number,rx:number,ry:number,color:string,stroke=ink,width=3)=>
  <ellipse {...{cx,cy,rx,ry,stroke}} fill={color} strokeWidth={width}/>
export const type=(x:number,y:number,label:string,size:number,fill=ink)=>
  <text x={x} y={y} fontSize={size} fontWeight="1000" textAnchor="middle" stroke="none" fill={fill}>{label}</text>

export function repeat(n:number,paint:(i:number)=>ReactNode) {
  return Array.from({length:n},(_,i)=><g key={i}>{paint(i)}</g>)
}
export function spin(n:number,x:number,y:number,part:ReactNode) {
  return repeat(n,i=><g transform={'rotate('+(360*i/n)+' '+x+' '+y+')'}>{part}</g>)
}
export function spark(x:number,y:number,s=1,color=gold) {
  return <g transform={'translate('+x+' '+y+') scale('+s+')'}>
    {shape('M0-12Q2-2 11 0Q2 2 0 12Q-2 2-11 0Q-2-2 0-12Z',color,ink,2.2)}
  </g>
}
export function wheel(x:number,y:number,r:number) {
  return <>{dot(x,y,r,'#39486c')}{dot(x,y,r*.57,silver)}{dot(x,y,r*.17,ink,'none')}</>
}
export function bolt(x:number,y:number,s:number) {
  return <g transform={'translate('+x+' '+y+') scale('+s+')'}>
    {shape('M7-27-16 3H-2L-8 28 17-4H3Z',gold,ink,3)}
  </g>
}

export function star(x:number,y:number,r:number,c:string) {
  const p=Array.from({length:10},(_,i)=>{
    const angle=Math.PI*i/5, radius=i%2?r*.49:r
    return (x+Math.sin(angle)*radius)+' '+(y-Math.cos(angle)*radius)
  }).join('L')
  return shape('M'+p+'Z',c,ink,2.4)
}

export function sun(x:number,y:number,r:number) {
  return <g transform={'translate('+x+' '+y+') scale('+r/28+')'}>
    <g className="pt-spin">{spin(12,0,0,shape('M-6-29 0-42 6-29Z',amber,ink,2.6))}</g>
    {dot(0,0,28,amber)}{dot(-2,-3,24,gold,'none')}
    {line('M-18-6Q-15-18-4-19',white,4)}
    {dot(12,8,4,amber,'none')}{dot(6,15,2.7,amber,'none')}
  </g>
}

export function battery(x:number,y:number,fill:string) {
  return <g transform={'translate('+x+' '+y+')'}>
    {rect(-7,-9,14,12,silver,3)}
    {rect(-21,0,42,72,fill,8)}
    {shape('M-21 18H21V9Q21 0 12 0H-12Q-21 0-21 9Z',amber)}
    {line('M-14 25v35','#ffffff6a',4)}
    {line('M-4 9h8M0 5v8M-4 65h8')}
  </g>
}

export function rays(x:number,y:number,r:number,color=gold) {
  return <g className="pt-glint">{spin(8,x,y,line('M'+x+' '+(y-r)+'v-6',color,3.5))}</g>
}

export function lens(x:number,y:number,r:number) {
  return <g transform={'translate('+x+' '+y+') scale('+r/26+')'}>
    {dot(0,0,26,steel)}{dot(0,0,20,ink)}
    {dot(-1,-2,16,blue,'none')}{dot(0,0,9,'#263b78','none')}
    {dot(-6,-8,6,white,'none')}{dot(10,7,3.5,ice,'none')}
  </g>
}
export function camera(color:string,thermal=false) {
  return <>
    {rect(17,21,15,10,gold,3)}
    {shape('M36 30 44 16H71L78 30Z',silver)}
    {rect(6,28,100,58,color,11)}
    {rect(7,44,98,29,'#39456c',0)}
    {rect(84,34,14,6,white,2,ink,2)}
    {lens(54,56,26)}
    {thermal && <>{dot(54,56,15,red,'none')}{dot(54,56,10,amber,'none')}{dot(55,54,6,gold,'none')}</>}
  </>
}

export function magnet(color:string) {
  return <g transform="rotate(22 56 48)">
    {shape('M21 14H43V52A13 13 0 0 0 69 52V14H91V52A35 35 0 0 1 21 52Z',color)}
    {rect(21,14,22,18,white,1)}{rect(69,14,22,18,steel,1)}
    {line('M28 43V54Q30 71 45 77','#ffffff70',5)}
    <g className="pt-glint">{line('M31 7v-5M81 7v-5M48 12l5-5M64 12l-5-5',gold,3.5)}</g>
  </g>
}
