export const units = [
  ['One whole', '#c01962'], ['One-half', '#d72738'], ['One-third', '#d45416'],
  ['One-fourth', '#992790'], ['One-fifth', '#c97400'], ['One-sixth', '#008ac1'],
  ['One-seventh', '#5855cf'], ['One-eighth', '#498609'], ['One-ninth', '#c72259'],
  ['One-tenth', '#2354aa'], ['One-eleventh', '#6747a6'], ['One-twelfth', '#008462'],
] as const

export const windows = units.map((_,i)=>String(i+1))
export const stages = [
  {name:'1–4', colour:'#d72738', from:'1'},
  {name:'5–8', colour:'#008ac1', from:'5'},
  {name:'9–12', colour:'#008462', from:'9'},
]
export const stageOf = (win:string) => Math.floor((Number(win)-1)/4)
export const maxParts = (d:number) => 12*d

// Long division keeps the recurring part exact, including the leading zero in 1/11.
export function digits(n:number, d:number) {
  const sign = n<0 ? '-' : ''
  const whole = Math.floor(Math.abs(n)/d)
  const seen = new Map<number, number>()
  let rest = Math.abs(n)%d
  let decimals = ''
  while (rest && !seen.has(rest)) {
    seen.set(rest,decimals.length)
    decimals += Math.floor(rest*10/d)
    rest = rest*10%d
  }
  const at = seen.get(rest) ?? decimals.length
  return { prefix:sign+whole+(decimals ? '.'+decimals.slice(0,at) : ''), repeat:decimals.slice(at) }
}

// Keep the latest whole on the bar even when the last piece has just landed.
export function groups(n:number,d:number) {
  const count = Math.abs(n)
  const full = Math.max(0,Math.ceil(count/d)-1)
  return { full, pieces:count-full*d }
}

// Progress is measured from the left landing to the right one. Below zero
// the left landing has the extra piece, so that piece joins in reverse.
export function movingPiece(lower:number,progress:number) {
  const join=lower<0 ? 1-progress : progress
  const value=lower<0 ? lower : lower+1
  if(join===0) return {value:value-Math.sign(value),join:1}
  return {value,join}
}

// Leave the fraction in the unit the child chose (two fourths stays two fourths).
export function spokenParts(n:number,d:number, voice:'classic'|'quick') {
  const whole=Math.floor(Math.abs(n)/d)
  const rest=Math.abs(n)%d
  const numbers=['zero','one','two','three','four','five','six','seven','eight','nine','ten','eleven','twelve']
  const phrase:string[]=n<0 ? ['minus'] : []
  if(whole || !rest) phrase.push(numbers[whole])
  if(rest) {
    if(whole) phrase.push('and')
    if(voice==='quick') phrase.push(rest+'of'+d)
    else {
      const unit=units[d-1][0].split('-')[1]
      phrase.push(numbers[rest],rest===1 ? unit : unit+'s')
    }
  }
  // Keep every word from the same narrator, including signs and whole numbers.
  return voice==='quick' ? phrase.map(clip=>'fractions/'+clip) : phrase
}
