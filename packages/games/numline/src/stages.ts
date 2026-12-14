/** Each stretch of the road in its own colour, from its first deck on. */
const STAGE_COLOURS: Record<string, string> = {
  Calculator: '#FF7043',
  'First keys': '#f97316',
  Brackets: '#0ea5e9',
  'Powers and roots': '#b45309',
  'Below zero': '#6366f1',
  'Parts of a number': '#ec4899',
  'Letters for numbers': '#10b981',
  'Circles and angles': '#a855f7',
  'Very big, very small': '#ef4444',
  'Chance and data': '#14b8a6',
  'Start again': '#64748b',
}
export const colourOf = (stage: string) => STAGE_COLOURS[stage] ?? '#64748b'
