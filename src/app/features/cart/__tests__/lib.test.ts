import { describe, expect, it } from 'vitest'

import { MENU } from '@/domain'
import { makeState } from '@/domain/rules/__tests__/helpers'
import { pruneCart, takenInCart, toggleSlice, type CartSlice } from '../lib'

const slice = (pizzaId: string, index: number, menuItemId: string): CartSlice => ({
  pizzaId,
  index,
  menuItemId,
})

describe('cart', () => {
  it('puts a slice in on the first tap and takes it out on the second', () => {
    const once = toggleSlice([], slice('p1', 2, 'margherita'))
    const twice = toggleSlice(once, slice('p1', 2, 'margherita'))

    expect(once).toEqual([slice('p1', 2, 'margherita')])
    expect(twice).toEqual([])
  })

  it('drops slices of a deleted pizza or of a half with another filling', () => {
    const state = makeState({ pizzas: [[['margherita', 'pepperoni'], 'A... ....']] })
    const items = [
      slice('p1', 1, 'margherita'),
      slice('p1', 5, 'mushroom'),
      slice('p9', 0, 'margherita'),
    ]

    expect(pruneCart(items, state, MENU)).toEqual({
      kept: [slice('p1', 1, 'margherita')],
      dropped: [slice('p1', 5, 'mushroom'), slice('p9', 0, 'margherita')],
    })
  })

  it('finds slices somebody confirmed while they sat in the cart', () => {
    const state = makeState({ pizzas: [['margherita', 'AB.. ....']] })
    const items = [slice('p1', 1, 'margherita'), slice('p1', 2, 'margherita')]

    expect(takenInCart(items, state)).toEqual([slice('p1', 1, 'margherita')])
  })
})
