import type { Menu } from '../catalog/menu'
import { isFilled, takenSlices, type PersonId } from '../money'
import type { CollectionState, PizzaWithSlices } from '../model'
import { participants } from './state'

/** Statuses exactly as in docs/STATES.md; the screen shows their Russian names. */
export type PizzaStatus = 'empty' | 'filling' | 'filled' | 'ordered' | 'dropped'
export type SliceStatus = 'free' | 'taken' | 'ordered' | 'orphan' | 'dropped'
export type ParticipantStatus = 'viewer' | 'participant' | 'debtor' | 'no_pizza'

const isOrdered = (state: CollectionState): boolean =>
  state.collection.status === 'awaiting_payment' || state.collection.status === 'paid'

export function pizzaStatus(
  state: CollectionState,
  menu: Menu,
  pizza: PizzaWithSlices,
): PizzaStatus {
  if (state.collection.status === 'open') {
    const taken = takenSlices(pizza)
    if (taken === 0) return 'empty'
    return isFilled(menu, pizza) ? 'filled' : 'filling'
  }
  return isOrdered(state) && isFilled(menu, pizza) ? 'ordered' : 'dropped'
}

export function sliceStatus(
  state: CollectionState,
  menu: Menu,
  pizza: PizzaWithSlices,
  index: number,
): SliceStatus {
  const owner = pizza.slices[index] ?? null
  if (state.collection.status === 'open') return owner === null ? 'free' : 'taken'
  if (pizzaStatus(state, menu, pizza) === 'dropped') return 'dropped'
  return owner === null ? 'orphan' : 'ordered'
}

/**
 * A person's status in a collection. After closing, the host with slices stays a participant:
 * they don't owe themselves — they pay the pizzeria and collect from the others.
 */
export function participantStatus(state: CollectionState, personId: PersonId): ParticipantStatus {
  const hasSlices = participants(state).includes(personId)
  if (state.collection.status === 'open') return hasSlices ? 'participant' : 'viewer'
  if (!hasSlices) return 'viewer'

  const inOrder =
    isOrdered(state) &&
    (state.settlement?.bill.people.some((person) => person.personId === personId) ?? false)
  if (!inOrder) return 'no_pizza'
  return personId === state.collection.hostId ? 'participant' : 'debtor'
}
