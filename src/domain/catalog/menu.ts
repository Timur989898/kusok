import menuJson from '../../../data/menu.json'

/** Money is stored in whole kopecks; ₽ only on screen. */
export type Kopecks = number
export type MenuItemId = string

export interface MenuItem {
  readonly id: MenuItemId
  readonly name: string
  readonly price: Kopecks
  readonly vegetarian: boolean
  readonly halfAllowed: boolean
  readonly note?: string
}

export interface DiscountTier {
  readonly fromPizzas: number
  readonly percent: number
}

export interface PizzeriaRules {
  readonly slicesPerPizza: number
  readonly slicesPerHalf: number
  readonly minSlicesToOrder: number
  readonly deliveryFee: Kopecks
  readonly discounts: readonly DiscountTier[]
}

export interface Menu {
  readonly rules: PizzeriaRules
  readonly items: readonly MenuItem[]
}

export const KOPECKS_PER_RUBLE = 100

function toKopecks(rubles: number): Kopecks {
  const kopecks = rubles * KOPECKS_PER_RUBLE
  if (!Number.isInteger(kopecks))
    throw new RangeError(`Price ${rubles} ₽ is not a whole number of kopecks`)
  return kopecks
}

/** Pizzeria menu and rules from data/menu.json, converted to kopecks. */
export const MENU: Menu = {
  rules: {
    slicesPerPizza: menuJson.slices_per_pizza,
    slicesPerHalf: menuJson.slices_per_half,
    minSlicesToOrder: menuJson.min_slices_to_order,
    deliveryFee: toKopecks(menuJson.delivery_fee),
    discounts: menuJson.volume_discounts.map((tier) => ({
      fromPizzas: tier.from_pizzas,
      percent: tier.percent,
    })),
  },
  items: menuJson.pizzas.map((pizza) => ({
    id: pizza.id,
    name: pizza.name,
    price: toKopecks(pizza.price),
    vegetarian: pizza.vegetarian,
    halfAllowed: pizza.half_allowed,
    note: 'note' in pizza ? pizza.note : undefined,
  })),
}

export function menuItem(menu: Menu, id: MenuItemId): MenuItem {
  const item = menu.items.find((candidate) => candidate.id === id)
  if (!item) throw new Error(`Unknown menu item: ${id}`)
  return item
}
