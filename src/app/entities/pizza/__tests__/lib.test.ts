import { describe, expect, it } from 'vitest'

import { MENU } from '@/domain'
import { closed, makeState } from '@/domain/rules/__tests__/helpers'
import { sliceKey, sliceLook } from '../lib'

describe('sliceLook', () => {
  const state = makeState({ pizzas: [['margherita', 'AB.. ....']] })
  const pizza = state.pizzas[0]!
  const cart = new Set([sliceKey('p1', 1), sliceKey('p1', 2)])

  it('mixes the public status with my private cart', () => {
    const look = (index: number) => sliceLook(state, MENU, pizza, index, 'A', cart)

    expect(look(0)).toBe('mine')
    expect(look(1)).toBe('conflict')
    expect(look(2)).toBe('cart')
    expect(look(3)).toBe('free')
    expect(sliceLook(state, MENU, pizza, 1, 'Z', new Set())).toBe('taken')
  })

  it('shows ordered, orphan and dropped slices after closing', () => {
    const awaiting = closed(
      makeState({
        pizzas: [
          ['margherita', 'AAAA BB..'],
          ['pepperoni', 'CCCC CC..'],
          ['mushroom', 'D... ....'],
        ],
      }),
    )
    const look = (pizzaIndex: number, index: number) =>
      sliceLook(awaiting, MENU, awaiting.pizzas[pizzaIndex]!, index, 'A', new Set())

    expect(look(0, 0)).toBe('mine')
    expect(look(0, 4)).toBe('taken')
    expect(look(0, 7)).toBe('orphan')
    expect(look(2, 0)).toBe('dropped')
  })
})
