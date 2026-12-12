import type { Menu } from '../catalog/menu'

/** Volume discount for the number of filled pizzas. Tiers don't add up: the best one applies. */
export const discountPercent = (menu: Menu, filledPizzas: number): number =>
  menu.rules.discounts.reduce(
    (best, tier) => (filledPizzas >= tier.fromPizzas && tier.percent > best ? tier.percent : best),
    0,
  )
