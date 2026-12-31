import { numberVoice, reading, type NumberVoice } from '@renderblocks/kernel'

export const word=(z:number)=>'/games/periodic/voice/'+z
export const label=(name:string)=>'/games/periodic/labels/'+name
export const digits=(n:number,voice:NumberVoice=numberVoice())=>reading(n,0,voice)

// The Quick bank lacks a standalone sign. Use the local particle voice for
// both signs, then speak the unsigned magnitude with the selected reader.
export function chargeWords(q:number,voice:NumberVoice=numberVoice()) {
  const sign=q===0?[]:[label(q>0?'positive':'negative')]
  return [...sign,...digits(Math.abs(q),voice)]
}
