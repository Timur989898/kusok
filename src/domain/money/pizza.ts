import { menuItem, type Menu, type MenuItemId } from '../catalog/menu'
import { add, div, frac, min, mul, sub, type Fraction } from './fraction'

export type PersonId = string

/** What money math needs to know about a pizza. */
export interface PricedPizza {
  readonly id: string
  /** The same id twice means a whole pizza. */
  readonly halves: readonly [MenuItemId, MenuItemId]
  /** Confirmed owner per slice: indexes 0–3 belong to halves[0], 4–7 to halves[1]; null — free. */
  readonly slices: readonly (PersonId | null)[]
}

/** One person's part of a filled pizza: their own slices plus their part of the orphan slices. */
export interface PizzaShare {
  readonly own: Fraction
  readonly orphanSurcharge: Fraction
}

export const halfIndex = (menu: Menu, slice: number): 0 | 1 =>
  slice < menu.rules.slicesPerHalf ? 0 : 1

/** A slice costs 1/8 of the pizza it comes from, whatever the other half is. */
export const slicePrice = (menu: Menu, id: MenuItemId): Fraction =>
  frac(menuItem(menu, id).price, menu.rules.slicesPerPizza)

/** A pizza of two halves costs half of one price plus half of the other. */
export const pizzaPrice = (menu: Menu, pizza: PricedPizza): Fraction =>
  add(
    frac(menuItem(menu, pizza.halves[0]).price, 2),
    frac(menuItem(menu, pizza.halves[1]).price, 2),
  )

export const takenSlices = (pizza: PricedPizza): number =>
  pizza.slices.filter((owner) => owner !== null).length

export const isFilled = (menu: Menu, pizza: PricedPizza): boolean =>
  takenSlices(pizza) >= menu.rules.minSlicesToOrder

/**
 * Splits a filled pizza between the owners of its slices (DECISIONS.md → ничьи куски).
 * An orphan slice costs as much as a slice of its own half. The cheapest-slice part of it is shared by
 * all owners in proportion to their slices; the premium of an expensive half — by that half's owners.
 * The shares always add up to the pizza price.
 */
export function splitPizza(menu: Menu, pizza: PricedPizza): Map<PersonId, PizzaShare> {
  if (!isFilled(menu, pizza))
    throw new Error(`Pizza ${pizza.id} is not filled; only filled pizzas are split`)

  const prices = [slicePrice(menu, pizza.halves[0]), slicePrice(menu, pizza.halves[1])] as const
  const cheapest = min(prices[0], prices[1])
  const orphans: [number, number] = [0, 0]
  const takenInHalf: [number, number] = [0, 0]
  const owned = new Map<PersonId, [number, number]>()

  pizza.slices.forEach((owner, index) => {
    const half = halfIndex(menu, index)
    if (owner === null) {
      orphans[half] += 1
      return
    }
    takenInHalf[half] += 1
    const counts = owned.get(owner) ?? [0, 0]
    counts[half] += 1
    owned.set(owner, counts)
  })

  const taken = takenInHalf[0] + takenInHalf[1]
  const totalOrphans = orphans[0] + orphans[1]
  const shares = new Map<PersonId, PizzaShare>()

  for (const [person, counts] of owned) {
    const slices = counts[0] + counts[1]
    const own = add(mul(prices[0], frac(counts[0])), mul(prices[1], frac(counts[1])))
    let orphanSurcharge = div(mul(cheapest, frac(totalOrphans * slices)), frac(taken))

    for (const half of [0, 1] as const) {
      const premium = sub(prices[half], cheapest)
      if (orphans[half] > 0 && premium.n > 0n && counts[half] > 0) {
        const halfPremium = mul(premium, frac(orphans[half] * counts[half]))
        orphanSurcharge = add(orphanSurcharge, div(halfPremium, frac(takenInHalf[half])))
      }
    }

    shares.set(person, { own, orphanSurcharge })
  }

  return shares
}
