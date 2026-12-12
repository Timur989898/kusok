import type { Menu } from '../catalog/menu'
import type { PersonId } from '../money'
import type {
  CollectionState,
  Confirmation,
  Pizza,
  PizzaWithSlices,
  Timestamp,
  Collection,
} from '../model'

/** "Now" on the collection's clock: real time shifted by forward-only time travel. */
export const collectionNow = (collection: Collection, realNow: Timestamp): Timestamp =>
  realNow + collection.clockOffset

export const isDeadlinePassed = (state: CollectionState, now: Timestamp): boolean =>
  now >= state.collection.deadlineAt

/** Slices, pizzas and confirmations change only while the collection is open and before the deadline. */
export const isAcceptingChanges = (state: CollectionState, now: Timestamp): boolean =>
  state.collection.status === 'open' && !isDeadlinePassed(state, now)

export function halfSlices(
  menu: Menu,
  pizza: PizzaWithSlices,
  half: 0 | 1,
): readonly (PersonId | null)[] {
  const size = menu.rules.slicesPerHalf
  return pizza.slices.slice(half * size, (half + 1) * size)
}

export const takenCount = (slices: readonly (PersonId | null)[]): number =>
  slices.filter((owner) => owner !== null).length

/** People with at least one confirmed slice, in the order of their first confirmation. */
export function participants(state: CollectionState): PersonId[] {
  const seen = new Set<PersonId>()
  for (const confirmation of state.confirmations) seen.add(confirmation.personId)
  return [...seen]
}

/** Lays confirmations onto pizzas: who owns which slice. */
export function withSlices(
  menu: Menu,
  pizzas: readonly Pizza[],
  confirmations: readonly Confirmation[],
): PizzaWithSlices[] {
  const owners = new Map<string, PersonId>()
  for (const confirmation of confirmations) {
    for (const slice of confirmation.slices) {
      owners.set(`${slice.pizzaId}:${slice.index}`, confirmation.personId)
    }
  }
  return pizzas.map((pizza) => ({
    ...pizza,
    slices: Array.from(
      { length: menu.rules.slicesPerPizza },
      (_, index) => owners.get(`${pizza.id}:${index}`) ?? null,
    ),
  }))
}
