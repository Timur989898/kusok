import { describe, expect, it } from 'vitest'

import { MENU } from '../../catalog/menu'
import { moneyEffects } from '../effects'
import { makeState } from './helpers'

describe('moneyEffects', () => {
  it('tells everyone in a pizza that it filled, and how their totals moved', () => {
    const before = makeState({ pizzas: [['margherita', 'AAAA B...']] })
    const after = makeState({ pizzas: [['margherita', 'AAAA BC..']] })

    const effects = moneyEffects(MENU, before, after)

    for (const personId of ['A', 'B', 'C']) {
      expect(effects).toContainEqual({ kind: 'pizza_filled', personId, pizzaId: 'p1' })
    }
    expect(effects).toContainEqual({ kind: 'total_changed', personId: 'A', before: 0, after: 654 })
    // A's cap already assumed the worst case of exactly 6 slices — it did not move.
    expect(effects.some((effect) => effect.kind === 'cap_changed' && effect.personId === 'A')).toBe(
      false,
    )
    expect(effects).toContainEqual({ kind: 'cap_changed', personId: 'C', before: 0, after: 164 })
  })

  it('reports a discount tier change to every participant', () => {
    const before = makeState({
      pizzas: [
        ['margherita', 'AAAA AAAA'],
        ['pepperoni', 'BBBB BBBB'],
        ['mushroom', 'CCCC C...'],
      ],
    })
    const after = makeState({
      pizzas: [
        ['margherita', 'AAAA AAAA'],
        ['pepperoni', 'BBBB BBBB'],
        ['mushroom', 'CCCC CC..'],
      ],
    })

    const discounts = moneyEffects(MENU, before, after).filter(
      (effect) => effect.kind === 'discount_changed',
    )

    expect(discounts).toEqual(
      ['A', 'B', 'C'].map((personId) => ({
        kind: 'discount_changed',
        personId,
        before: 0,
        after: 5,
      })),
    )
  })

  it('reports nothing when money did not move', () => {
    const state = makeState({ pizzas: [['margherita', 'AAAA BB..']] })
    const withEmptyPizza = makeState({
      pizzas: [
        ['margherita', 'AAAA BB..'],
        ['pepperoni', '........'],
      ],
    })

    expect(moneyEffects(MENU, state, withEmptyPizza)).toEqual([])
  })
})
