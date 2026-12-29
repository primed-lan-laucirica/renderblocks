import { decimalReading, reading, type NumberVoice } from '@renderblocks/kernel'
import { decimal, type Value } from './rules'

/**
 * A number in the number voice. One below one is said as the decimal that is
 * shown for it, digit by digit (1/8: "zero point one two five"); a decimal
 * that never ends, as far as it is shown (1/3: "zero point three three three
 * three").
 */
export function clipsOf(v: Value, voice: NumberVoice = 'classic'): string[] {
  const d = decimal(v)
  return d ? decimalReading(d.text, voice) : reading(v.num, 0, voice)
}
