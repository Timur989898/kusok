import type { Menu } from '../catalog/menu'
import type { PersonId } from '../money'
import type { CollectionState, SliceRef, Timestamp } from '../model'
import { fail, ok, type Result } from '../result'
import { LIMITS } from './limits'
import { isAcceptingChanges, participants } from './state'

/**
 * A confirmation takes all requested slices or none (DECISIONS.md → двое нажали на один кусок).
 * Returns the slices to take, without duplicates.
 */
export function canConfirm(
  state: CollectionState,
  menu: Menu,
  personId: PersonId,
  requested: readonly SliceRef[],
  now: Timestamp,
): Result<SliceRef[]> {
  if (!isAcceptingChanges(state, now)) return fail('COLLECTION_CLOSED')

  const unique = new Map<string, SliceRef>()
  for (const slice of requested) unique.set(`${slice.pizzaId}:${slice.index}`, slice)
  const slices = [...unique.values()]
  if (slices.length === 0) return fail('EMPTY_CART')

  const taken: SliceRef[] = []
  for (const slice of slices) {
    const pizza = state.pizzas.find((candidate) => candidate.id === slice.pizzaId)
    const inRange =
      Number.isInteger(slice.index) && slice.index >= 0 && slice.index < menu.rules.slicesPerPizza
    if (!pizza || !inRange) return fail('UNKNOWN_SLICE', { slice })
    if (pizza.slices[slice.index] !== null) taken.push(slice)
  }
  if (taken.length > 0) return fail('SLICE_TAKEN', { slices: taken })

  const people = participants(state)
  if (!people.includes(personId) && people.length >= LIMITS.participants) {
    return fail('PARTICIPANT_LIMIT', { limit: LIMITS.participants })
  }
  return ok(slices)
}
