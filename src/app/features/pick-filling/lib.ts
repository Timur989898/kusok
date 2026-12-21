import {
  fillingsWithFreeHalf,
  MENU,
  type CollectionState,
  type MenuItemId,
  type PizzaId,
} from '@/domain'

/** Fillings that can't start a new half now, each with the number of the pizza to take slices in. */
export function busyFillings(
  state: CollectionState | undefined,
  exceptPizzaId?: PizzaId,
): Map<MenuItemId, number> {
  const busy = new Map<MenuItemId, number>()
  if (!state) return busy
  for (const [id, half] of fillingsWithFreeHalf(state, MENU, exceptPizzaId)) {
    const pizza = state.pizzas.find((candidate) => candidate.id === half.pizzaId)
    if (pizza) busy.set(id, pizza.number)
  }
  return busy
}
