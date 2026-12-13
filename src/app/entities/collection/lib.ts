import {
  participants,
  type CollectionId,
  type CollectionState,
  type CollectionStatus,
  type PersonId,
  type PizzaWithSlices,
} from '@/domain'
import type { StickerTone } from '@/app/shared/ui/tones'

/** «Мои»: collections I host or have confirmed slices in. */
export const isMember = (state: CollectionState, personId: PersonId): boolean =>
  state.collection.hostId === personId || participants(state).includes(personId)

export const COLLECTION_TONE: Readonly<Record<CollectionStatus, StickerTone>> = {
  open: 'accent',
  awaiting_payment: 'me',
  paid: 'ok',
  failed: 'muted',
  cancelled: 'muted',
}

export const statusesOf = (
  states: readonly CollectionState[],
): Map<CollectionId, CollectionStatus> =>
  new Map(states.map((state) => [state.collection.id, state.collection.status]))

/** Collections that were «Идёт сбор» at the last look and aren't any more: closed, failed, cancelled. */
export const justClosed = (
  before: ReadonlyMap<CollectionId, CollectionStatus>,
  states: readonly CollectionState[],
): CollectionState[] =>
  states.filter(
    (state) => before.get(state.collection.id) === 'open' && state.collection.status !== 'open',
  )

const samePizza = (a: PizzaWithSlices, b: PizzaWithSlices): boolean =>
  a.number === b.number &&
  a.halves[0] === b.halves[0] &&
  a.halves[1] === b.halves[1] &&
  a.slices.length === b.slices.length &&
  a.slices.every((owner, index) => owner === b.slices[index])

/**
 * Keeps unchanged pizzas as the very same objects after a refetch. A pizza component gets the same
 * prop and doesn't re-render, so a slice taken in one pizza doesn't repaint the whole board.
 */
export function reuseUnchanged(
  previous: CollectionState | undefined,
  next: CollectionState,
): CollectionState {
  if (!previous || previous.collection.id !== next.collection.id) return next
  const old = new Map(previous.pizzas.map((pizza) => [pizza.id, pizza]))
  return {
    ...next,
    pizzas: next.pizzas.map((pizza) => {
      const before = old.get(pizza.id)
      return before && samePizza(before, pizza) ? before : pizza
    }),
  }
}
