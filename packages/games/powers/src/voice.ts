import { numberToClips, decimalReading, reading } from '@renderblocks/kernel'
import { decimal, type Value } from './rules'

/**
 * A number in the number voice. One below one is said as the decimal that is
 * shown for it, digit by digit (1/8: "zero point one two five"); a decimal
 * that never ends, as far as it is shown (1/3: "zero point three three three
 * three").
 */
export function clipsOf(v: Value): string[] {
  const d = decimal(v)
  if (!d) return numberToClips(v.num)
  const [whole, digits] = d.text.replace('…', '').split('.')
  return [...numberToClips(BigInt(whole.replace(/,/g, ''))), 'point', ...[...digits].flatMap((x) => numberToClips(BigInt(x)))]
}

/** Use the exact same decimal string as the display, including leading zeros.
 * The visible fraction is a second representation, never a speech prompt. */
export function quickClips(v: Value): string[] {
  const d = decimal(v)
  return d ? decimalReading(d.text) : reading(v.num)
}
