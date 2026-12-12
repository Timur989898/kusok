import type { Menu } from '../catalog/menu'
import { computeBill, computeCap, isFilled, type Bill, type PersonId } from '../money'
import type { CollectionState, PizzaId } from '../model'
import { participants } from './state'

/** How one change touched one person's money — the material of their personal log. */
export type MoneyEffect =
  | { readonly kind: 'pizza_filled'; readonly personId: PersonId; readonly pizzaId: PizzaId }
  | {
      readonly kind: 'discount_changed'
      readonly personId: PersonId
      readonly before: number
      readonly after: number
    }
  | {
      readonly kind: 'total_changed'
      readonly personId: PersonId
      readonly before: number
      readonly after: number
    }
  | {
      readonly kind: 'cap_changed'
      readonly personId: PersonId
      readonly before: number
      readonly after: number
    }

const billOf = (menu: Menu, state: CollectionState): Bill =>
  computeBill(menu, { pizzas: state.pizzas, confirmationOrder: participants(state) })

const rublesOf = (bill: Bill, person: PersonId): number =>
  bill.people.find((line) => line.personId === person)?.totalRubles ?? 0

/**
 * Compares money before and after a change for everyone with confirmed slices.
 * Reports only what changed: a pizza of theirs filling, the discount tier, the total, the cap.
 */
export function moneyEffects(
  menu: Menu,
  before: CollectionState,
  after: CollectionState,
): MoneyEffect[] {
  const billBefore = billOf(menu, before)
  const billAfter = billOf(menu, after)
  const filledBefore = new Set(
    before.pizzas.filter((pizza) => isFilled(menu, pizza)).map((pizza) => pizza.id),
  )
  const effects: MoneyEffect[] = []

  for (const person of participants(after)) {
    for (const pizza of after.pizzas) {
      if (isFilled(menu, pizza) && !filledBefore.has(pizza.id) && pizza.slices.includes(person)) {
        effects.push({ kind: 'pizza_filled', personId: person, pizzaId: pizza.id })
      }
    }

    if (billBefore.discountPercent !== billAfter.discountPercent) {
      effects.push({
        kind: 'discount_changed',
        personId: person,
        before: billBefore.discountPercent,
        after: billAfter.discountPercent,
      })
    }

    const totalBefore = rublesOf(billBefore, person)
    const totalAfter = rublesOf(billAfter, person)
    if (totalBefore !== totalAfter) {
      effects.push({
        kind: 'total_changed',
        personId: person,
        before: totalBefore,
        after: totalAfter,
      })
    }

    const capBefore = computeCap(menu, before.pizzas, person).rubles
    const capAfter = computeCap(menu, after.pizzas, person).rubles
    if (capBefore !== capAfter) {
      effects.push({ kind: 'cap_changed', personId: person, before: capBefore, after: capAfter })
    }
  }
  return effects
}
