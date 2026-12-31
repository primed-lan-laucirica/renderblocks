import { useEffect, useEffectEvent, useLayoutEffect, useRef, type PointerEvent } from 'react'
import { burst, choo, pop, sniff, thud, windup } from '@renderblocks/sneeze/sound'
import { smooth } from '@renderblocks/scene/ease'
import { camera, drawBlocks, thumbnail, type Camera } from './blocks'
import { neighbor, product, type Shape } from './math'

type G=CanvasRenderingContext2D
const clamp=(x:number)=>Math.max(0,Math.min(x,1))
const blend=(a:number,b:number,t:number)=>a+(b-a)*t
const tau=Math.PI*2

function resolution(canvas:HTMLCanvasElement) {
  const w=canvas.clientWidth,h=canvas.clientHeight
  const dpi=Math.min(2,window.devicePixelRatio||1)
  if(!w||!h) return
  canvas.width=Math.round(w*dpi);canvas.height=Math.round(h*dpi)
  const g=canvas.getContext('2d')
  if(!g) return
  g.setTransform(dpi,0,0,dpi,0,0)
  return {g,w,h}
}

export function Model({shape}:{shape:Shape}) {
  const ref=useRef<HTMLCanvasElement>(null)
  useLayoutEffect(()=>{
    const c=ref.current!
    function draw() {
      const b=resolution(c)
      if(b) thumbnail(b.g,shape,b.w,b.h)
    }
    const watch=new ResizeObserver(draw)
    watch.observe(c)
    return ()=>watch.disconnect()
  },[shape])
  return <canvas ref={ref} className="dc-model" aria-hidden="true"/>
}

function ellipse(g:G,x:number,y:number,w:number,h:number,fill:string) {
  g.beginPath();g.ellipse(x,y,w,h,0,0,tau);g.fillStyle=fill;g.fill()
}
function stand(g:G,x:number,y:number,width:number,h:number,active:number) {
  const rx=width/2,ry=Math.min(h*.053,width*.095),t=h*.022
  ellipse(g,x,y+t,rx,ry,'#071031')
  ellipse(g,x,y+t*.45,rx*.989,ry,active>.5?'#42d7e2':'#5264a6')
  ellipse(g,x,y,rx,ry,'#2b5083')
  ellipse(g,x,y,rx*.97,ry*.94,'#101d43')
  g.lineWidth=Math.min(3,width*.012)
  g.strokeStyle=active>.5?'#70f6f1':'#6787cb';g.stroke()
  g.beginPath()
  g.ellipse(x,y,rx*.8,ry*.74,0,0,tau)
  g.strokeStyle='#97bdf33b';g.lineWidth=1;g.stroke()
}
function world(g:G,w:number,h:number,where:number,t:number) {
  g.clearRect(0,0,w,h)
  // A slow parallax field behind a more rapidly moving foreground.
  for(let i=0;i<68;i++) {
    const x=((i*.618+(i%6)*.013-where*(.011+.002*(i%4)))%1+1)%1*w
    const y=(i*i*.0497+.102)% .89*h
    const r=.72+.32*(i%4)
    g.globalAlpha=.54+.3*Math.cos(t+i)
    ellipse(g,x,y,r,r,'#c8eeff')
    if(i%13===1) {
      g.fillStyle='#cefbff';g.fillRect(x-.7,y-r*3,1.4,r*6);g.fillRect(x-r*3,y-.7,r*6,1.4)
    }
  }
  g.globalAlpha=1
  for(let k=0;k<3;k++) {
    g.beginPath();g.moveTo(-1,h)
    for(let i=-1;i<=48;i++) {
      const a=i/46+where*(k+1)*.082
      const y=.78+.059*k+.053*Math.sin(a*17+k)+.033*Math.sin(29*a)+.015*Math.cos(75*a+k)
      g.lineTo(i*w/46,y*h)
    }
    g.lineTo(w+1,h);g.fillStyle=['#243c7c','#162b62','#0e1e47'][k];g.fill()
  }
}

export type Flight={dir:1|-1;from:Shape;to:Shape;fast:boolean;manual?:boolean}
type Props={all:Shape[];shape:Shape;count:number;flight:Flight|null;audio:boolean;advance:()=>void;done:()=>void;solo?:boolean}
const baseAngle=(from:Camera,to:Camera,t:number)=>({
  yaw:blend(from.yaw,to.yaw,t),tilt:blend(from.tilt,to.tilt,t),
})

export function Stage({all,shape,count,flight,audio,advance,done,solo}:Props) {
  const ref=useRef<HTMLCanvasElement>(null)
  const touch=useRef({id:-1,x:0,y:0,moved:false})
  const angle=useRef(camera(shape))
  const worldPos=useRef(0)
  const free=useRef({side:0,top:0,bottom:0})
  const lastSize=useRef<ReturnType<typeof resolution>>(undefined)
  const redraw=useRef<(()=>void)|null>(null)
  const spread=useRef(count>0&&count<shape[0]?1:0)
  const draw=useEffectEvent((time:number,fraction:number,inhale:number,landing:number,view:Camera,reduce:boolean)=>{
    const size=lastSize.current
    if(!size) return
    const {g,w,h}=size
    const t=reduce?0:time/1000
    const direction=flight?.manual?0:flight?.dir??0
    const start=flight?.from??shape, end=flight?.to??shape
    const mid=w*.5
    const move=smooth(fraction)
    const follow=smooth((fraction-.14)/.86)
    const z=worldPos.current+direction*follow
    world(g,w,h,z,t)
    const wide=w/h>1.38
    const spacing=w*(wide?.393:.6)
    // Keep the model clear of controls on short, near-square displays.
    const space=free.current
    const sideGap=Math.max(w*.35,w-2*space.side)
    const baseW=Math.min(w*(wide?.48:.83),h*1.3,wide?sideGap:w)
    const ceiling=mid-baseW/2+.5<space.side?space.top:0
    const y=Math.min(h*.88,h-space.bottom)
    const baseH=Math.max(1,Math.min(h*.748,w*1.11,(y-ceiling)/1.045))
    const targetSplit=!flight&&count>0&&count<shape[0]?1:0
    spread.current=reduce?targetSplit:blend(spread.current,targetSplit,.27)
    if(Math.abs(spread.current-targetSplit)<.004) spread.current=targetSplit
    const arc=Math.sin(Math.PI*fraction)

    for(let i=-2;i<=2;i++) {
      const pos=i-direction*follow
      const x=mid+pos*spacing
      if(Math.abs(x-mid)>w*.79) continue
      const active=Math.max(0,1-Math.abs(pos))
      const scale=.38+.62*active
      if((solo||all.length===1) && i!==0) continue
      g.globalAlpha=.46+.54*active
      stand(g,x,y,baseW*.86*scale,h*scale,active)
      if(wide && !flight && Math.abs(i)===1) {
        const other=neighbor(all,start,i as 1|-1)
        if(other) {
          g.save();g.translate(x-w*.078,y-h*.246)
          thumbnail(g,other,w*.156,h*.219)
          g.restore()
        }
      }
      g.globalAlpha=1
    }

    const x=mid+direction*(move-follow)*spacing
    const cy=y-baseH*.52+inhale*h*.045-arc*h*.083-landing*h*.025
    const tilt=angle.current
    const now=flight?baseAngle(view,camera(end),move):tilt
    const at={yaw:now.yaw+direction*arc*.39,tilt:now.tilt}
    const zoom=1-arc*.23
    g.save()
    g.translate(x,cy)
    g.rotate(-direction*.072*arc)
    g.scale(1+.05*inhale,1-.13*inhale)
    drawBlocks(g,{from:start,to:end,turn:at,w:baseW*zoom,h:baseH*zoom,atX:0,atY:0,
      t:flight?move:1,selected:flight?end[0]:count,split:spread.current})
    g.restore()
    if(arc>.001||landing>0) {
      const a=Math.max(arc,landing)
      for(let i=0;i<28;i++) {
        const r=(.28+(i%6)*.034)*Math.min(w,h)
        const u=tau*i/28+.48*move
        const px=x+Math.cos(u)*r,py=cy+Math.sin(u)*r*.78
        const delta=(.9+i%3)*a
        g.fillStyle=i%2?'#ffe184':'#75f4ff'
        g.fillRect(px-delta,py-delta,delta*2,delta*2)
      }
    }
    return spread.current!==targetSplit
  })
  // Draw during layout so even a cold Android WebView has a model before
  // the first animation frame and before the audio bank finishes loading.
  const firstFrame=useEffectEvent(()=>{
    draw(performance.now(),flight?0:1,0,0,angle.current,window.matchMedia('(prefers-reduced-motion: reduce)').matches)
  })
  useLayoutEffect(()=>{
    const c=ref.current!
    const sky=c.parentElement!.parentElement!
    const corners=Array.from(sky.querySelectorAll<HTMLElement>('.dc-corner'))
    const caption=sky.querySelector<HTMLElement>('.dc-caption')!
    const size=()=>{
      const change=lastSize.current?.w!==c.clientWidth||lastSize.current?.h!==c.clientHeight
      if(change) lastSize.current=resolution(c)
      free.current={
        side:Math.max(...corners.map(p=>p.offsetWidth))+.02*c.clientWidth+5,
        top:Math.max(...corners.map(p=>p.offsetTop+p.offsetHeight))+4,
        bottom:c.clientHeight-caption.offsetTop+1,
      }
      if(change) firstFrame()
      redraw.current?.()
    }
    size()
    const watch=new ResizeObserver(size)
    for(const node of [c,caption,...corners]) watch.observe(node)
    return ()=>watch.disconnect()
  },[])
  useLayoutEffect(()=>{redraw.current?.()},[count,shape])

  const prep=useEffectEvent((f:Flight)=>{
    if(audio) (f.dir>0?windup:sniff)(BigInt(product(f.from)))
  })
  const launch=useEffectEvent((f:Flight)=>audio?choo(BigInt(product(f.from)))*1000:230)
  const whoosh=useEffectEvent(()=>{if(audio) burst()})
  const complete=useEffectEvent((f:Flight)=>{
    if(audio && !f.manual) {thud(.65,.4);pop(.52)}
    angle.current=camera(f.to)
    if(!f.manual) worldPos.current+=f.dir
    done()
  })
  useEffect(()=>{
    const media=window.matchMedia('(prefers-reduced-motion: reduce)')
    const start=performance.now()
    const from=angle.current
    let handle=0,started=false,flew=false,finished=false
    const wind=flight?.fast?125:350
    let release=flight?.manual?0:flight?.dir===1?-1:95
    // Once the blocks settle, let the canvas sleep until a gesture or
    // resize asks for another frame. No idle loop on a child's device.
    function repaint() {
      if(!handle&&!finished&&!document.hidden) handle=requestAnimationFrame(tick)
    }
    function tick(now:number) {
      handle=0
      if(document.hidden||finished) return
      if(flight) {
        const dt=now-start
        if(!started && !media.matches && !flight.manual) {prep(flight);started=true}
        if(release<0&&dt>=wind) release=dt+launch(flight)
        const travel=flight.manual?315:flight.fast?520:790
        const progress=release<0?0:clamp((dt-release)/travel)
        const land=clamp((dt-release-travel)/(flight.manual?65:165))
        if(progress>0&&!flew&&!flight.manual&&flight.dir>0) {whoosh();flew=true}
        if(media.matches||land>=1) {finished=true;complete(flight);return}
        const squash=progress===0&&!flight.manual?Math.sin(Math.PI*.85*clamp(dt/(release<0?wind+230:release))):0
        draw(now,progress,squash,Math.sin(land*Math.PI),from,false)
        repaint()
      } else if(draw(now,1,0,0,from,media.matches)) repaint()
    }
    redraw.current=repaint
    media.addEventListener('change',repaint)
    document.addEventListener('visibilitychange',repaint)
    repaint()
    return ()=>{
      redraw.current=null
      cancelAnimationFrame(handle)
      media.removeEventListener('change',repaint)
      document.removeEventListener('visibilitychange',repaint)
    }
  },[flight])

  function press(e:PointerEvent<HTMLButtonElement>) {
    if(!e.isPrimary||flight) return
    e.currentTarget.setPointerCapture(e.pointerId)
    touch.current={id:e.pointerId,x:e.clientX,y:e.clientY,moved:false}
  }
  function drag(e:PointerEvent<HTMLButtonElement>) {
    const a=touch.current
    if(flight||e.pointerId!==a.id) return
    const dx=e.clientX-a.x,dy=e.clientY-a.y
    if(!a.moved && Math.hypot(dx,dy)<7) return
    const v=angle.current
    angle.current={yaw:v.yaw+dx*.013,tilt:Math.min(1.48,Math.max(-1.48,v.tilt+dy*.013))}
    touch.current={id:e.pointerId,x:e.clientX,y:e.clientY,moved:true}
    redraw.current?.()
  }
  return <button className="dc-stage" aria-label="Turn blocks or sneeze" data-motion={flight?'flying':'rest'}
    onPointerDown={press} onPointerMove={drag} onLostPointerCapture={()=>{touch.current.id=-1}}
    onClick={e=>{if(e.detail===0||!touch.current.moved) advance()}}>
    <canvas ref={ref} aria-hidden="true"/>
  </button>
}
