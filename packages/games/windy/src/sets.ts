/** Windy uses the same complete number sets as LavaBlocks.
 * A character needs at least one block, so only positive ranges apply. */
import { defaultRange, MAX_MEMBERS, rangesFor, sameRange, spawnNumbers, type NumberRange, type SetId } from '@renderblocks/lava/sets'

export { ALL_SETS, MAX_MEMBERS, isCubeSet, sameRange, type NumberRange, type SetId } from '@renderblocks/lava/sets'

export const lineupRanges = (set: SetId) => rangesFor(set, MAX_MEMBERS, true)

export function rangeForSet(set: SetId, previous: NumberRange): NumberRange {
  const preferred = defaultRange(set) ?? previous
  const ranges = lineupRanges(set)
  return ranges.find(r => sameRange(r, preferred)) ?? ranges.find(r => r.to >= preferred.to) ?? ranges[ranges.length - 1]
}

export function lineupFor(set: SetId, range: NumberRange): number[] {
  const from = Math.max(1, Math.min(range.from, range.to))
  const to = Math.max(range.from, range.to)
  return to < 1 ? [] : spawnNumbers(set, { from, to })
}

export const rangeLabel = (r: NumberRange) => `${r.from.toLocaleString('en-US')}–${r.to.toLocaleString('en-US')}`
