import { useEffect, useRef, type CSSProperties } from 'react'
import { COLORS, COLOR_NAMES, FACES, faceRotation, grid, type Face, type Size } from './cube'
import { cameraMessage, type CameraStatus } from './link'
import { Btn, Icon } from './Icons'
import { captured, counts, faceTitle, nextFace, order, replaceFace, scanPose } from './scan'
import { drawCube, VIEW } from './render'
import type { Palette, RGB } from './vision'

export interface Scan {
  draft:string
  face:Face
  paint:Face
  manual:boolean
  auto:boolean
  tune:boolean
  issue?:string
}

export function Squares({cells,n,paint}: {cells:string; n:Size; paint?:(i:number)=>void}) {
  return <span className="rk-grid" style={{'--side':n} as CSSProperties}>{[...cells].map((c,i)=>{
    const style={backgroundColor:COLORS[c]}
    return paint ? <button key={i} style={style} aria-label={'Sticker '+(i+1)+' '+COLOR_NAMES[c]} onClick={()=>paint(i)}/> :
      <i key={i} style={style}/>
  })}</span>
}

const guidance:Record<Face,string> = {
  F:'Hold one side in the frame',
  R:'Keep the top up. Turn left ¼',
  B:'Same way, one more ¼',
  L:'Same way, one more ¼',
  U:'Front again, then tip the top toward the camera',
  D:'Front again, then tip the bottom toward the camera',
}

/** A tiny looping cube models exactly the regrip for the next capture.
 * The unscanned face is bright, the previously captured faces are real. */
function GuideCube({scan,n}:{scan:Scan; n:Size}) {
  const el=useRef<HTMLCanvasElement>(null)
  const {draft,face}=scan
  useEffect(()=>{
    const ctx=el.current?.getContext('2d')
    if (!ctx) return
    const i=order.indexOf(face), start=performance.now()
    const fromPose=scanPose[i===0 || i>=4 ? 'F' : order[i-1]]
    const state=replaceFace(draft,n,face,'D'.repeat(n*n))
    let raf=0
    const loop=(now:number)=>{
      const f=Math.min(1,Math.max(0,(((now-start)%2450)-480)/1150))
      drawCube(ctx,184,184,{n,state,pose:scanPose[face],fromPose,grip:f*f*(3-2*f),
        view:{...VIEW,yaw:-0.32,pitch:0.24},compact:true})
      if(i) raf=requestAnimationFrame(loop)
    }
    loop(start)
    return ()=>cancelAnimationFrame(raf)
  },[n,draft,face])
  return <canvas className="rk-guide" width="184" height="184" ref={el} aria-hidden="true"/>
}

interface ScanProps {
  scan:Scan
  n:Size
  guide:string
  status:CameraStatus
  cells:string
  sample:RGB
  palette:Palette
  setPalette:(p:Palette)=>void
  onEdit:(scan:Scan)=>void
  onCapture:()=>void
  onSolve:()=>void
  onClear:()=>void
  onRetry:()=>void
  onMatch:()=>void
}

export function Scanner({scan,n,status,cells,guide,sample,palette,setPalette,onEdit,onCapture,onSolve,onClear,onRetry,onMatch}:ScanProps) {
  const {draft,face,manual,paint,auto,tune,issue}=scan
  const got=captured(draft,n), count=counts(draft)
  const current=grid(draft,n,face)
  const live=status==='live'
  const edit=(part:Partial<Scan>)=>onEdit({...scan,...part})
  const replace=(s:string)=>edit({draft:replaceFace(draft,n,face,s),issue:undefined})
  const setPaint=(color:Face)=>{
    if (tune) setPalette({...palette,[color]:sample})
    else edit({paint:color})
  }
  const swatches=<div className="rk-swatches">{FACES.map((c,i)=>
    <button key={c} className={count[i]>n*n && !tune ? 'over' : ''} aria-label={COLOR_NAMES[c]}
      aria-pressed={tune ? !!palette[c] : paint===c} onClick={()=>setPaint(c)}
      disabled={tune && (!live || Math.max(...sample)<46)}>
      <span style={{backgroundColor:COLORS[c]}}/>{tune ? palette[c] && <Icon name="check" size={16}/> : <b>{count[i]}/{n*n}</b>}
    </button>)}</div>
  const next=nextFace(draft,n,face)
  return <section className={'rk-scan'+(manual?' manual':'')} aria-label="Six-face scan">
    {manual && <div className="rk-paintbox">
      <Squares n={n} cells={current} paint={i=>replace(current.slice(0,i)+paint+current.slice(i+1))}/>
      <div className="rk-row">
        <Btn label="Fill face" icon="palette" onClick={()=>replace(paint.repeat(n*n))}>Fill</Btn>
        <Btn label="Rotate face" icon="clockwise" onClick={()=>replace(faceRotation(current,n))}>90°</Btn>
      </div>
    </div>}
    <div className="rk-scan-panel">
      <div className="rk-scan-head">
        <strong>{tune?'Match colors':faceTitle[face]}</strong><b>{got.length} / 6</b>
        <Btn icon="restart" label="Clear scan" onClick={onClear}/>
      </div>
      <div className="rk-faces">{order.map(f=>
        <button key={f} aria-label={faceTitle[f]} aria-pressed={f===face} onClick={()=>edit({face:f,auto:false,tune:false})}>
          <Squares cells={grid(draft,n,f)} n={n}/>
          <span>{f}{got.includes(f) && <Icon name="check" size={14}/>}</span>
        </button>)}</div>
      {tune ? <>
        <p className="rk-instruction"><i style={{background:'rgb('+sample.join(',')+')'}}/>Center one sticker. Tap its color.</p>
        {swatches}
        <div className="rk-row">
          <Btn label="Reset colors" icon="restart" onClick={()=>setPalette({})}>Reset</Btn>
          <Btn label="Done matching colors" className="accent" icon="check" onClick={()=>edit({tune:false})}>Done</Btn>
        </div>
      </> : <>
        {manual ? swatches :
          <div className="rk-scan-guide">
            <GuideCube n={n} scan={scan}/>
            <span>{live?guide || guidance[face]:cameraMessage[status]}</span>
            {cells && live && <Squares n={n} cells={cells}/>}
          </div>}
        {issue && <div role="alert" className="rk-warning"><Icon name="warn" size={18}/>{issue}</div>}
        <div className="rk-row">
          <Btn label={manual?'Use camera':'Edit stickers'} icon={manual?'camera':'edit'}
            onClick={()=>edit({manual:!manual,auto:false})}>{manual?'Camera':'Edit'}</Btn>
          {manual ? next && <Btn label="Next face" icon="right" className="accent" onClick={()=>edit({face:next})}
            disabled={current.includes('?')}>Next</Btn> : <>
            {live ? <>
              <Btn label="Match colors" icon="palette" onClick={()=>edit({tune:true})}/>
              <button className="rk-btn" aria-pressed={auto} onClick={()=>edit({auto:!auto})}>Auto</button>
              <Btn label="Capture face" className="accent" icon="camera" disabled={!cells} onClick={onCapture}>Take</Btn>
            </> : <Btn label="Retry camera" icon="restart" onClick={onRetry}>Retry</Btn>}
          </>}
          {got.length===6 && <Btn label="Solve scan" icon="check" className="accent" onClick={onSolve}>Solve</Btn>}
        </div>
        {!manual && !got.length && live && <button className="rk-text" onClick={onMatch}><Icon name="target" size={18}/>My cube already matches the teacher</button>}
        {!manual && <span className="rk-privacy"><Icon name="shield" size={16}/>On this device · No recording</span>}
      </>}
    </div>
  </section>
}
