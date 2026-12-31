import { amber,blue,bolt,camera,dot,gold,ice,ink,leaf,lens,line,mint,oval,plum,rays,rect,red,repeat,shape,silver,spark,spin,steel,sun,type,violet,white } from './ink'

export function vessel(color:string) {
  return <>
    {shape('M37 12H75C71 33 93 32 93 55Q93 77 74 87H38Q19 77 19 55C19 32 41 33 37 12Z',color)}
    {rect(34,6,44,11,silver)}
    {line('M32 33Q54 40 80 33M27 74Q53 82 84 74',white,4)}
    {line('M28 54Q32 46 38 54T48 54T58 54T68 54T78 54T87 54',gold,5)}
    {line('M31 42Q25 49 28 62','#ffffff80',6)}
  </>
}
export function fireworks(x:number,y:number,c:string,s=1) {
  return <g transform={'translate('+x+' '+y+') scale('+s+')'}>
    <g className="pt-burst">
      {repeat(12,i=><g transform={'rotate('+i*30+')'}>
        {line('M0-12V-'+(i%2?23:32),ink,8)}
        {line('M0-12V-'+(i%2?23:32),c,5)}
        {dot(0,i%2?-30:-39,3.4,c,ink,1.65)}
      </g>)}
      {spark(0,0,1.15,white)}
    </g>
  </g>
}

export function panel(bg:string) {
  return <>
    {rect(1,1,78,44,bg,2)}
    {repeat(3,i=>line('M'+(21+i*19)+' 3v40',silver,1.8))}
    {line('M4 23H77',silver,1.8)}
    {shape('M8 4H22L38 42H24Z','#ffffff31','none')}
  </>
}

export function metal(z:number) {
  switch(z) {
    case 21:return <>
      {[22,89].map(x=><g key={x}>
        {dot(x,65,19,'none',ink,6)}
        <g className="pt-spin">{spin(6,x,65,line('M'+x+' 65v-17',silver,2))}</g>
        {dot(x,65,3.5,silver)}
      </g>)}
      {line('M86 66 70 21H80M73 36H40L22 65H51L73 36M51 65 35 24',ink,9)}
      {line('M86 66 70 21H80M73 36H40L22 65H51L73 36M51 65 35 24',red,4.8)}
      {line('M26 22H44M70 21H82',ink,8)}
      {dot(52,65,6,gold)}
    </>
    case 22:return <g transform="rotate(37 56 48)">
      <g className="pt-pulse">{shape('M42 67 56 95 70 67Z',amber)}{shape('M49 68 56 85 63 68Z',gold,'none')}</g>
      {shape('M41 43Q22 48 24 79L43 66ZM71 43Q90 48 88 79L69 66Z',red)}
      {shape('M41 70Q29 26 56 2Q83 26 71 70Z',white)}
      {shape('M43 20Q48 10 56 2Q64 10 69 20Z',red)}
      {dot(56,39,10,blue)}{dot(53,36,4,ice,'none')}
      {rect(41,63,30,8,steel,2)}
      {spark(89,24,.85)}{spark(16,49,.7,white)}
    </g>
    case 23:return <>
      {shape('M78 6Q47 3 52 35L14 70A11 11 0 1 0 30 85L69 46Q103 51 98 19L82 34 68 30 64 18Z',silver)}
      {line('M36 68 60 44',steel,6)}{dot(23,76,4,white)}
      <g className="pt-glint">{spark(31,24,1.03,gold)}{spark(91,67,.65,white)}</g>
    </>
    case 24:return <>
      {shape('M14 73V54H32V28Q32 14 48 14H64Q80 14 80 28V54H98V73Z',steel)}
      {rect(10,46,92,32,silver,11)}
      {rect(24,23,64,35,blue,10)}
      {line('M32 46 46 30M50 48 65 30',ice,7)}
      {rect(8,63,96,19,silver,6)}
      {line('M18 69H92',white,4)}
      {dot(26,54,10,gold)}{dot(86,54,10,gold)}
      <g className="pt-glint">{spark(82,70,1.32,white)}{spark(23,14,.85,gold)}</g>
    </>
    case 25:return <g transform="rotate(-30 56 48)">
      <g className="pt-pulse">{shape('M74 41 107 30V74L74 58Z','#fff280cf','none')}</g>
      {rect(8,36,53,27,amber,6)}
      {rect(19,29,19,10,gold,5)}
      {shape('M47 36 64 25H77V73H64L47 63Z',blue)}
      {rect(66,25,15,48,silver,3)}{bolt(29,50,.35)}
    </g>
    case 26:return <>
      {rect(4,57,104,12,steel,3)}
      {line('M9 54Q15 49 22 20Q56 87 90 20Q97 51 104 54',ink,8)}
      {line('M9 54Q15 49 22 20Q56 87 90 20Q97 51 104 54',red,4)}
      {repeat(2,i=>rect(17+68*i,11,10,69,red,2))}
      {line('M4 80q9 8 18 0t18 0t18 0t18 0t18 0t13 0',ice,5)}
      {line('M34 44V55M78 44V55',ink,2)}
    </>
    case 27:return vessel('#3366d9')
    case 28:return <>
      {dot(56,48,43,steel)}{dot(56,46,37,silver)}
      {shape('M56 46V9A37 37 0 0 1 93 46Z',gold)}
      {type(47,60,'5¢',33)}
      {line('M28 44Q28 27 44 20',white,4)}
    </>
    case 29:return <>
      {shape('M8 77C28 9 82 96 82 37', 'none',ink,25)}
      {line('M8 77C28 9 82 96 82 37',red,18)}
      {line('M10 66Q21 46 45 58','#ffab91',4)}
      {line('M82 44V11M78 43 65 14M86 43 100 15',ink,10)}
      {line('M82 44V11M78 43 65 14M86 43 100 15','#ef9057',5)}
      {rect(69,36,26,14,amber,3)}{bolt(34,24,.69)}
    </>
    case 30:return <>
      {rect(6,33,100,9,steel,2)}{rect(6,62,100,9,steel,2)}
      {repeat(5,i=><g transform={'translate('+(10+i*20)+' 0)'}>
        {shape('M0 87V22L7 13 14 22V87Z',silver)}
        {line('M5 26v49',white,2)}
      </g>)}
      {spark(18,20,1,gold)}{spark(75,57,.75,white)}
    </>
    case 31:return <>
      {line('M48 59V87M64 59V80',ink,10)}{line('M48 59V87M64 59V80',silver,4)}
      {shape('M38 57V35A18 18 0 0 1 74 35V57Z',red)}
      {line('M46 43V34Q46 27 51 26',white,5)}
      {rect(32,52,48,10,'#e63d55',4)}
      <g className="pt-glint">{line('M26 39H13M33 21 24 13M56 9V3M79 21 88 13M86 39H99',red,6)}</g>
    </>
    case 32:return camera(mint,true)
    case 33:return <>
      {sun(83,24,14)}
      {rect(47,48,16,35,steel)}
      {rect(28,79,56,8,silver)}
      <g transform="matrix(1.08 0 -.4 1 22 23)">{panel(blue)}</g>
    </>
    case 34:return <>
      {rect(26,8,61,80,silver,8)}
      {rect(32,14,49,68,red,5)}
      {shape('M48 16H66L35 64V36Z',white,'none')}
      {line('M38 72 73 19','#ffcdce',4)}
      {spark(79,68,1.24,white)}{spark(32,14,.7,gold)}
    </>
    case 35:return <g transform="rotate(-10 56 48)">
      {rect(10,21,92,60,plum,6)}
      {repeat(7,i=><>{rect(15+i*12,26,7,5,white,1,'none')}{rect(15+i*12,71,7,5,white,1,'none')}</>)}
      {rect(21,34,70,33,ice,1)}
      {dot(71,44,6,gold,'none')}{shape('M21 66 41 41 59 61 72 53 90 66Z',leaf)}
    </g>
    case 36:return <>
      {rect(21,46,71,40,steel,8)}
      {rect(26,14,60,36,ink,7)}{rect(32,20,48,23,white,3)}
      {lens(56,67,18)}{rays(56,32,26,white)}
      <g className="pt-glint">{spark(62,29,1.8,gold)}</g>
    </>
    case 37:case 38:return <>
      {fireworks(45,42,z===37?violet:red,.94)}
      {fireworks(89,68,z===37?plum:amber,.46)}
      {spark(20,80,.62)}{spark(91,14,.64,white)}
    </>
    case 39:return <>
      {line('M36 6 54 26 73 5M23 89 32 81M88 89 79 81',ink,6)}
      {rect(7,21,98,64,amber,12)}
      {rect(14,28,65,48,ink,10)}
      {[red,mint,blue].map((c,i)=><g key={c}>{rect(21+i*18,34,15,36,c,4,ink,2)}</g>)}
      {dot(92,39,6,silver,ink,2)}{dot(92,55,6,silver,ink,2)}
      {line('M86 70H97M86 75H97',ink,2)}
    </>
    case 40:return <>
      {oval(87,44,19,18,white)}{dot(87,44,11,blue)}
      {shape('M12 25H85V62Q85 84 61 85H39Q12 85 12 62Z',white)}
      {oval(48.5,25,36.5,10,silver)}
      {line('M19 48Q48 62 78 48M19 57Q48 71 78 57',blue,5)}
      {spark(75,18,.78,gold)}
    </>
  }
}
