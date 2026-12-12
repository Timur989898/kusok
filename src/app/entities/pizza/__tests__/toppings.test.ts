import { describe, expect, it } from 'vitest'

import { MENU } from '@/domain'
import { baseOf, PIZZA, sliceToppings } from '../toppings'

/** Angle clockwise from 12 o'clock, 0–360. */
const angleOf = (x: number, y: number): number =>
  (Math.atan2(x - PIZZA.center, PIZZA.center - y) * 180) / Math.PI + 360

describe('sliceToppings', () => {
  it('keeps every topping on its own slice, inside the cheese', () => {
    for (const item of MENU.items) {
      for (let index = 0; index < 8; index++) {
        for (const topping of sliceToppings(item.id, index, 3)) {
          const distance = Math.hypot(topping.x - PIZZA.center, topping.y - PIZZA.center)
          const angle = angleOf(topping.x, topping.y) % 360
          expect(distance + 8).toBeLessThan(PIZZA.base)
          expect(angle).toBeGreaterThan(index * 45)
          expect(angle).toBeLessThan((index + 1) * 45)
        }
      }
    }
  })

  it('draws the same pizza the same way every time, and every menu item has a recipe', () => {
    expect(sliceToppings('pepperoni', 2, 1)).toEqual(sliceToppings('pepperoni', 2, 1))
    for (const item of MENU.items) {
      expect(sliceToppings(item.id, 0, 1).length).toBeGreaterThan(0)
      expect(baseOf(item.id)).toMatch(/^var\(--c-/)
    }
  })
})
