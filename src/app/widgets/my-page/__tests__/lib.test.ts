import { describe, expect, it } from 'vitest'

import { frac, MENU } from '@/domain'
import { closed, makeState } from '@/domain/rules/__tests__/helpers'
import { myMoney, withCart } from '../lib'

describe('withCart', () => {
  it('pretends my free cart slices are confirmed, leaving taken ones alone', () => {
    const state = makeState({ pizzas: [['margherita', 'B... ....']] })

    const preview = withCart(state, 'A', [
      { pizzaId: 'p1', index: 0 },
      { pizzaId: 'p1', index: 1 },
    ])

    expect(preview.pizzas[0]?.slices.slice(0, 3)).toEqual(['B', 'A', null])
    expect(state.pizzas[0]?.slices[1]).toBeNull()
  })
})

describe('myMoney', () => {
  it('has a bill line only for slices in filled pizzas, and a cap for the rest', () => {
    const state = makeState({
      pizzas: [
        ['margherita', 'AAAA BB..'],
        ['pepperoni', 'A... ....'],
      ],
    })

    const money = myMoney(state, MENU, 'A', [])

    expect(money.line?.subtotal).toEqual(frac(46_000))
    expect(money.pendingPizzas.map((pizza) => pizza.id)).toEqual(['p2'])
    expect(money.cap.rubles).toBeGreaterThan(money.line!.totalRubles)
  })

  it('previews the cap with my cart and the next discount tier', () => {
    const state = makeState({
      pizzas: [
        ['margherita', 'BBBB BBBB'],
        ['pepperoni', 'CCCC CCCC'],
        ['mushroom', 'AAAA A...'],
      ],
    })

    const money = myMoney(state, MENU, 'A', [{ pizzaId: 'p3', index: 5 }])

    expect(money.line).toBeUndefined()
    expect(money.capWithCart.rubles).toBeGreaterThan(0)
    // With my slice the mushroom fills: 3 pizzas, −5%. −10% needs 5 — two more.
    expect(money.nextTier).toMatchObject({ percent: 10, missing: 2 })
  })
})

describe('myMoney forecast', () => {
  it('promises no next-tier price while a pizza of mine is still pending', () => {
    // Codex's case: the next tier could be my own pizza filling — my total would grow, not drop.
    const state = makeState({
      pizzas: [
        ['margherita', 'AAAA AAAA'],
        ['mushroom', 'BBBB BBBB'],
        ['four_cheese', 'AAAA C...'],
      ],
    })

    expect(myMoney(state, MENU, 'A', []).nextTier).toBeUndefined()
  })
})

describe('myMoney after closing', () => {
  it('takes my line from the frozen bill', () => {
    const state = closed(makeState({ pizzas: [['margherita', 'AAAA BBCC']] }))

    expect(state.collection.status).toBe('awaiting_payment')
    expect(myMoney(state, MENU, 'B', []).line?.totalRubles).toBe(245)
  })

  it('has nothing to pay when the collection did not happen', () => {
    const state = closed(makeState({ pizzas: [['margherita', 'AAAA BBB.']] }))

    expect(state.collection.status).toBe('failed')
    expect(myMoney(state, MENU, 'A', []).line).toBeUndefined()
  })
})
