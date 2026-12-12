import { KOPECKS_PER_RUBLE, type Menu } from '../catalog/menu'
import { discountPercent } from './discount'
import { add, ceil, div, frac, isZero, max, mul, sum, ZERO, type Fraction } from './fraction'
import {
  halfIndex,
  isFilled,
  pizzaPrice,
  splitPizza,
  takenSlices,
  type PersonId,
  type PricedPizza,
} from './pizza'

/** Stands for "somebody else" in imagined slices; never a real person id. */
const SOMEONE_ELSE = '\u0000someone-else'

const shareTotal = (share: { own: Fraction; orphanSurcharge: Fraction } | undefined): Fraction =>
  share ? add(share.own, share.orphanSurcharge) : ZERO

/**
 * The most a person can pay for an unfilled pizza if it fills: others take just enough free slices
 * to reach the minimum, placed where the person's orphan share is the largest.
 * Doesn't cover a later change of an empty neighbour half — DECISIONS.md lists that exception.
 */
export function worstShareIfFilled(menu: Menu, pizza: PricedPizza, person: PersonId): Fraction {
  if (isFilled(menu, pizza)) return shareTotal(splitPizza(menu, pizza).get(person))

  const free: [number[], number[]] = [[], []]
  pizza.slices.forEach((owner, index) => {
    if (owner === null) free[halfIndex(menu, index)].push(index)
  })
  const needed = menu.rules.minSlicesToOrder - takenSlices(pizza)

  let worst: Fraction | undefined
  for (let inFirst = 0; inFirst <= Math.min(needed, free[0].length); inFirst += 1) {
    const inSecond = needed - inFirst
    if (inSecond > free[1].length) continue
    const imagined = new Set([...free[0].slice(0, inFirst), ...free[1].slice(0, inSecond)])
    const slices = pizza.slices.map((owner, index) => (imagined.has(index) ? SOMEONE_ELSE : owner))
    const share = shareTotal(splitPizza(menu, { ...pizza, slices }).get(person))
    worst = worst ? max(worst, share) : share
  }
  return worst ?? ZERO
}

export interface Cap {
  /** Exact, in kopecks. */
  readonly exact: Fraction
  /** What we promise on screen: «не больше N ₽». */
  readonly rubles: number
}

/**
 * The most a person can end up paying from the current state (DECISIONS.md → «не больше X ₽»).
 * Filled pizzas can only get cheaper for them; each unfilled pizza with their slices may or may not fill.
 * Every combination is checked: a small extra pizza can lift the discount tier and lower the total,
 * so "all of them fill" is not always the worst case. Nobody else's pizza is assumed to fill.
 */
export function computeCap(menu: Menu, pizzas: readonly PricedPizza[], person: PersonId): Cap {
  const hasSlice = (pizza: PricedPizza): boolean => pizza.slices.includes(person)
  const filled = pizzas.filter((pizza) => isFilled(menu, pizza))
  const pending = pizzas.filter((pizza) => !isFilled(menu, pizza) && hasSlice(pizza))

  const filledShare = sum(filled.map((pizza) => shareTotal(splitPizza(menu, pizza).get(person))))
  const filledTotal = sum(filled.map((pizza) => pizzaPrice(menu, pizza)))
  const pendingShares = pending.map((pizza) => worstShareIfFilled(menu, pizza, person))
  const pendingPrices = pending.map((pizza) => pizzaPrice(menu, pizza))
  const fee = frac(menu.rules.deliveryFee)

  let worst = ZERO
  for (let mask = 0; mask < 1 << pending.length; mask += 1) {
    let subtotal = filledShare
    let pizzasTotal = filledTotal
    let count = filled.length
    pending.forEach((_, index) => {
      if (mask & (1 << index)) {
        subtotal = add(subtotal, pendingShares[index] ?? ZERO)
        pizzasTotal = add(pizzasTotal, pendingPrices[index] ?? ZERO)
        count += 1
      }
    })
    if (isZero(subtotal)) continue
    const keep = frac(100 - discountPercent(menu, count), 100)
    const total = add(mul(subtotal, keep), div(mul(fee, subtotal), pizzasTotal))
    worst = max(worst, total)
  }

  return { exact: worst, rubles: Number(ceil(div(worst, frac(KOPECKS_PER_RUBLE)))) }
}
