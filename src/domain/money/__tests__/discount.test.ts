import { describe, expect, it } from 'vitest'

import { MENU } from '../../catalog/menu'
import { discountPercent } from '../discount'

describe('discountPercent', () => {
  it.each([
    [0, 0],
    [2, 0],
    [3, 5],
    [4, 5],
    [5, 10],
    [9, 10],
  ])('%i filled pizzas → %i%%', (pizzas, percent) => {
    expect(discountPercent(MENU, pizzas)).toBe(percent)
  })
})
