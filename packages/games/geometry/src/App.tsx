import { useEffect, useRef, useState } from 'react'
import { NumberReader, reading, type GameProps } from '@renderblocks/kernel'
import { Dot, Line, Rocket, Sector } from './Board'
import { Angle, Length, Triangle } from './Turns'
import { angles, lengths, triangles, shapes } from './math'
import { Polygon, Shapes } from './Shapes'
import { Foundations, Rule } from './Foundations'
import { rules } from './rules'
import { Sequences, SequencePlay } from './SequencePlay'
import { activities, initial } from './sequences'
import './geometry.css'

const rooms = ['Angle','Length','Triangle','Shapes','Foundations','Sequences'] as const
type Room = typeof rooms[number] | 'Explorer' | 'Polygon' | 'Rule' | 'Sequence'
const stages = { Angle: angles, Triangle: triangles, Length: lengths, Polygon: shapes, Rule: rules,
  Sequences: [], Sequence: activities, Explorer: [], Shapes: [], Foundations: [] }

function Illustration({ name }: { name: Room }) {
  const start={x:47,y:105}
  return <svg viewBox="0 0 210 136" fill="none" strokeWidth="5" strokeLinejoin="round" strokeLinecap="round" aria-hidden="true">
    {name==='Angle' && <>
      <Sector p={start} angle={46} r={79}/>
      <Line a={start} b={{x:175,y:105}}/><Line a={start} b={{x:127,y:22}} color="#ffb25a" width={6}/>
      <Dot p={start}/><g transform="translate(130 22) rotate(-46)"><Rocket/></g>
    </>}
    {name==='Length' && <>
      <path d="M25 82H185V112H25Z" stroke="#8ad7ff" fill="#258bce55" strokeWidth="3"/>
      {Array.from({length:9},(_,i) => <path key={i} d={'M'+(25+i*20)+' 82v'+(i%2?9:16)} stroke="#b4e4ff" strokeWidth="3"/>)}
      <path d="M25 53H145" stroke="#ffba55" strokeDasharray="15 5"/>
      <Dot p={{x:25,y:53}}/><Dot p={{x:145,y:53}} hot/>
    </>}
    {name==='Triangle' && <>
      <path d="M43 112V22L172 112Z" fill="#3d86f644" stroke="#bde2ff"/>
      <path d="M43 93h19v19" stroke="#71ffcc"/>
      <Sector p={{x:172,y:112}} r={46} angle={35} from={145} color="#ffd56d"/>
      <Dot p={{x:43,y:22}} hot/>
    </>}
    {name==='Shapes' && <>
      <path d="M41 31H119V109H41Z" stroke="#70e7ff" fill="#3296ee80"/>
      <path d="M137 24L181 57L164 110H110L93 57Z" stroke="#ffe58a" fill="#ffa3418c"/>
    </>}
    {name==='Sequences' && <>
      <path d="M14 93L37 50L60 93Z" stroke="#8addff" fill="#4696ed55"/>
      <path d="M76 93V43H126V93Z" stroke="#79ffcd" fill="#30d7a944"/>
      <path d="M167 35L198 58L186 93H148L136 58Z" stroke="#ffcf74" fill="#ffab4155"/>
    </>}
    {name==='Foundations' && <>
      <circle cx="105" cy="80" r="44" stroke="#69ffdb" strokeDasharray="4 8" strokeWidth="3"/>
      <path d="M61 106L105 25L149 106" stroke="#ffbd67" strokeWidth="10"/>
      <path d="M78 75H132M105 13V31" stroke="#b2deff"/>
      <Dot p={{x:105,y:25}}/>
    </>}
  </svg>
}

function Explorer({ open }: { open: (name:Room)=>void }) {
  return <div className="geo-explore">
    <div className="geo-banner">
      <svg viewBox="0 0 640 135" aria-hidden="true">
        <defs>
          <linearGradient id="geo-planet" x2=".3" y2="1"><stop stopColor="#ffda87"/><stop offset=".48" stopColor="#fe955d"/><stop offset="1" stopColor="#cf5169"/></linearGradient>
          <clipPath id="geo-ball"><circle r="50"/></clipPath>
        </defs>
        <g transform="translate(500 68) rotate(-18)">
          <ellipse rx="100" ry="19" fill="none" stroke="#feb660" strokeWidth="8"/>
          <circle r="50" fill="url(#geo-planet)"/>
          <path d="M-60 -23H25M-60 -8H63M-34 30H56" stroke="#9a3445" strokeOpacity=".25" strokeWidth="9" clipPath="url(#geo-ball)"/>
          <path d="M-100 0a100 19 0 0 0 200 0" fill="none" stroke="#ffe6a3" strokeWidth="8"/>
        </g>
        <path d="M18 114 Q232 133 328 53" stroke="#79e2ff" strokeWidth="2.5" strokeDasharray="5 9" fill="none"/>
        <g transform="translate(341 40) rotate(-38) scale(1.55)"><Rocket/></g>
      </svg>
      <h1>Geometry</h1>
    </div>
    <div className="geo-cards">{rooms.map((room,i) =>
      <button key={room} aria-label={room} onClick={() => open(room)}><span>0{i+1}</span>
        <Illustration name={room}/><b>{room}</b>
      </button>)}</div>
  </div>
}

export default function App({ services }: GameProps) {
  const [room, setRoom] = useState<Room>('Explorer')
  const [sequences, setSequences] = useState(() => activities.map(({id})=>initial(id)))
  const [stage, setStage] = useState(0)
  const [sound, enable] = useState(() => services.storage.get('sound')!=='off')
  const player = useRef<{ctx:AudioContext, reader:NumberReader} | null>(null)
  const solved = useRef(false)
  const total = stages[room].length
  function open(next:Room, index=0) {
    player.current?.reader.stop()
    solved.current=false
    setRoom(next)
    setStage(index)
  }
  function back() {
    if (room==='Explorer') return false
    open(room==='Sequence'?'Sequences':room==='Polygon'?'Shapes':room==='Rule'?'Foundations':'Explorer')
    return true
  }
  useEffect(() => services.onBack(back))
  useEffect(() => () => {
    const audio = player.current
    if (audio) {
      audio.reader.close()
      void audio.ctx.close()
      player.current=null
    }
  },[])
  function speak(n:number) {
    if (!sound) return
    if (!player.current) {
      const ctx=new AudioContext()
      player.current={ctx,reader:new NumberReader(ctx)}
    }
    const {ctx,reader}=player.current
    void ctx.resume()
    reader.speak(reading(n,0,reader.voice))
  }
  function solve() {
    if (solved.current) return
    solved.current=true
    services.progress.record({concept:room==='Length'?'2.MD.A.1':room==='Angle'?'4.MD.C.6':'8.G.A.5',
      item:room+' '+stages[room][stage], how:'explore'})
    if (room==='Angle') speak(angles[stage])
    if (room==='Length') speak(lengths[stage])
    if (room==='Polygon') speak(((Number(shapes[stage]) || 4)-2)*180)
  }
  const next = () => stage+1<total ? open(room,stage+1) : open(room==='Angle'?'Length':
    room==='Length'?'Triangle':room==='Triangle'?'Shapes':room==='Sequence'?'Sequences':room==='Polygon'?'Shapes':'Explorer')
  const props={stage, next, solve, speak}
  return <main className="geo">
    <header>
      <button aria-label="Back" onClick={() => {if (!back()) services.exitToHome()}}>←</button>
      <h1>{room==='Sequence'?activities[stage].name:room==='Polygon'?'Shapes':room==='Rule'?'Foundations':room}</h1>
      {total>0 && <div className="geo-row">
        <button disabled={!stage} aria-label="Previous stage" onClick={() => open(room,stage-1)}>‹</button>
        <span>{stage+1} / {total}</span>
        <button aria-label="Next stage" onClick={next}>›</button>
      </div>}
      <button aria-label="Sound" aria-pressed={sound} onClick={() => {
        enable(!sound)
        services.storage.set('sound',sound?'off':'on')
        player.current?.reader.stop()
      }}>
        <svg width="23" height="23" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2" fill="none">
          <path d="M3 9H7L13 4V20L7 15H3Z" fill="currentColor"/>
          <path d={sound?'M16 8Q20 12 16 16M19 4Q26 12 19 20':'M16 9L22 15M16 15L22 9'}/>
        </svg>
      </button>
    </header>
    <div key={room+stage} className="geo-body">
      {room==='Explorer' && <Explorer open={open}/>}
      {room==='Sequences' && <Sequences pick={i=>open('Sequence',i)}/>}
      {room==='Sequence' && <SequencePlay index={stage} state={sequences[stage]} sound={sound}
        update={change=>setSequences(old=>old.map((item,i)=>i===stage ? {...item,...change} : item))}/>}
      {room==='Angle' && <Angle {...props}/>}
      {room==='Length' && <Length {...props}/>}
      {room==='Triangle' && <Triangle {...props}/>}
      {room==='Shapes' && <Shapes pick={shape => open('Polygon',shapes.indexOf(shape))}/>}
      {room==='Polygon' && <Polygon {...props} shape={shapes[stage]}/>}
      {room==='Foundations' && <Foundations pick={i => open('Rule',i)}/>}
      {room==='Rule' && <Rule stage={stage} next={next}/>}
    </div>
  </main>
}
