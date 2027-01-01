import type { ButtonHTMLAttributes } from 'react'

const paths = {
  back:'M20 12H4m7-7-7 7 7 7',
  close:'m6 6 12 12M6 18 18 6',
  play:'M7 4v16l13-8Z',
  pause:'M8 5v14m8-14v14',
  prev:'M5 5v14m14-14L9 12l10 7Z',
  next:'M19 5v14M5 5l10 7-10 7Z',
  restart:'M4 4v6h6M4.5 10a8 8 0 1 1 .7 7',
  repeat:'M5 8a4 4 0 0 1 4-4h10m-3-3 3 3-3 3m3 9a4 4 0 0 1-4 4H5m3 3-3-3 3-3M3 9v5m18-4v5',
  watch:'M2 12Q12-4 22 12 12 28 2 12Zm13 0a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
  follow:'M4 5v14l11-7Zm15 0v14',
  imitate:'M2 9V4h5m10 0h5v5M2 15v5h5m10 0h5v-5M7 9l5-3 5 3v6l-5 3-5-3Zm0 0 5 3 5-3m-5 3v6',
  camera:'M3 6h4l2-3h6l2 3h4q1 0 1 2v11q0 1-1 1H3q-1 0-1-1V8q0-2 1-2Zm13 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0',
  flip:'M3 7h14l-4-4m8 14H7l4 4M3 7v7m18 3v-7',
  mix:'M3 6h2c6 0 8 12 13 12h3m-3-3 3 3-3 3M3 18h2q2 0 4-3m6-6q2-3 4-3h2m-3-3 3 3-3 3',
  settings:'M3 6h3m4 0h11M3 12h11m4 0h3M3 18h5m4 0h9M10 6a2 2 0 1 1-4 0 2 2 0 1 1 4 0Zm8 6a2 2 0 1 1-4 0 2 2 0 1 1 4 0Zm-6 6a2 2 0 1 1-4 0 2 2 0 1 1 4 0Z',
  lessons:'M3 3h7v7H3ZM14 3h7v7h-7ZM3 14h7v7H3Zm11 0h7v7h-7Z',
  stages:'m3 6 1.5 1.5L7 4M10 6h11M3 12h4m3 0h11M3 18h4m3 0h11',
  view:'M4 13C-2 6 24 5 22 12c-.5 3-11 6-19 2l2 4m-2-4 4-2M9 5l3-2 5 3m-1 12-4 3-3-2',
  cube:'M3 7l9-5 9 5v10l-9 5-9-5Zm0 0 9 5 9-5m-9 5v10',
  turn:'M3 7l9-5 9 5-9 5Zm0 0v10l9 5 9-5V7m-9 5v10M3 12l9 5 9-5M1 4l4-2M1 4l1-3',
  edit:'M4 16 17 3l4 4L8 20l-5 1ZM14 6l4 4M4 16l4 4',
  check:'m4 12 5 5 11-11',
  down:'m5 9 7 7 7-7',
  up:'m5 15 7-7 7 7',
  right:'M4 12h16m-6-6 6 6-6 6',
  clockwise:'M20 4v6h-6m5.5 0a8 8 0 1 0-.7 7',
  speed:'M4 18a9 9 0 1 1 16 0M12 14l5-6m-3 7a2 2 0 1 1-4 0 2 2 0 1 1 4 0',
  arrows:'M3 17Q10 3 21 9l-4-6m4 6-6 3',
  palette:'M13 21a9 9 0 1 1 8-10q0 4-4 4h-2q-3 0-1 3 2 3-1 3ZM7 10h.2M10 6h.2M15 7h.2M7 14h.2',
  warn:'M12 3 2 21h20ZM12 10v4m0 3v.1',
  target:'M12 2v5m0 10v5M2 12h5m10 0h5m-2 0a8 8 0 1 1-16 0 8 8 0 1 1 16 0ZM12 12h.1',
  shield:'m12 2 8 3v7q0 6-8 10-8-4-8-10V5Zm-4 9 3 3 5-5',
}
export type SymbolName = keyof typeof paths
export function Icon({name,size=23}: {name:SymbolName; size?:number}) {
  return <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill={name==='play' ? 'currentColor' : 'none'}
    stroke="currentColor" strokeWidth={name==='pause'?4:2.1} strokeLinecap="round" strokeLinejoin="round">
    <path d={paths[name]}/>
  </svg>
}

export function Btn({icon,label,children,className='',...props}: ButtonHTMLAttributes<HTMLButtonElement> & {icon:SymbolName; label:string}) {
  return <button type="button" aria-label={label} title={label} className={'rk-btn '+(children?'':'solo ')+className} {...props}><Icon name={icon}/>{children}</button>
}
