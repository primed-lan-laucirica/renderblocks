import { amber,battery,blue,bolt,dot,gold,ice,ink,leaf,line,mint,oval,plum,rays,rect,red,repeat,rose,shape,silver,spark,spin,steel,sun,type,violet,white } from './ink'

function mirror() {
  // The segmented primary has 6 hexagons on the inner ring, 12 outside.
  const cell=shape('M0-10 8.66-5V5L0 10-8.66 5V-5Z',gold,ink,1.7)
  return <>
    {dot(56,48,43,ink)}
    {spin(6,56,48,<>
      <g transform="translate(73.32 48)">{cell}</g>
      <g transform="translate(90.64 48)">{cell}</g>
      <g transform="translate(81.98 63)">{cell}</g>
    </>)}
    {spin(3,56,48,line('M56 48V7',ink,2))}
    {dot(56,48,7,steel)}
    <g className="pt-glint">{spark(31,34,.82,white)}{spark(94,11,.85)}{spark(73,71,.55,white)}</g>
  </>
}

export function bulb(color:string) {
  return <>
    {rays(56,38,31,gold)}
    <g className="pt-pulse">{dot(56,38,27,'#fff5a658','none')}</g>
    {shape('M43 66C43 56 31 52 31 36A25 25 0 1 1 81 36C81 52 69 56 69 66Z',color)}
    {line('M41 33Q42 24 51 21',white,5)}
    {line('M51 66 47 41 53 46 57 41 61 46 66 41 61 66',ink,2.4)}
    {rect(47,78,18,13,steel,6)}
    {rect(40,65,32,18,silver,5)}
    {line('M42 73H70',steel,3)}
  </>
}
export function early(z:number) {
  switch(z) {
    case 1:return <>{sun(56,48,30)}{spark(14,19,.63,white)}{spark(97,77,.88,white)}</>
    case 2:return <>
      {line('M53 54Q41 72 32 91M78 57Q65 74 68 93',steel,2)}
      <g className="pt-float">
        {shape('M73 64 83 62 79 56Z',gold)}
        {oval(78,36,20,24,gold)}
        {line('M67 30Q67 24 74 21',white,4)}
        {shape('M46 61 52 70 59 61Z',red)}
        {shape('M51 64C34 61 18 42 19 27Q21 4 44 5C77 5 75 51 51 64Z',red)}
        {line('M29 26Q29 14 43 13',white,6)}
      </g>
    </>
    case 3:return <>{battery(44,15,mint)}{bolt(44,55,.54)}{spark(86,27,1.15)}{spark(87,58,.62,white)}</>
    case 4:return mirror()
    case 5:return <>
      {shape('M30 59H82L76 90H36Z',amber)}
      {line('M56 64V29M54 52Q47 36 28 28M57 44Q62 31 81 19',leaf,6)}
      {shape('M54 46Q12 56 13 16Q53 12 54 46Z',leaf)}
      {shape('M58 39Q53 6 94 7Q94 42 58 39Z',mint)}
      {line('M26 27 49 43M64 33 82 17',ink,2.5)}
      {rect(25,54,62,12,'#ffb664',4)}
      {line('M40 72 42 82','#ffdfa1',5)}
    </>
    case 6:return <g transform="rotate(-43 56 48)">
      {shape('M6 48 31 35H87V61H31Z',gold)}
      {shape('M6 48 31 35V61Z','#ffddb5')}
      {shape('M6 48 16 43V53Z',ink)}
      {rect(88,35,18,26,red,6)}{rect(78,35,14,26,silver,1)}
      {line('M36 42H72',white,4)}{line('M36 54H72',amber,4)}
    </g>
    case 7:return <>
      {shape('M18 52C-2 39 14 17 31 22C34 1 70-2 77 23C104 17 112 53 86 54H18Z',white)}
      <g className="pt-breeze">{line('M14 66H68Q86 66 82 56M31 77H92Q107 77 105 65M51 88H12',ice,5)}</g>
      {type(55,41,'78%',21)}
    </>
    case 8:return <>
      {shape('M56 3Q87 39 87 58A31 31 0 0 1 25 58Q25 39 56 3Z',ice)}
      {line('M36 56Q35 47 44 36',white,6)}
      {line('M43 72 56 61 70 72',ink,8)}
      {dot(56,58,13,red)}{dot(40,72,8,white)}{dot(72,72,8,white)}
    </>
    case 9:return <>
      {shape('M56 19C22-4 10 25 24 47C30 56 26 89 41 89C50 89 46 60 56 60C66 60 62 89 71 89C86 89 82 56 88 47C102 25 90-4 56 19Z',white)}
      {line('M34 28Q32 34 36 40M52 23Q60 30 68 25',silver,4)}
      <g className="pt-glint">{spark(85,21,.97,ice)}{spark(20,63,.72,gold)}</g>
    </>
    case 10:return <>
      {rect(6,17,100,65,ink,14,steel,3)}
      <g className="pt-glint">
        {rect(13,24,86,51,'none',10,red,3)}
        {type(56,62,'Ne',38,'#ff885e')}
        {line('M5 5 14 11M99 84 107 90M88 13 94 5',amber,4)}
      </g>
    </>
    case 11:return <g transform="rotate(17 56 48)">
      {shape('M39 20H73L84 79Q85 87 78 87H34Q27 87 28 79Z',ice)}
      {shape('M35 50Q45 39 51 49T74 48L79 80H33Z',white,'none')}
      {rect(33,9,46,21,steel,8)}
      {line('M41 20V16M51 20V16M61 20V16M71 20V16')}
      {type(55,71,'NaCl',16)}
      {spark(20,60,.65,white)}{spark(91,48,.78,white)}
    </g>
    case 12:return <>
      {shape('M23 79C-4 26 51 26 96 5C103 56 75 100 23 79Z',leaf)}
      {shape('M24 76Q9 39 89 13Z',mint,'none')}
      {line('M12 91 84 21M30 73 32 47M43 60 74 61M56 48 57 31M67 37 82 40')}
      {dot(58,50,18,white)}{type(58,56,'Mg',17)}
    </>
    case 13:return <g className="pt-float">
      {shape('M12 45 4 21H20L39 43Z',red)}
      {shape('M61 48 31 10H46L84 44Z',steel)}
      {shape('M8 43Q4 40 12 39H74Q97 39 107 56Q108 64 88 64H34Q22 63 8 43Z',white)}
      {shape('M84 41 79 50H102Q95 42 84 41Z',blue)}
      {shape('M52 56 30 86H47L79 56Z',silver)}
      {repeat(4,i=>dot(33+i*11,49,3,blue,ink,1.6))}
      {line('M10 71H22M4 77H17',ice,3)}
    </g>
    case 14:return <>
      {spin(4,56,48,repeat(5,i=>rect(31+i*11,5,6,13,gold,2,ink,2)))}
      {rect(24,16,64,64,steel,7)}
      {rect(34,26,44,44,ink,5)}
      {type(56,57,'Si',26,ice)}
      {dot(30,22,2,white,'none')}
    </>
    case 15:return <g transform="rotate(25 56 48)">
      {repeat(9,i=>{const d=23*Math.cos(i*Math.PI/8)
        return line('M'+(56-d)+' '+(8+i*10)+'H'+(56+d),[red,gold,ice,mint][i%4],5)})}
      {line('M33 8C33 44 79 52 79 88M79 8C79 44 33 52 33 88',ink,12)}
      {line('M33 8C33 44 79 52 79 88',violet,7)}{line('M79 8C79 44 33 52 33 88',ice,7)}
    </g>
    case 16:return <>
      {dot(56,48,42,'#414966',ink,5)}
      <g className="pt-spin">{spin(12,56,48,line('M50 12 59 19 65 13',ink,4))}</g>
      {dot(56,48,23,silver)}{dot(56,48,10,steel)}
      {spin(5,56,48,dot(56,32,2.6,ink,'none'))}
    </>
    case 17:return <>
      {rect(8,39,96,47,blue,9)}
      {line('M24 60V24C24 10 43 10 43 23M55 60V24Q55 6 74 16Q79 18 79 25M24 34H55M24 47H55',ink,10)}
      {line('M24 60V24C24 10 43 10 43 23M55 60V24Q55 6 74 16Q79 18 79 25M24 34H55M24 47H55',silver,5)}
      <g className="pt-breeze">{repeat(2,i=>line('M14 '+(61+i*14)+'q11 10 22 0t22 0t22 0t19 0',ice,5))}</g>
    </>
    case 18:return bulb(ice)
    case 19:return <>
      {shape('M38 9 51 6 53 18Q59 58 97 67L99 75Q55 104 23 64Q8 46 39 21Z',gold)}
      {line('M39 22Q21 74 92 74',amber,5)}
      {line('M46 29Q48 53 70 64',white,4)}
      {shape('M38 9 51 6 53 18 40 21Z',leaf)}
      {dot(98,71,4,ink,'none')}
    </>
    case 20:return <>
      {shape('M50 85Q28 79 7 40Q4 27 21 24Q19 11 39 14Q48 1 57 11Q71 2 78 16Q92 12 95 30Q112 33 101 52L63 86Z',rose)}
      {line('M54 80 21 29M54 79 39 17M57 81V13M60 80 78 20M61 82 93 35',plum,3)}
      {shape('M36 86Q56 64 77 86Z',white)}
    </>
  }
}
