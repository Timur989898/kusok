import {
  halfIndex,
  type CollectionState,
  type Menu,
  type MenuItemId,
  type SliceRef,
} from '@/domain'

/** A slice in someone's cart, with the filling it had when it was picked. */
export interface CartSlice extends SliceRef {
  readonly menuItemId: MenuItemId
}

export const cartKey = (personId: string, collectionId: string): string =>
  `${personId}:${collectionId}`

const same = (a: SliceRef, b: SliceRef): boolean => a.pizzaId === b.pizzaId && a.index === b.index

/** A tap on a slice puts it in the cart or takes it out. */
export const toggleSlice = (items: readonly CartSlice[], slice: CartSlice): CartSlice[] =>
  items.some((item) => same(item, slice))
    ? items.filter((item) => !same(item, slice))
    : [...items, slice]

/**
 * Drops slices whose pizza is gone or whose half got another filling (DECISIONS.md: they fall out of
 * the cart). Slices someone else confirmed stay — they are shown as a conflict until fixed.
 */
export function pruneCart(
  items: readonly CartSlice[],
  state: CollectionState,
  menu: Menu,
): { kept: CartSlice[]; dropped: CartSlice[] } {
  const kept: CartSlice[] = []
  const dropped: CartSlice[] = []
  for (const item of items) {
    const pizza = state.pizzas.find((candidate) => candidate.id === item.pizzaId)
    const filling = pizza?.halves[halfIndex(menu, item.index)]
    if (filling === item.menuItemId) kept.push(item)
    else dropped.push(item)
  }
  return { kept, dropped }
}

/** Cart slices that somebody has confirmed in the meantime. */
export const takenInCart = (items: readonly CartSlice[], state: CollectionState): CartSlice[] =>
  items.filter((item) => {
    const pizza = state.pizzas.find((candidate) => candidate.id === item.pizzaId)
    return (pizza?.slices[item.index] ?? null) !== null
  })
