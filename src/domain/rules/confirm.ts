import type { Menu } from '../catalog/menu'
import { halfIndex, type PersonId } from '../money'
import type { CollectionState, SliceRef, SliceRequest, Timestamp } from '../model'
import { fail, ok, type Result } from '../result'
import { LIMITS } from './limits'
import { isAcceptingChanges, participants } from './state'

/**
 * A confirmation takes all requested slices or none (DECISIONS.md → двое нажали на один кусок).
 * A slice whose half got another filling after it was picked stops the whole confirmation too.
 * Returns the slices to take, without duplicates.
 */
export function canConfirm(
  state: CollectionState,
  menu: Menu,
  personId: PersonId,
  requested: readonly SliceRequest[],
  now: Timestamp,
): Result<SliceRef[]> {
  if (!isAcceptingChanges(state, now)) return fail('COLLECTION_CLOSED')

  const unique = new Map<string, SliceRequest>()
  for (const slice of requested) unique.set(`${slice.pizzaId}:${slice.index}`, slice)
  const slices = [...unique.values()]
  if (slices.length === 0) return fail('EMPTY_CART')

  const changed: SliceRef[] = []
  const taken: SliceRef[] = []
  for (const { pizzaId, index, menuItemId } of slices) {
    const pizza = state.pizzas.find((candidate) => candidate.id === pizzaId)
    const inRange = Number.isInteger(index) && index >= 0 && index < menu.rules.slicesPerPizza
    if (!pizza || !inRange) return fail('UNKNOWN_SLICE', { slice: { pizzaId, index } })
    if (menuItemId !== undefined && pizza.halves[halfIndex(menu, index)] !== menuItemId) {
      changed.push({ pizzaId, index })
    }
    if (pizza.slices[index] !== null) taken.push({ pizzaId, index })
  }
  if (changed.length > 0) return fail('SLICE_CHANGED', { slices: changed })
  if (taken.length > 0) return fail('SLICE_TAKEN', { slices: taken })

  const people = participants(state)
  if (!people.includes(personId) && people.length >= LIMITS.participants) {
    return fail('PARTICIPANT_LIMIT', { limit: LIMITS.participants })
  }
  return ok(slices.map(({ pizzaId, index }) => ({ pizzaId, index })))
}
