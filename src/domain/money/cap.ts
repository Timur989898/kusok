import { KOPECKS_PER_RUBLE, menuItem, type Menu, type MenuItemId } from '../catalog/menu'
import { discountPercent } from './discount'
import { add, ceil, div, frac, isZero, max, min, mul, sum, ZERO, type Fraction } from './fraction'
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
 * to reach the minimum, placed where the person's orphan share is the largest. For the fillings it has
 * now; possibleFillings covers the ones it may still get.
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

/**
 * Every way an unfilled pizza may still be filled in. A half without confirmed slices can get any
 * filling sold as a half (DECISIONS.md → хост поменял пиццу); a half with slices and a whole-only
 * pizza (Гавайская) never change.
 */
export function possibleFillings(menu: Menu, pizza: PricedPizza): PricedPizza[] {
  const splittable = pizza.halves.every((id) => menuItem(menu, id).halfAllowed)
  const halfFillings = menu.items.filter((item) => item.halfAllowed).map((item) => item.id)
  const [first, second] = ([0, 1] as const).map((half): readonly MenuItemId[] => {
    const empty = pizza.slices.every(
      (owner, index) => owner === null || halfIndex(menu, index) !== half,
    )
    return splittable && empty ? halfFillings : [pizza.halves[half]]
  })
  return first!.flatMap((a) => second!.map((b) => ({ ...pizza, halves: [a, b] as const })))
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
 * An empty neighbour half may still be re-filled: each unfilled pizza counts with the worst share and
 * the lowest price over its possible fillings. The total grows with the share and falls with the order
 * sum, so the pair is never below any real outcome, even if the two come from different fillings.
 */
export function computeCap(menu: Menu, pizzas: readonly PricedPizza[], person: PersonId): Cap {
  const hasSlice = (pizza: PricedPizza): boolean => pizza.slices.includes(person)
  const filled = pizzas.filter((pizza) => isFilled(menu, pizza))
  const pending = pizzas.filter((pizza) => !isFilled(menu, pizza) && hasSlice(pizza))

  const filledShare = sum(filled.map((pizza) => shareTotal(splitPizza(menu, pizza).get(person))))
  const filledTotal = sum(filled.map((pizza) => pizzaPrice(menu, pizza)))
  const variants = pending.map((pizza) => possibleFillings(menu, pizza))
  const pendingShares = variants.map((list) =>
    list.map((pizza) => worstShareIfFilled(menu, pizza, person)).reduce(max),
  )
  const pendingPrices = variants.map((list) =>
    list.map((pizza) => pizzaPrice(menu, pizza)).reduce(min),
  )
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
