import { amber,battery,blue,bolt,dot,gold,ice,ink,leaf,line,magnet,mint,oval,plum,rect,red,repeat,rose,shape,silver,spark,steel,type,violet,white } from './ink'
import { bulb } from './Early'
import { ringMetal,turbine,xray } from './Devices'

export function flag(stripes:string[],vertical=false,extra?:React.ReactNode) {
  return <>
    {rect(9,6,8,86,silver,4)}
    {dot(13,7,5,gold)}
    {stripes.map((c,i)=>{
      const size=stripes.length
      return <g key={i}>{vertical
        ?rect(17+i*86/size,11,86/size+.4,58,c,1,'none')
        :rect(17,11+i*58/size,86,58/size+.4,c,1,'none')}</g>
    })}
    {extra}
    {rect(17,11,86,58,'none',1)}
    {line('M23 15V64','#ffffff50',4)}
  </>
}

export function tower() {
  return <>
    {shape('M54 7H58Q61 51 87 87H67Q55 64 45 87H25Q51 51 54 7Z',steel)}
    {line('M42 68 63 47M70 68 49 47M48 41H64M52 27H60',ink,2.5)}
    {rect(32,63,48,6,silver,2)}{rect(42,44,28,6,silver,2)}
    {line('M11 88H100',ink,4)}
    {spark(77,17,1)}{spark(29,38,.61,white)}
  </>
}
export function city(colors:string[]) {
  return <>
    {colors.map((color,i)=><g key={i} transform={'translate('+(6+i*33)+' '+[10,0,17][i]+')'}>
      {rect(0,29,34,53-[10,0,17][i],color,0)}
      {shape('M-2 29 17 6 36 29Z',red)}
      {rect(13,18,8,9,ice,2,ink,2)}
      {repeat(4,j=>rect(6+(j%2)*14,35+Math.floor(j/2)*14,8,9,white,1,ink,2))}
    </g>)}
    {line('M7 84H106',ink,5)}
    {line('M13 90h35m11 0h40',ice,4)}
  </>
}

export function science(z:number) {
  switch(z) {
    case 61:return <>
      <g transform="translate(17 30) scale(.6)">{battery(34,12,rose)}{bolt(34,51,.55)}</g>
      {dot(74,39,27,'#effaff94',ink,6)}
      {line('M91 60 103 78',ink,13)}
      {line('M92 61 102 76',violet,7)}
      {bolt(74,38,.7)}
    </>
    case 62:return magnet(red)
    case 63:return <g transform="rotate(-12 56 48)">
      {rect(7,21,98,58,mint,5)}
      {rect(14,27,84,46,leaf,3)}
      {dot(56,50,19,white)}
      {type(56,59,'€',24)}
      <g className="pt-glint">
        {rect(23,28,7,44,rose,2,'none')}
        {spark(86,38,1.1,red)}{spark(84,64,.52,red)}
      </g>
    </g>
    case 64:return <>
      {rect(17,9,78,76,silver,29)}
      {dot(56,41,27,blue)}
      {dot(56,41,18,ink)}
      {line('M32 23Q40 12 57 14',white,4)}
      {rect(44,58,24,33,steel,2)}
      {shape('M41 50H71L82 74H30Z',white)}
      {rect(30,74,52,8,ice,2)}
      {dot(82,20,4,leaf,ink,2)}
    </>
    case 65:return <>
      {rect(14,6,61,84,plum,10)}
      {rect(21,12,48,72,violet,6)}
      {dot(45,33,12,ink)}{dot(45,33,6,steel)}
      {dot(45,61,19,ink)}{dot(45,61,12,steel)}{dot(45,61,6,ice)}
      <g className="pt-pulse">{repeat(3,i=>line('M'+(80+i*8)+' '+(43-i*6)+'q10 '+(7+i*6)+' 0 '+(14+i*12),gold,4))}</g>
    </>
    case 66:return <>
      <g transform="scale(.76) translate(0 13)">{magnet(amber)}</g>
      {line('M91 24V72',ink,12)}{dot(91,76,11,red)}
      {line('M91 27V75',red,6)}
      {line('M80 21Q89 13 80 6M96 21Q105 13 96 6',amber,3)}
    </>
    case 67:return city([gold,amber,rose])
    case 68:return <>
      {line('M15 90C16 44 66 64 63 28',ink,24)}{line('M15 90C16 44 66 64 63 28',steel,17)}
      {line('M53 47Q81 32 101 37M42 52Q64 40 44 10M56 44Q88 47 96 69',ice,4)}
      {line('M61 39 83 12M52 47Q69 45 85 52',gold,3)}
      <g className="pt-glint">{spark(100,37,.92,white)}{spark(83,12,.72,gold)}{spark(44,10,.84,white)}{spark(96,69,.75,gold)}</g>
    </>
    case 69:return xray(violet)
    case 70:return <>
      {rect(4,27,36,41,steel,7)}
      {rect(33,34,17,28,silver,4)}
      {dot(42,48,6,ink)}
      <g className="pt-pulse">{line('M46 48H101',red,9)}{line('M46 48H101',white,2)}</g>
      {spark(97,48,1.12,gold)}
      {line('M14 41V54M22 41V54',ink,3)}
    </>
    case 71:return tower()
    case 72:return flag([red],false,<>{rect(39,11,8,58,white,0,'none')}{rect(17,36,86,8,white,0,'none')}</>)
    case 73:return <>
      {rect(29,4,54,88,ink,10)}
      {rect(34,9,44,78,blue,7)}
      {line('M50 14H62M47 82H65',ink,4)}
      {rect(42,27,28,43,mint,6)}{rect(50,22,12,5,silver,2)}
      {bolt(56,49,.57)}
      {spark(88,22,.96)}{spark(18,64,.8,white)}
    </>
    case 74:return bulb(gold)
    case 75:return turbine(silver,amber)
    case 76:return <g transform="rotate(34 56 48)">
      {rect(37,4,38,33,blue,5)}
      {rect(34,23,44,10,amber,3)}
      {shape('M40 32H72L79 49 56 91 33 49Z',gold)}
      {line('M56 87V54',ink,3)}
      {dot(56,49,5,white)}
      {shape('M49 77 56 91 63 77Z',steel)}
    </g>
    case 77:return <g transform="rotate(17 56 48)">
      {rect(49,5,14,79,steel,4)}
      {rect(43,17,26,38,white,5)}
      {repeat(3,i=>line('M44 '+(24+8*i)+'h24',steel,3))}
      {rect(35,50,42,14,silver,4)}
      {rect(44,64,24,14,steel,1)}
      <g className="pt-glint">{spark(56,85,.92)}{line('M35 80 24 75M77 75 87 68M80 84H91',gold,4)}</g>
    </g>
    case 78:return <>
      {line('M11 11Q21 51 56 59Q91 51 101 11',ink,8)}
      {line('M11 11Q21 51 56 59Q91 51 101 11',silver,4)}
      {dot(56,55,10,silver)}
      {shape('M37 70Q33 51 56 62Q79 51 75 70Q72 80 56 91Q40 80 37 70Z',rose,silver,4)}
      {spark(84,34,.86,gold)}{spark(29,60,.65,white)}
    </>
    case 79:return ringMetal(gold,false)
    case 80:return <>
      {rect(37,6,24,70,ice,12)}
      {dot(49,73,18,silver)}
      {line('M49 75V36',steel,8)}
      {dot(48,73,12,steel,'none')}
      {repeat(5,i=>line('M62 '+(17+9*i)+'h'+(i%2?8:14),ink,3.5))}
      {type(87,74,'°C',19)}
      {oval(43,69,4,3,white,'none')}
    </>
  }
}
