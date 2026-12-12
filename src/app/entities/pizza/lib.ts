import {
  sliceStatus,
  type CollectionState,
  type Menu,
  type PersonId,
  type PizzaWithSlices,
} from '@/domain'

/** How a slice looks for me (CLAUDE.md → Интерфейс): always color plus a shape or pattern. */
export type SliceLook = 'free' | 'cart' | 'mine' | 'taken' | 'conflict' | 'orphan' | 'dropped'

export const sliceKey = (pizzaId: string, index: number): string => `${pizzaId}:${index}`

/**
 * Puts the public slice status (docs/STATES.md) together with my private cart:
 * a free slice in my cart is «в корзине», a taken one in my cart is a conflict.
 */
export function sliceLook(
  state: CollectionState,
  menu: Menu,
  pizza: PizzaWithSlices,
  index: number,
  me: PersonId,
  cart: ReadonlySet<string>,
): SliceLook {
  const owner = pizza.slices[index] ?? null
  const status = sliceStatus(state, menu, pizza, index)
  if (status === 'dropped' || status === 'orphan') return status
  if (status === 'ordered') return owner === me ? 'mine' : 'taken'
  const inCart = cart.has(sliceKey(pizza.id, index))
  if (owner === null) return inCart ? 'cart' : 'free'
  if (owner === me) return 'mine'
  return inCart ? 'conflict' : 'taken'
}
