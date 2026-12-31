import { atom, type Atom } from './elements'
import { positiveIons } from './ionData'

// This is a charge-counting model. It does not predict an ion's stability.
// Include one extra counter where PubChem lists a positive electron affinity.
// https://pubchem.ncbi.nlm.nih.gov/rest/pug/periodictable/JSON
const affinity=new Set('H Li B C O F Na Al Si P S Cl K Sc Ti V Cr Fe Co Ni Cu Ga Ge As Se Br Rb Y Zr Nb Mo Tc Ru Rh Pd Ag In Sn Sb Te I Cs La Ce Ta W Re Os Ir Pt Au Tl Pb Bi Po At Fr'.split(' '))
// Also model the electron totals of common anions in ionic compounds.
// https://www2.chemistry.msu.edu/courses/cem151/chap2lect_2020.pdf
const compound:Record<string, number>={N:3,O:2,P:3,S:2,As:3,Se:2,Te:2}
export const maxElectrons=(el:Atom)=>el.z+(compound[el.symbol]??Number(affinity.has(el.symbol)))
export const charge=(el:Atom)=>el.z-el.electrons
export const hasShells=(el:Atom)=>el.electrons===0 || el.shells.length>0
export const signed=(n:number)=>n===0?'0':(n<0?'−':'+')+Math.abs(n)

export function ionSymbol(el:Atom) {
  const q=charge(el)
  if(!q) return el.symbol
  const magnitude=Math.abs(q)===1?'':String(Math.abs(q)).replace(/\d/g,d=>'⁰¹²³⁴⁵⁶⁷⁸⁹'[+d])
  return el.symbol+magnitude+(q<0?'⁻':'⁺')
}

function distribution(el:Atom,electrons:number) {
  const q=el.z-electrons
  const neutral=atom(el.z)
  if(!q) return neutral.shells
  if(!electrons) return []
  if(q>0) return positiveIons[el.z-1]?.[q-1]??[]
  // For the main-group examples above the extra electrons occupy the
  // outer shell. Leave other anions in the counting view only.
  if(el.group===1 || (el.group && el.group>=13 && el.group<=17)) {
    const counts=neutral.shells.slice()
    counts[counts.length-1]-=q
    return counts
  }
  return []
}

export function withElectrons(el:Atom,electrons:number):Atom|undefined {
  if(!Number.isInteger(electrons) || electrons<0 || electrons>maxElectrons(el)) return
  if(electrons===el.electrons) return el
  return {...el,electrons,shells:distribution(el,electrons)}
}
