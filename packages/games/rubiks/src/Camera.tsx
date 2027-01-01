import { useEffect, useLayoutEffect, useRef } from 'react'
import { COLORS, type Size } from './cube'
import { centerRGB, detect, FRAME_SIZE, guide, mapping, type Detection, type Palette, type RGB } from './vision'

import type { CameraStatus, Lens } from './link'
type Props = {
  n: Size
  lens: Lens
  palette: Palette
  calibrate: boolean
  onStatus: (status:CameraStatus) => void
  onFacing: (lens:Lens) => void
  onFrame: (seen:Detection, rgb:RGB, now:number) => void
}
const W=FRAME_SIZE
function overlay(ctx:CanvasRenderingContext2D,n:Size,seen:Detection,calibrate:boolean) {
  ctx.clearRect(0,0,W,W)
  ctx.save()
  ctx.lineJoin='round'
  if (calibrate) {
    ctx.strokeStyle='white'; ctx.lineWidth=2
    ctx.strokeRect(W/2-9,W/2-9,18,18)
  } else {
    for (const face of seen.other ? [seen.main,seen.other] : [seen.main]) {
      const q=face?.quad ?? guide(W)
      const map=mapping(q)
      ctx.setLineDash(face ? [] : [6,3])
      ctx.beginPath()
      for (const p of q) ctx.lineTo(...p)
      ctx.closePath()
      ctx.strokeStyle='#03132488'; ctx.lineWidth=4; ctx.stroke()
      ctx.strokeStyle=face ? '#54ffcd' : '#ffffff'; ctx.lineWidth=2; ctx.stroke()
      ctx.setLineDash([])
      if (face) {
        for (let i=0;i<n*n;i++) {
          const [x,y]=map(((i%n)+0.5)/n,(Math.floor(i/n)+0.5)/n)
          ctx.beginPath(); ctx.arc(x,y,4,0,Math.PI*2)
          ctx.fillStyle=COLORS[face.cells[i]];ctx.fill()
          ctx.lineWidth=1.5;ctx.strokeStyle='#09162f';ctx.stroke()
        }
      } else {
        ctx.strokeStyle='#ffffff88'; ctx.lineWidth=1
        for (let i=1;i<n;i++) {
          ctx.beginPath()
          ctx.moveTo(...map(i/n,0)); ctx.lineTo(...map(i/n,1))
          ctx.moveTo(...map(0,i/n)); ctx.lineTo(...map(1,i/n));ctx.stroke()
        }
      }
    }
  }
  ctx.restore()
}

/** A transient square crop and a drawing overlay. No microphone,
 * MediaRecorder, file, network, storage or full-size image copy. */
export function Camera(props:Props) {
  const video=useRef<HTMLVideoElement>(null)
  const guideCanvas=useRef<HTMLCanvasElement>(null)
  const latest=useRef(props)
  useLayoutEffect(() => {latest.current=props})
  const {lens}=props
  useEffect(() => {
    const el=video.current, ink=guideCanvas.current?.getContext('2d')
    const crop=document.createElement('canvas')
    crop.width=crop.height=W
    const ctx=crop.getContext('2d',{willReadFrequently:true,alpha:false})
    if (!ctx || !el || !ink) return
    let stream:MediaStream | undefined, generation=0, pending=false, raf=0, last=0, sample=-1, fresh=0, stalled=false
    const stop=() => {
      generation++
      pending=false
      cancelAnimationFrame(raf)
      stream?.getTracks().forEach(t=>t.stop())
      stream=undefined
      el.srcObject=null
      ctx.clearRect(0,0,W,W)
      ink.clearRect(0,0,W,W)
    }
    const frame=(now:number) => {
      if (!stream) return
      raf=requestAnimationFrame(frame)
      if (now-last<84) return
      last=now
      const {videoWidth:w,videoHeight:h}=el
      const time=el.getVideoPlaybackQuality?.().totalVideoFrames || el.currentTime
      const current=latest.current
      if (!w || !h || el.readyState<2 || time===sample || !stream.active || stream.getVideoTracks()[0]?.muted) {
        if (now-fresh>400 && !stalled) {
          stalled=true
          const empty={view:{},confidence:0}
          overlay(ink,current.n,empty,false)
          current.onFrame(empty,[0,0,0],now)
        }
        return
      }
      sample=time; fresh=now; stalled=false
      const side=Math.min(w,h)
      ctx.drawImage(el,(w-side)/2,(h-side)/2,side,side,0,0,W,W)
      const data=ctx.getImageData(0,0,W,W)
      const result=detect(data,current.n,current.palette)
      overlay(ink,current.n,result,current.calibrate)
      current.onFrame(result,centerRGB(data),now)
    }
    const start=async () => {
      stop()
      if (document.hidden) return latest.current.onStatus('sleep')
      if (!navigator.mediaDevices?.getUserMedia) return latest.current.onStatus('missing')
      const id=generation
      pending=true
      latest.current.onStatus('request')
      try {
        const found=await navigator.mediaDevices.getUserMedia({audio:false,video:{
          facingMode:{ideal:lens},width:{ideal:960},height:{ideal:720},frameRate:{ideal:24},
        }})
        if (generation!==id) {found.getTracks().forEach(t=>t.stop());return}
        pending=false
        stream=found
        const facingMode=found.getVideoTracks()[0]?.getSettings?.().facingMode
        if (facingMode==='user' || facingMode==='environment') latest.current.onFacing(facingMode)
        el.srcObject=found
        await el.play()
        if (generation!==id) return
        found.getVideoTracks()[0]?.addEventListener('ended',()=>{
          if (id===generation) {stop();latest.current.onStatus('busy')}
        },{once:true})
        sample=-1; stalled=false; fresh=performance.now()
        latest.current.onStatus('live')
        raf=requestAnimationFrame(frame)
      } catch (e) {
        if (generation!==id) return
        stop()
        const why=(e as DOMException).name
        latest.current.onStatus(why==='NotAllowedError' || why==='SecurityError' ? 'blocked' : why==='NotFoundError' ? 'missing' : 'busy')
      }
    }
    const hide=() => { stop(); latest.current.onStatus('sleep') }
    const resume=() => { if (!stream && !pending) void start() }
    document.addEventListener('visibilitychange',start)
    window.addEventListener('pagehide',hide)
    window.addEventListener('pageshow',resume)
    // Do not request permission from a mount already cleaned up by
    // React's strict-mode probe or an immediate back navigation.
    queueMicrotask(()=>{ if (generation===0) void start() })
    return () => {
      document.removeEventListener('visibilitychange',start)
      window.removeEventListener('pagehide',hide)
      window.removeEventListener('pageshow',resume)
      stop()
    }
  },[lens])
  return <div className="rk-optics">
    <video ref={video} autoPlay playsInline muted aria-label="Cube camera"/>
    <canvas ref={guideCanvas} width={W} height={W} aria-hidden="true"/>
  </div>
}
