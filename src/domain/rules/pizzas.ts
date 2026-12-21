import type { Menu, MenuItem, MenuItemId } from '../catalog/menu'
import type { CollectionState, PizzaId, PizzaWithSlices, Timestamp } from '../model'
import { fail, ok, type Result } from '../result'
import { LIMITS } from './limits'
import { halfSlices, isAcceptingChanges, takenCount } from './state'

export interface HalfRef {
  readonly pizzaId: PizzaId
  readonly half: 0 | 1
}

type Halves = readonly [MenuItemId, MenuItemId]

const findItem = (menu: Menu, id: MenuItemId): MenuItem | undefined =>
  menu.items.find((item) => item.id === id)

/** Both fillings exist, and a pizza of two different halves only uses fillings sold as halves. */
export function validateHalves(menu: Menu, halves: Halves): Result<Halves> {
  const items = halves.map((id) => findItem(menu, id))
  const missing = halves.find((_, index) => !items[index])
  if (missing !== undefined) return fail('UNKNOWN_MENU_ITEM', { menuItemId: missing })
  const wholeOnly = items.find((item) => item && !item.halfAllowed)
  if (halves[0] !== halves[1] && wholeOnly) {
    return fail('HALF_NOT_ALLOWED', { menuItemId: wholeOnly.id })
  }
  return ok(halves)
}

/** Can its halves get different fillings? Not if it is made of a whole-only filling like Гавайская. */
const isSplittable = (menu: Menu, pizza: PizzaWithSlices): boolean =>
  pizza.halves.every((id) => findItem(menu, id)?.halfAllowed === true)

const pizzaIsEmpty = (pizza: PizzaWithSlices): boolean => takenCount(pizza.slices) === 0

export const findEmptyPizza = (
  state: CollectionState,
  exceptPizzaId?: PizzaId,
): PizzaWithSlices | undefined =>
  state.pizzas.find((pizza) => pizza.id !== exceptPizzaId && pizzaIsEmpty(pizza))

/** A half with no confirmed slices that can get another filling. */
export function findEmptyHalf(state: CollectionState, menu: Menu): HalfRef | undefined {
  for (const pizza of state.pizzas) {
    if (!isSplittable(menu, pizza)) continue
    for (const half of [0, 1] as const) {
      if (takenCount(halfSlices(menu, pizza, half)) === 0) return { pizzaId: pizza.id, half }
    }
  }
  return undefined
}

/** An existing half of this filling that still has free slices, outside the given pizza. */
export function findFreeHalfOf(
  state: CollectionState,
  menu: Menu,
  menuItemId: MenuItemId,
  exceptPizzaId?: PizzaId,
): HalfRef | undefined {
  for (const pizza of state.pizzas) {
    if (pizza.id === exceptPizzaId) continue
    for (const half of [0, 1] as const) {
      const slices = halfSlices(menu, pizza, half)
      if (pizza.halves[half] === menuItemId && takenCount(slices) < slices.length) {
        return { pizzaId: pizza.id, half }
      }
    }
  }
  return undefined
}

/**
 * Fillings that can't start a new half right now, each with its half that still has free slices.
 * The screen greys them out up front instead of waiting for canAddPizza or canChangeHalves to refuse.
 */
export function fillingsWithFreeHalf(
  state: CollectionState,
  menu: Menu,
  exceptPizzaId?: PizzaId,
): Map<MenuItemId, HalfRef> {
  const busy = new Map<MenuItemId, HalfRef>()
  for (const item of menu.items) {
    const free = findFreeHalfOf(state, menu, item.id, exceptPizzaId)
    if (free) busy.set(item.id, free)
  }
  return busy
}

/**
 * Anyone may add a pizza, but never more than the limit, and never split eaters across pizzas
 * (DECISIONS.md → две недобранные пиццы): no new pizza while an empty pizza or an empty half exists,
 * and no new half of a filling while an existing half of it has free slices. A whole-only pizza
 * (Гавайская) can't use an empty half, so only an empty pizza stops it.
 */
export function canAddPizza(
  state: CollectionState,
  menu: Menu,
  halves: Halves,
  now: Timestamp,
): Result<void> {
  if (!isAcceptingChanges(state, now)) return fail('COLLECTION_CLOSED')
  if (state.pizzas.length >= LIMITS.pizzas) return fail('PIZZA_LIMIT', { limit: LIMITS.pizzas })

  const valid = validateHalves(menu, halves)
  if (!valid.ok) return valid

  const emptyPizza = findEmptyPizza(state)
  if (emptyPizza) return fail('EMPTY_PIZZA_EXISTS', { pizzaId: emptyPizza.id })

  const wholeOnly = findItem(menu, halves[0])?.halfAllowed === false
  const emptyHalf = wholeOnly ? undefined : findEmptyHalf(state, menu)
  if (emptyHalf) return fail('EMPTY_HALF_EXISTS', { ...emptyHalf })

  for (const menuItemId of new Set(halves)) {
    const free = findFreeHalfOf(state, menu, menuItemId)
    if (free) return fail('FREE_SLOTS_EXIST', { ...free, menuItemId })
  }
  return ok(undefined)
}

/**
 * Change the fillings of a pizza. Only halves without confirmed slices may change, and the
 * new filling follows the same rule against splitting as a new pizza.
 */
export function canChangeHalves(
  state: CollectionState,
  menu: Menu,
  pizzaId: PizzaId,
  halves: Halves,
  now: Timestamp,
): Result<void> {
  if (!isAcceptingChanges(state, now)) return fail('COLLECTION_CLOSED')
  const pizza = state.pizzas.find((candidate) => candidate.id === pizzaId)
  if (!pizza) return fail('PIZZA_NOT_FOUND', { pizzaId })

  const valid = validateHalves(menu, halves)
  if (!valid.ok) return valid

  const changed = ([0, 1] as const).filter((half) => halves[half] !== pizza.halves[half])
  for (const half of changed) {
    if (takenCount(halfSlices(menu, pizza, half)) > 0) {
      return fail('HALF_NOT_EMPTY', { pizzaId, half })
    }
  }

  for (const menuItemId of new Set(changed.map((half) => halves[half]))) {
    const free = findFreeHalfOf(state, menu, menuItemId, pizzaId)
    if (free) return fail('FREE_SLOTS_EXIST', { ...free, menuItemId })
  }
  return ok(undefined)
}

/**
 * Re-fill one half. The other half comes from the current state, not from the caller's snapshot:
 * two people re-filling different halves at once don't overwrite each other.
 */
export function canRetypeHalf(
  state: CollectionState,
  menu: Menu,
  pizzaId: PizzaId,
  half: 0 | 1,
  menuItemId: MenuItemId,
  now: Timestamp,
): Result<Halves> {
  if (!isAcceptingChanges(state, now)) return fail('COLLECTION_CLOSED')
  const pizza = state.pizzas.find((candidate) => candidate.id === pizzaId)
  if (!pizza) return fail('PIZZA_NOT_FOUND', { pizzaId })
  const halves: Halves = half === 0 ? [menuItemId, pizza.halves[1]] : [pizza.halves[0], menuItemId]
  const check = canChangeHalves(state, menu, pizzaId, halves, now)
  return check.ok ? ok(halves) : check
}

/** Only a pizza without confirmed slices can be removed — by anyone. */
export function canDeletePizza(
  state: CollectionState,
  pizzaId: PizzaId,
  now: Timestamp,
): Result<void> {
  if (!isAcceptingChanges(state, now)) return fail('COLLECTION_CLOSED')
  const pizza = state.pizzas.find((candidate) => candidate.id === pizzaId)
  if (!pizza) return fail('PIZZA_NOT_FOUND', { pizzaId })
  if (!pizzaIsEmpty(pizza)) return fail('PIZZA_NOT_EMPTY', { pizzaId })
  return ok(undefined)
}
