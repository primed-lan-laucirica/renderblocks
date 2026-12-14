import { describe, expect, it } from 'vitest'
import type { KeyId } from './keys'
import { run, view } from './machine'

const k = (s: string) => s.split(/\s+/).filter(Boolean) as KeyId[]
const shows = (keys: string) => {
  const v = view(run(k(keys)))
  return `${v.top.join('')} | ${v.bottom}`
}

describe('the calculator', () => {
  it('adds, takes away, times and divides', () => {
    expect(shows('4 6 sub 2 3 enter')).toBe('46-23 | 23.')
    expect(shows('8 1 add 5 7 enter')).toBe('81+57 | 138.')
    expect(shows('7 mul 8 enter')).toBe('7*8 | 56.')
    expect(shows('5 6 div 8 enter')).toBe('56/8 | 7.')
    expect(shows('1 div 4 enter')).toBe('1/4 | 0.25')
    expect(shows('1 div 3 enter')).toBe('1/3 | 0.333333333')
    expect(shows('2 div 3 enter')).toBe('2/3 | 0.666666667')
  })
  it('writes over what is under the cursor', () => {
    expect(shows('4 6 sub 2 3 left left left left 1 right right 6 enter')).toBe('41-26 | 15.')
  })
  it('does times before plus, and brackets first', () => {
    expect(shows('2 add 3 mul 4 enter')).toBe('2+3*4 | 14.')
    expect(shows('lpar 2 add 3 rpar mul 4 enter')).toBe('(2+3)*4 | 20.')
    expect(shows('neg 3 sq enter')).toBe('⁻3² | -9.')
  })
  it('squares, powers and roots', () => {
    expect(shows('3 0 sq enter')).toBe('30² | 900.')
    expect(shows('2 2 pow 3 enter')).toBe('22^3 | 10648.')
    expect(shows('2nd sq 1 4 4 enter')).toBe('√(144 | 12.')
    expect(shows('3 2nd pow 6 4 enter')).toBe('3ˣ√64 | 4.')
    expect(shows('4 inv enter')).toBe('4⁻¹ | 0.25')
  })
  it('carries on from the answer', () => {
    expect(shows('5 enter add 1 enter')).toBe('Ans+1 | 6.')
    expect(shows('5 enter add 1 enter enter enter')).toBe('Ans+1 | 8.')
  })
  it('keeps fractions as fractions', () => {
    expect(shows('1 abc 2 add 1 abc 3 enter')).toBe('1⌟2+1⌟3 | 5/6')
    expect(shows('3 abc 4 add 3 abc 4 enter')).toBe('3⌟4+3⌟4 | 1␣1/2')
    expect(shows('1 abc 2 2nd prb enter')).toBe('1⌟2►F◄►D | 0.5')
  })
  it('remembers', () => {
    expect(shows('1 5 sto enter clear memvar enter mul 2 enter')).toBe('A*2 | 30.')
  })
  it('knows angles, logs and chance', () => {
    expect(shows('sin 3 0 enter')).toBe('sin(30 | 0.5')
    expect(shows('cos 6 0 rpar enter')).toBe('cos(60) | 0.5')
    expect(shows('log 1 0 0 0 enter')).toBe('log(1000 | 3.')
    expect(shows('2nd log 3 enter')).toBe('10^(3 | 1000.')
    expect(shows('5 prb right right enter enter')).toBe('5! | 120.')
    expect(shows('pi enter')).toBe('π | 3.141592654')
  })
  it('follows the notes in the guide', () => {
    expect(shows('3 lpar 4 add 3 rpar enter')).toBe('3(4+3) | 21.')
    expect(shows('neg 5 sq enter')).toBe('⁻5² | -25.')
    expect(shows('lpar neg 5 rpar sq enter')).toBe('(⁻5)² | 25.')
    expect(shows('dot 1 4 7 2nd dot 2 enter')).toBe('.147 | 0.15')
    expect(shows('dot 1 4 7 2nd dot 5 enter')).toBe('.147 | 0.14700')
  })
  it('starts a line with the last answer when a sign comes first', () => {
    expect(shows('6 enter clear mul 7 enter')).toBe('Ans*7 | 42.')
    expect(shows('9 enter sq enter enter')).toBe('Ans² | 6561.')
  })
  it('repeats a constant', () => {
    expect(shows('2nd div add 5 enter clear 1 0 enter')).toBe('10+5 | 15.')
    expect(shows('2nd div add 5 enter clear 1 0 enter enter enter')).toBe('Ans+5 | 25.')
  })
  it('clears from the cursor on, deletes, and pushes in', () => {
    expect(shows('2 1 5 9 5 left left clear')).toBe('215 | ')
    expect(shows('4 5 6 9 add 2 8 5 left left left left left left del')).toBe('459+285 | ')
    expect(shows('4 5 9 add 2 8 5 left left 2nd del 6')).toBe('459+2685 | ')
    expect(shows('1 2 del del 3')).toBe('3 | ')
  })
  it('says what went wrong', () => {
    expect(shows('1 div 0 enter')).toBe('DIVIDE BY 0 | Error')
    expect(shows('7 add enter')).toBe('SYNTAX | Error')
    expect(shows('statvar')).toBe('STAT | Error')
    expect(shows('7 add enter clear 2 enter')).toBe('7+2 | 9.')
  })
})
