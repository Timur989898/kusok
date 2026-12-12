import { describe, expect, it } from 'vitest'

import { MENU, menuItem } from '../menu'

describe('menu', () => {
  it('reads pizzeria rules from data/menu.json in kopecks', () => {
    expect(MENU.rules).toEqual({
      slicesPerPizza: 8,
      slicesPerHalf: 4,
      minSlicesToOrder: 6,
      deliveryFee: 29_000,
      discounts: [
        { fromPizzas: 3, percent: 5 },
        { fromPizzas: 5, percent: 10 },
      ],
    })
  })

  it('reads pizzas in kopecks with half rules', () => {
    expect(menuItem(MENU, 'margherita').price).toBe(69_000)
    expect(menuItem(MENU, 'four_cheese').vegetarian).toBe(true)

    const hawaiian = menuItem(MENU, 'hawaiian')
    expect(hawaiian.halfAllowed).toBe(false)
    expect(hawaiian.note).toContain('ананас')
  })

  it('throws on an unknown pizza', () => {
    expect(() => menuItem(MENU, 'sushi')).toThrow('Unknown menu item')
  })
})
