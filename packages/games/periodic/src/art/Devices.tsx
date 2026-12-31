import { amber,battery,blue,bolt,camera,dot,gold,ice,ink,leaf,line,mint,oval,plum,rays,rect,red,repeat,rose,shape,silver,spark,spin,steel,type,violet,wheel,white } from './ink'
import { panel } from './Metals'

export function turbine(outer:string,inner:string) {
  return <>
    {dot(56,48,43,outer)}
    {dot(56,48,35,ink)}
    <g className="pt-spin">
      {spin(10,56,48,shape('M53 44Q49 24 36 24L48 16Q57 18 58 45Z',inner,ink,1))}
      {dot(56,48,11,outer)}
      {dot(54,46,5,white,'none')}
    </g>
  </>
}

export function xray(color:string) {
  return <g transform="rotate(-13 56 48)">
    {rect(24,6,64,84,color,9)}
    {rect(30,13,52,70,ink,7)}
    {shape('M45 32C33 23 44 15 51 22Q57 29 61 23C70 12 79 27 67 32L65 64C77 75 63 81 58 72C52 65 51 80 42 74Q34 66 46 62Z',white,ice,2)}
    {line('M54 37V59',silver,3)}
  </g>
}

export function clock(glow=false) {
  return <>
    {glow && rect(39,3,34,90,amber)}
    {!glow && <>{rect(16,12,23,15,red)}{rect(73,12,23,15,red)}{line('M30 77 20 89M82 77 92 89',ink,8)}</>}
    {dot(56,48,39,glow?gold:blue)}
    {dot(56,48,32,glow?ink:white)}
    {spin(12,56,48,line('M56 19V23',glow?mint:ink,2.8))}
    {line('M42 41 56 48 68 31',glow?mint:ink,5)}
    <g className="pt-tick">{line('M56 48V71',red,3)}</g>
    {dot(56,48,4,red)}
  </>
}

export function ringMetal(color:string,gem=true) {
  return <>
    {dot(56,gem?57:48,32,color)}
    {dot(56,gem?57:48,21,'#284983')}
    {gem && <>
      {shape('M33 17 42 6H70L79 17 56 39Z',ice)}
      {line('M34 17H78M45 17 56 38 67 17 56 6 45 17',steel,2.1)}
    </>}
    <g className="pt-glint">{spark(27,51,.85,white)}{spark(88,23,1.1,gold)}</g>
  </>
}

export function devices(z:number) {
  switch(z) {
    case 41:return turbine(steel,silver)
    case 42:return <g transform="rotate(43 56 48)">
      {rect(45,52,22,39,steel,3)}
      {shape('M44 58V14L56 3 68 14V58Z',silver)}
      {repeat(3,i=>line('M45 '+(12+i*16)+' 67 '+(24+i*16),steel,6))}
      {rect(41,56,30,11,gold,2)}
      {line('M53 73V85',silver,4)}
    </g>
    case 43:return <>
      {rect(26,8,60,80,silver,8)}
      {rect(31,14,50,60,ink)}
      {dot(56,26,7,ice,'none')}
      {shape('M48 36H64L73 50 67 53 62 45V67H57L56 50 54 67H48V45L43 53 38 50Z',blue,ice,1.3)}
      <g className="pt-glint">{line('M36 43H76',mint,3)}{dot(52,41,4,red,'none')}</g>
      {dot(76,81,2.4,leaf,'none')}
    </>
    case 44:return <g transform="rotate(-23 56 48)">
      {line('M5 21V47H107V78',ink,9)}{line('M5 21V47H107V78',silver,4)}
      {rect(21,31,70,32,white,12)}
      {rect(30,30,8,34,red,1,ink,1)}{rect(44,31,8,32,blue,1,ink,1)}
      {rect(58,31,8,32,red,1,ink,1)}{rect(74,31,7,32,gold,1,ink,1)}
    </g>
    case 45:return <>
      {shape('M7 64V49Q9 43 26 40L40 21H73L88 42Q105 43 105 52V65Z',red)}
      {shape('M36 40 46 28H69L79 40Z',ice)}{line('M56 28V40')}
      {rect(91,48,12,8,gold,2)}
      {wheel(29,66,13)}{wheel(83,66,13)}
      <g className="pt-breeze">{line('M12 81H48M43 89H69',steel,4)}</g>
    </>
    case 46:return ringMetal(silver)
    case 47:return <g transform="rotate(40 56 48)">
      {shape('M51 37Q56 61 49 82C46 95 66 95 63 82Q57 58 62 37Z',silver)}
      {oval(56,26,18,23,silver)}
      {line('M45 28Q43 16 53 11',white,5)}
      {spark(73,12,.85)}{spark(45,68,.55,white)}
    </g>
    case 48:return <>
      <g transform="rotate(-16 34 48) scale(.84)">{battery(38,23,blue)}</g>
      <g transform="rotate(13 77 48) scale(.86)">{battery(84,16,leaf)}</g>
      {line('M32 56Q33 40 52 40H65M77 52Q75 70 59 70H43',ink,7)}
      {shape('M61 32 74 40 61 48Z',gold)}{shape('M50 62 35 70 50 78Z',gold)}
    </>
    case 49:return <>
      {rect(17,4,64,88,steel,10)}
      {rect(22,9,54,77,ice,7)}
      {dot(46,35,15,blue,'none')}
      <g className="pt-pulse">{dot(46,35,21,'none',white,3.5)}</g>
      {shape('M67 88 41 62Q35 51 47 54L54 59 41 40C35 29 46 24 52 34L63 48Q64 40 75 45Q78 40 84 45L98 62Q103 72 93 81L82 90Z','#ffc68e')}
    </>
    case 50:return <>
      {rect(23,13,66,73,red,7)}
      {oval(56,15,34,9,silver)}
      {oval(56,14,12,4,steel,ink,2)}
      {rect(21,78,70,9,silver,4)}
      {dot(56,52,22,white)}
      {type(56,60,'Sn',24)}
      {line('M30 27V70','#ffc4b2',3)}
    </>
    case 51:return <>
      {shape('M35 13Q53 27 77 13L105 33 92 47 80 39V84L32 84V39L20 47 7 33Z',violet)}
      {line('M35 13Q55 50 77 13',plum,4)}
      {shape('M56 38 73 45Q73 66 56 73Q39 66 39 45Z',ice)}
      {line('M48 53 54 59 65 47',ink,4)}
      {line('M39 77H72M17 29 26 39M86 39 95 29',white,3)}
    </>
    case 52:return <>
      {rect(46,31,20,34,white)}
      {line('M56 37V12',ink,5)}{dot(56,10,6,red)}
      {[4,67].map(x=><g key={x} transform={'translate('+x+' 35) scale(.52 .69)'}>{panel(plum)}</g>)}
      {shape('M38 64H74Q68 83 56 83T38 64Z',silver)}{bolt(56,47,.43)}
      {spark(88,14,.8)}{spark(21,73,.64,white)}
    </>
    case 53:return <>
      {shape('M52 88Q25 79 18 60C11 46 24 49 14 28Q39 29 39 58L53 77Z',leaf)}
      {shape('M50 88C60 62 34 29 59 6Q80 18 62 53Q56 62 64 83Z',mint)}
      {shape('M55 89C65 73 74 79 72 46Q72 28 95 21Q83 43 92 50Q98 72 55 89Z',leaf)}
      {line('M56 84Q54 43 59 27M38 72 26 47M70 77Q84 62 81 47',ink,2.2)}
      {dot(27,14,6,ice)}{dot(95,7,3.5,ice)}
    </>
    case 54:return <>
      {shape('M13 50H46L87 18V82L46 59H13Z','#9defffaa','none')}
      {rect(10,22,39,57,steel,9)}{oval(46,50,19,27,silver)}{oval(46,50,13,21,ice)}
      <g className="pt-glint">{line('M51 50H105M51 40 99 24M51 60 99 76',white,6)}</g>
    </>
    case 55:return clock()
    case 56:return xray(white)
    case 57:return camera(red)
    case 58:return <>
      {oval(56,48,36,42,silver)}{oval(56,48,29,35,ice)}
      {line('M37 44 60 20M39 55 69 24',white,6)}
      {shape('M62 55Q95 44 101 74L85 91 59 79Z',gold)}
      {line('M71 61 91 71',amber,4)}
      <g className="pt-glint">{spark(82,27,1.08,gold)}{spark(24,64,.85,white)}</g>
    </>
    case 59:return <>
      {rect(36,24,58,54,amber,8)}
      {shape('M38 24H82L94 7H106L101 40H43Z',red)}
      {dot(37,51,31,steel)}
      {dot(37,51,24,ink)}
      <g className="pt-spin">{spin(7,37,51,shape('M37 50Q28 40 30 31L40 30Z',white,ink,1))}</g>
      {dot(37,51,6,silver)}
      {line('M81 47V69M89 47V69',red,4)}
    </>
    case 60:return <>
      {line('M18 62V47A38 38 0 0 1 94 47V62',ink,17)}
      {line('M18 62V47A38 38 0 0 1 94 47V62',rose,10)}
      {repeat(2,i=><>{rect(i?76:9,46,27,39,violet,10)}{rect(i?72:29,44,14,43,plum,7)}</>)}
      {rays(56,56,8,gold)}
    </>
  }
}
