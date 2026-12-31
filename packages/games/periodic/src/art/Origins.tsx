import { amber,blue,bolt,dot,gold,ice,ink,leaf,line,mint,oval,rays,rect,red,repeat,rose,shape,silver,spark,star,steel,type,violet,wheel,white } from './ink'
import { clock } from './Devices'
import { flag } from './Science'

export function marble(color:string) {
  return <>
    {dot(56,48,35,color)}
    {line('M33 32Q42 20 54 20',white,5)}
    {line('M76 54Q74 67 63 71','#17204b45',6)}
  </>
}

export function university() {
  return <>
    {rect(16,36,80,46,steel,2)}
    {repeat(5,i=>rect(18+15.8*i,35,11,46,white,2,ink,2))}
    {shape('M7 34 56 6 105 34Z',red)}
    {dot(56,23,6,gold)}
    {rect(7,80,98,10,silver,3)}
  </>
}

export function origins(z:number) {
  switch(z) {
    case 81:return <>
      {oval(56,82,41,10,'#b16d55')}
      {line('M55 82Q57 46 34 33',ink,8)}
      {line('M55 82Q57 46 34 33',leaf,4)}
      {shape('M52 54Q12 58 7 21Q47 15 52 54Z',leaf)}
      {shape('M54 51Q57 7 102 9Q97 52 54 51Z',mint)}
      {line('M20 30 52 56M84 21 54 51',ink,2.6)}
    </>
    case 82:return <>
      {rect(21,20,16,17,silver)}{rect(75,20,16,17,silver)}
      {rect(11,33,90,53,blue,7)}
      {rect(6,28,100,14,steel)}
      {bolt(56,64,.72)}
      {line('M22 60H36M29 53V67M76 60H90',white,4)}
    </>
    case 83:return <g transform="rotate(-18 56 48)">
      {[violet,blue,mint,gold,red,rose].map((c,i)=>
        <g key={i}>{rect(15+i*7,7+i*7,82-i*14,82-i*14,c,2,ink,2)}</g>)}
      {line('M16 8 51 43M96 8 61 43M16 88 51 53M96 88 61 53',ink,2)}
      {spark(78,17,.93,white)}
    </g>
    case 84:return flag([white,red])
    case 85:return <>
      {dot(56,49,28,'#111e53','none')}
      <g className="pt-tremor">
        {[[-13,-10],[5,-13],[16,1],[-15,9],[0,15],[0,0]].map(([x,y],i)=><g key={i}>
          {dot(56+x,49+y,11,i%2?blue:red)}
          {dot(53+x,45+y,3,white,'none')}
        </g>)}
      </g>
      {line('M19 20 9 36 22 43 8 60M95 29 106 45 95 54 103 71',gold,5)}
    </>
    case 86:return <>
      {shape('M5 78 14 56 36 42 58 52 69 79Z',steel)}
      {shape('M15 56 35 42 58 52 34 59Z',silver)}
      {shape('M51 81 63 63 75 51 94 58 106 83Z',violet)}
      <g className="pt-rise">{dot(35,31,6,ice)}{dot(62,16,10,ice)}{dot(80,36,5,white)}</g>
    </>
    case 87:return flag([blue,white,red],true)
    case 88:return clock(true)
    case 89:return <>
      <g className="pt-pulse">
        {dot(56,47,41,'#3487ff72','none')}{dot(56,47,32,blue,'none')}{rays(56,47,34,ice)}
      </g>
      {shape('M35 31 60 22 80 37 68 67 50 74 29 58Z',silver)}
      {shape('M35 31 63 43 49 73 29 58Z',white)}
      {shape('M63 43 79 37 67 67 49 73Z',steel)}
      {spark(31,19,1,white)}{spark(79,67,.78,ice)}
    </>
    case 90:return <>
      {shape('M25 53C-5 54 2 18 28 23C41-4 75 2 81 22C111 13 117 53 92 53Z',steel)}
      {line('M35 23Q45 9 59 15',silver,5)}
      <g className="pt-glint">{bolt(56,62,1.17)}</g>
      {line('M22 64 14 76M90 64 82 76M34 70 26 82',ice,4)}
    </>
    case 91:return <>
      {shape('M23 9 50 29 77 9V42H23Z',blue)}
      {dot(50,57,34,amber)}{dot(50,55,27,gold)}{type(50,71,'1',42)}
      {spark(79,33,.99,white)}{spark(92,71,.68,gold)}
    </>
    case 92:return <>
      {shape('M10 82Q25 60 19 26H52Q44 58 59 82Z',silver)}
      {shape('M43 84Q60 53 53 15H88Q80 55 98 84Z',steel)}
      {oval(70,15,18,6,white)}{oval(35,26,17,5,white)}
      {line('M62 30Q63 58 55 77',silver,4)}
      {bolt(79,57,.96)}
    </>
    case 93:return <>
      {marble(blue)}
      {line('M23 40Q62 54 89 38M32 66Q57 74 82 63',ice,4)}
      {oval(69,55,12,6,'#364a95','none')}
      {spark(12,23,.7,white)}{spark(96,70,.88,gold)}
    </>
    case 94:return <>
      {shape('M4 88Q54 58 108 88Z',amber)}
      {line('M36 47V21H74M74 45V11',ink,6)}
      {rect(22,13,29,16,silver,5)}{dot(31,21,5,blue,ink,2)}{dot(43,21,4,ink)}
      {dot(74,11,5,red)}
      {rect(15,39,78,22,white)}
      {rect(59,31,26,14,gold)}
      {line('M22 71 54 53 85 71',steel,7)}
      {repeat(3,i=>wheel(24+32*i,69,12))}
    </>
    case 95:return <>
      {oval(56,57,43,28,steel)}
      {oval(56,46,43,28,white)}
      {oval(56,46,27,15,silver)}
      {oval(56,46,12,7,white)}
      {line('M25 65V75M35 72V80M45 74V83M55 76V85M65 76V84',ink,3)}
      <g className="pt-glint">{dot(82,60,4,red)}{line('M23 19 15 9M89 19 97 9M56 11V4',gold,4)}</g>
    </>
    case 96:return <>
      {shape('M3 81 17 55 34 58 45 38 68 40 81 58 100 61 109 85Z',amber)}
      {shape('M12 73 24 64 45 73 56 64 63 81H12Z',red,'none')}
      {line('M28 54 46 71M67 55 77 62',red,3)}
      {line('M82 47 102 68',ink,12)}
      {dot(62,31,25,'#96ffff86',ink,6)}{dot(62,31,21,'none',silver,3)}
      {line('M47 26Q49 19 55 17',white,4)}
    </>
    case 97:return university()
    case 98:return <>
      <g transform="rotate(12 56 48)">
        {shape('M20 7H56V33L95 69 90 86H62L46 70 33 65 33 51 23 36Z',gold)}
        {line('M20 6 15 30 25 56 36 73 50 85',ice,4)}
        {star(44,42,12,red)}
      </g>
      {type(84,25,'CA',19,white)}
    </>
    case 99:return <>
      {rect(5,16,102,67,leaf,8)}
      {rect(11,22,90,53,'#156964',4)}
      {type(55,57,'E=mc²',26,white)}
      {line('M64 72H85',white,5)}{spark(94,22,.85,gold)}
    </>
    case 100:return <>
      {rect(12,4,88,88,ink,9)}
      {repeat(100,i=>dot(20+8*(i%10),12+8*Math.floor(i/10),3.33,i%10<5?red:amber,'none'))}
    </>
  }
}
