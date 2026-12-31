import { amber,blue,dot,gold,ice,ink,leaf,line,mint,oval,rect,red,repeat,rose,shape,silver,spark,spin,star,steel,sun,type,violet,white } from './ink'
import { xray } from './Devices'
import { city,flag } from './Science'
import { elements } from '../elements'

function table(last=false) {
  return <>
    {rect(3,14,106,68,ink,5)}
    {elements.map(a=><g key={a.z}>
      {rect(7+(a.column-1)*5.48,20+(a.row-1)*6.13,4.53,5.1,a.color,1,'none')}
    </g>)}
    {last && <>
      {rect(19,5,48,30,white,8,ink,2)}
      {type(43,28,'118',20)}
      {line('M68 18H91Q102 18 102 29V45',gold,3)}
      {shape('M96 44H108L102 54Z',gold,ink,1)}
      {dot(102.4,59.3,3.6,red,white,1.5)}
    </>}
  </>
}

function lab(color:string) {
  return <>
    {shape('M21 8H43V38L62 74Q64 86 53 86H14Q5 86 8 74L26 38V8Z',white)}
    {shape('M14 74 23 55Q34 45 45 55L56 76Q57 81 51 81H19Q10 81 14 74Z',color,'none')}
    {rect(21,8,27,10,silver)}
    {rect(73,15,20,65,white,11)}
    {rect(68,12,30,10,silver)}
    {rect(77,38,12,36,violet,5,'none')}
    <g className="pt-rise">{dot(30,55,4,white,'none')}{dot(44,66,5,white,'none')}{dot(56,27,6,mint)}</g>
  </>
}

export function discoveries(z:number) {
  switch(z) {
    case 101:return table()
    case 102:return <>
      {shape('M15 7H40L64 45 45 59Z',blue)}{shape('M72 7H97L65 59 48 45Z',rose)}
      {dot(56,60,32,amber)}{dot(56,58,27,gold)}
      {star(56,58,21,white)}
      {spark(90,62,.95)}{spark(20,32,.64,white)}
    </>
    case 103:return <>
      {dot(56,48,41,silver)}{dot(56,48,33,ink)}
      {spin(2,56,48,shape('M52 19C17 22 17 75 52 77Z',steel))}
      <g className="pt-spin pt-orbit">{dot(56,18,7,gold)}{line('M34 23Q40 17 49 18',amber,4)}</g>
      {dot(56,48,5,red)}
    </>
    case 104:return <>
      {dot(56,48,41,'none',white,3)}
      <g className="pt-spin pt-orbit">{dot(97,48,7,ice)}</g>
      {dot(56,48,11,red)}{line('M28 21 45 38M36 38H45V29',gold,4)}
      {dot(52,45,3,white,'none')}
    </>
    case 105:return flag([white,blue,red])
    case 106:return <>
      {rect(14,8,58,81,leaf,7)}{rect(19,13,58,81,white,4)}
      {line('M30 25H66M30 35H58M30 45H51M30 55H47',steel,4)}
      {line('M84 61 102 83',ink,11)}{dot(73,49,21,'#a0f9ff',ink,5)}
      {type(73,56,'Sg',19)}
      {spark(80,28,.73)}
    </>
    case 107:return <>
      {dot(56,48,40,'none',white,2.6)}{dot(56,48,23,'none',white,2.6)}
      <g className="pt-spin">
        {spin(2,56,48,dot(56,25,6,ice))}{spin(4,56,48,dot(56,8,6,ice))}
      </g>
      {dot(50,45,7,red)}{dot(62,45,7,blue)}{dot(56,54,7,red)}
    </>
    case 108:return flag([red,white])
    case 109:return <>
      {line('M36 41H17L23 34M17 41 23 48M76 41H96L90 34M96 41 90 48',gold,4)}
      {repeat(2,i=><g transform={'translate('+(i?76:36)+' 65)'}>
        {dot(-7,0,11,red)}{dot(6,-6,10,blue)}{dot(6,9,11,red)}
      </g>)}
      {line('M55 10 45 24H57L49 37 66 18 55 19 62 10',gold,4)}
      {spark(22,16,.66,ice)}{spark(94,19,.88,white)}
    </>
    case 110:return city([mint,blue,silver])
    case 111:return xray(ice)
    case 112:return <>
      {oval(56,48,49,36,'none',white,2)}{oval(56,48,34,23,'none',silver,2)}
      {sun(56,48,12)}
      {dot(18,25,9,blue)}{dot(90,48,7,red)}{dot(75,81,6,gold)}
    </>
    case 113:return flag([white],false,dot(60,40,18,red,'none'))
    case 114:return lab(blue)
    case 115:return <>
      {rect(14,48,84,40,red,3)}
      {repeat(3,i=><g transform={'translate('+(27+29*i)+' '+(i===1?0:12)+')'}>
        {rect(-10,39,20,i===1?48:36,white,3)}
        {line('M0 9V3',ink,3)}
        {shape('M-10 40Q-19 27-7 18L0 7 7 18Q19 27 10 40Z',[leaf,gold,blue][i])}
        {line('M-7 32 6 24M-7 25 2 20',white,2.6)}
        {rect(-4,50,8,18,ice,4)}
      </g>)}
      {rect(8,84,96,7,amber,2)}
    </>
    case 116:return <>
      {sun(28,28,14)}
      {shape('M6 74 41 28 65 53 81 36 106 72V88H6Z',mint)}
      {rect(18,55,77,32,silver,3)}
      {rect(28,49,57,40,white,2)}
      {line('M34 59H79M34 68H79',blue,6)}
      {rect(49,76,13,13,steel,1)}
      {type(91,30,'Lv',18,white)}
    </>
    case 117:return flag([red],false,<>
      {rect(92,11,11,58,blue,0,white,2)}
      {dot(55,40,23,blue,white,2)}
      {spin(3,55,40,star(55,28,7.5,white))}
    </>)
    case 118:return table(true)
  }
}
