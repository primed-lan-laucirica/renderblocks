import { useRef, useState, type PointerEvent } from 'react'
import { pop, wake } from '@renderblocks/sneeze/sound'
import { parcels } from './blocks'
import { Back, Volume } from './Explorer'
import { Stage, type Flight } from './Stage'
import { asPower, brief, canonical, fmt, groupsFor, key, neighbor, primes, product, transfer,
  type Groups, type Piece, type Shape } from './math'

const axes=['Height','Depth','Width']
type Props={
  initial:Shape;all:Shape[];audio:boolean;toggle:()=>void;close:()=>void
  update:(d:Shape)=>void;speak:(d:readonly number[])=>void
}
type Drag={id:number;x:number;y:number;piece:Piece;moved:boolean}
type Ghost={x:number;y:number;target:number}

function direction(i:number) {
  return <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <path transform={'rotate('+[90,-45,0][i]+' 12 12)'} d="M2 12h20M7 7l-5 5 5 5m10-10 5 5-5 5" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5"/>
  </svg>
}

function hit(e:PointerEvent) {
  const slot=document.elementFromPoint(e.clientX,e.clientY)?.closest<HTMLElement>('.dc-bin')
  return slot?Number(slot.dataset.bin):-1
}

export function Workshop({initial,all,audio,toggle,close,update,speak}:Props) {
  const [groups,set]=useState(()=>groupsFor(initial))
  const [past,remember]=useState<Groups[]>([])
  const [flight,run]=useState<Flight|null>(null)
  const [piece,select]=useState<Piece|null>(null)
  const [ghost,carry]=useState<Ghost|null>(null)
  const drag=useRef<Drag|null>(null)
  const n=product(groups),base=asPower(n)
  const bins=groups.map(primes)
  const held=piece?bins[piece.bin][piece.at]:0
  const preview=piece&&ghost&&ghost.target>=0&&ghost.target!==piece.bin?transfer(groups,piece,ghost.target):null
  const shape=canonical(groups)
  const bundle=n/parcels(groups,groups).count
  const next=neighbor(all,shape,1)

  function clear() {
    select(null);carry(null);drag.current=null
  }
  function change(to:Groups,how:'move'|'undo'|'sneeze',target?:number) {
    clear()
    if(key(to)===key(groups)) return
    if(audio) {
      wake()
      if(how!=='sneeze') {
        pop(.62)
        if(target!==undefined) speak([to[target]])
      }
    }
    remember(how==='undo'?past.slice(0,-1):[...past.slice(-63),groups])
    set(to)
    update(canonical(to))
    run({from:groups,to,dir:how==='undo'?-1:1,manual:how!=='sneeze',fast:false})
  }
  function step() {
    if(next&&!flight) change(groupsFor(next),'sneeze')
  }
  function undo() {
    const to=past.at(-1)
    if(to) change(to,'undo')
  }
  function place(from:Piece,to:number) {
    change(transfer(groups,from,to),'move',to)
  }
  function tap(bin:number,at?:number) {
    if(piece&&piece.bin!==bin) return place(piece,bin)
    if(at===undefined||piece?.at===at) {clear();return}
    select({bin,at})
    if(audio) {wake();pop(.34)}
  }
  function down(e:PointerEvent<HTMLButtonElement>,which:Piece) {
    if(!e.isPrimary||e.button!==0||drag.current) return
    e.currentTarget.setPointerCapture(e.pointerId)
    drag.current={id:e.pointerId,x:e.clientX,y:e.clientY,moved:false,piece:which}
  }
  function move(e:PointerEvent<HTMLButtonElement>) {
    const a=drag.current
    if(!a||a.id!==e.pointerId) return
    if(!a.moved&&Math.hypot(e.clientX-a.x,e.clientY-a.y)<7) return
    if(!a.moved) {a.moved=true;select(a.piece)}
    carry({x:e.clientX,y:e.clientY,target:hit(e)})
  }
  function up(e:PointerEvent<HTMLButtonElement>) {
    const a=drag.current
    if(!a||a.id!==e.pointerId) return
    drag.current=null
    if(a.moved) place(a.piece,hit(e))
    else tap(a.piece.bin,a.piece.at)
  }
  function cancel(e:PointerEvent) {
    if(drag.current?.id===e.pointerId) clear()
  }

  return <main className="dc dc-play dc-work" data-n={n} data-groups={key(groups)} data-big={n>=1000} data-long-prime={held>=10000} data-form={key(shape)}>
    <header className="dc-bar">
      <Back label={fmt(n)} go={close}/>
      <button className="dc-equation" data-long={n>=10000} onClick={()=>speak(groups)} aria-label="Hear the groups">
        <span className="dc-value"><strong>{fmt(n)}</strong>{base&&<small>{base}</small>}</span>
        <b>=</b>
        {groups.map((v,i)=><span className="dc-work-term" key={i}>
          {i>0&&<b>×</b>}<strong>{fmt(v)}</strong>
        </span>)}
      </button>
      <Volume on={audio} toggle={toggle}/>
    </header>
    <section className="dc-sky">
      <Stage shape={groups} all={all} count={groups[0]} flight={flight} solo audio={audio} advance={step}
        done={()=>{run(null);if(!flight?.manual) speak(shape)}}/>
      <div className="dc-corner dc-forms">
        <button onClick={undo} disabled={!past.length} aria-label="Undo">
          <svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M3 9h11a7 7 0 0 1 0 14H8M9 3 3 9l6 6" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round"/></svg>
          Undo
        </button>
        {bundle>1&&<button className="dc-unit" aria-label={'Hear bundle size '+bundle} onClick={()=>speak([bundle])}>
          <i aria-hidden="true"/> = {fmt(bundle)}
        </button>}
      </div>
      <div className="dc-corner dc-layer">
        <button className="dc-auto" onClick={step} disabled={!!flight} aria-label="Sneeze">Sneeze!</button>
      </div>
      <button className="dc-caption" aria-label="Hear multiplication" onClick={()=>speak(shape)}>
        {preview?<><b>→</b> {preview.map(fmt).join(' × ')}</>:piece?<><b>{fmt(held)}</b> → ?</>:brief(shape)}
      </button>
    </section>
    <section className="dc-trays" aria-label="Move prime factors" data-held={!!piece}>
      {bins.map((parts,i)=>{
        const source=piece?.bin===i
        const amount=piece?(source?groups[i]/held:groups[i]*held):groups[i]
        const rows=parts.length>5?2:1
        const cols=Math.ceil(parts.length/rows)
        const lines=Array.from({length:rows},(_,r)=>parts.slice(r*cols,(r+1)*cols))
        const width=Math.max(1,...lines.map(row=>row.reduce((w,p)=>w+2.44+.68*(String(p).length-1),-.64)))
        return <div className="dc-bin" data-bin={i} key={i} data-value={groups[i]}
          data-source={source} data-over={!!ghost&&ghost.target===i&&!source}>
          <button className="dc-drop" aria-label={piece&&!source?'Move to group '+(i+1):axes[i]+' '+groups[i]}
            onClick={()=>piece?tap(i):speak([groups[i]])}>
            <span className="dc-bin-title">
              {direction(i)} <strong>{fmt(groups[i])}</strong>
              {piece&&<small>{source?'÷':'×'} {fmt(held)} = <b>{fmt(amount)}</b></small>}
            </span>
            {parts.length===0&&<span className="dc-empty" aria-hidden="true"><i/> <i/> <i/></span>}
          </button>
          {parts.length>0&&<div className="dc-pieces">
            {lines.map((row,r)=><div className="dc-piece-row" key={r} style={{fontSize:'min(44px, '+(96/width)+'cqw, '+(53/rows)+'cqh)'}}>
              {row.map((p,j)=>{
                const at=r*cols+j
                return <div key={at} className="dc-piece-slot">
                  {at>0&&<span>×</span>}
                  <button aria-label={'Move '+p+' from group '+(i+1)} aria-pressed={source&&piece?.at===at}
                    onPointerDown={e=>down(e,{bin:i,at})} onPointerMove={move} onPointerUp={up}
                    onPointerCancel={cancel} onLostPointerCapture={cancel}
                    onClick={e=>{if(e.detail===0) tap(i,at)}}>{p}</button>
                </div>
              })}
            </div>)}
          </div>}
        </div>
      })}
    </section>
    {ghost&&<span className="dc-floating" aria-hidden="true" style={{left:ghost.x,top:ghost.y}}>{held}</span>}
  </main>
}
