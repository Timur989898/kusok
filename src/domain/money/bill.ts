import type { Menu } from '../catalog/menu'
import { discountPercent } from './discount'
import { add, div, frac, isZero, mul, sub, sum, ZERO, type Fraction } from './fraction'
import { isFilled, pizzaPrice, splitPizza, type PersonId, type PricedPizza } from './pizza'
import { roundToRubles } from './rounding'

export interface BillInput {
  readonly pizzas: readonly PricedPizza[]
  /** People in the order of their first confirmation, earliest first. Breaks rounding ties. */
  readonly confirmationOrder: readonly PersonId[]
}

/** One person's bill. Amounts are exact, in kopecks; only totalRubles is rounded. */
export interface PersonBill {
  readonly personId: PersonId
  readonly own: Fraction
  readonly orphanSurcharge: Fraction
  readonly subtotal: Fraction
  readonly discount: Fraction
  readonly delivery: Fraction
  readonly total: Fraction
  readonly totalRubles: number
}

export interface Bill {
  readonly filledPizzaIds: readonly string[]
  readonly discountPercent: number
  /** Filled pizzas before the discount. */
  readonly pizzasTotal: Fraction
  /** What the host pays the pizzeria: pizzas after the discount plus delivery. */
  readonly orderTotal: Fraction
  readonly orderTotalRubles: number
  /** Only people with slices in filled pizzas, in confirmation order. */
  readonly people: readonly PersonBill[]
}

/**
 * The bill as if the collection closed right now (DECISIONS.md → деньги).
 * Only filled pizzas count. The discount applies to pizzas only; delivery is added on top
 * and split in proportion to each person's pizza subtotal.
 */
export function computeBill(menu: Menu, input: BillInput): Bill {
  const filled = input.pizzas.filter((pizza) => isFilled(menu, pizza))

  const own = new Map<PersonId, Fraction>()
  const surcharge = new Map<PersonId, Fraction>()
  for (const pizza of filled) {
    for (const [person, share] of splitPizza(menu, pizza)) {
      own.set(person, add(own.get(person) ?? ZERO, share.own))
      surcharge.set(person, add(surcharge.get(person) ?? ZERO, share.orphanSurcharge))
    }
  }

  const percent = discountPercent(menu, filled.length)
  const keep = frac(100 - percent, 100)
  const pizzasTotal = sum(filled.map((pizza) => pizzaPrice(menu, pizza)))
  const delivery = filled.length > 0 ? frac(menu.rules.deliveryFee) : ZERO

  const exact = new Map<PersonId, Omit<PersonBill, 'totalRubles'>>()
  for (const [person, ownPart] of own) {
    const orphanSurcharge = surcharge.get(person) ?? ZERO
    const subtotal = add(ownPart, orphanSurcharge)
    const discounted = mul(subtotal, keep)
    const deliveryShare = isZero(pizzasTotal) ? ZERO : div(mul(delivery, subtotal), pizzasTotal)
    exact.set(person, {
      personId: person,
      own: ownPart,
      orphanSurcharge,
      subtotal,
      discount: sub(subtotal, discounted),
      delivery: deliveryShare,
      total: add(discounted, deliveryShare),
    })
  }

  const totals = new Map([...exact].map(([person, bill]) => [person, bill.total]))
  const rubles = roundToRubles(totals, input.confirmationOrder)
  const orderTotal = add(mul(pizzasTotal, keep), delivery)

  const rank = (person: PersonId): number => {
    const index = input.confirmationOrder.indexOf(person)
    return index === -1 ? Number.MAX_SAFE_INTEGER : index
  }

  return {
    filledPizzaIds: filled.map((pizza) => pizza.id),
    discountPercent: percent,
    pizzasTotal,
    orderTotal,
    orderTotalRubles: [...rubles.values()].reduce((total, value) => total + value, 0),
    people: [...exact.values()]
      .sort((a, b) => rank(a.personId) - rank(b.personId))
      .map((bill) => ({ ...bill, totalRubles: rubles.get(bill.personId) ?? 0 })),
  }
}
