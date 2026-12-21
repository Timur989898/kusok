import { describe, expect, it } from 'vitest'

import { MENU } from '../../catalog/menu'
import {
  canAddPizza,
  canChangeHalves,
  canDeletePizza,
  canRetypeHalf,
  fillingsWithFreeHalf,
  validateHalves,
} from '../pizzas'
import { HOUR, makeState, NOW, type PizzaSpec } from './helpers'

const FULL: PizzaSpec = ['pepperoni', 'ABCD EFGH']

describe('validateHalves', () => {
  it('accepts whole pizzas and halves of fillings sold as halves', () => {
    expect(validateHalves(MENU, ['margherita', 'pepperoni']).ok).toBe(true)
    expect(validateHalves(MENU, ['hawaiian', 'hawaiian']).ok).toBe(true)
  })

  it('rejects unknown fillings and Гавайская as a half', () => {
    expect(validateHalves(MENU, ['margherita', 'sushi'])).toMatchObject({
      ok: false,
      error: { code: 'UNKNOWN_MENU_ITEM', details: { menuItemId: 'sushi' } },
    })
    expect(validateHalves(MENU, ['hawaiian', 'margherita'])).toMatchObject({
      ok: false,
      error: { code: 'HALF_NOT_ALLOWED', details: { menuItemId: 'hawaiian' } },
    })
  })
})

describe('canAddPizza', () => {
  it('lets anyone add a pizza to an open collection', () => {
    expect(
      canAddPizza(makeState({ pizzas: [FULL] }), MENU, ['margherita', 'mushroom'], NOW),
    ).toEqual({ ok: true, data: undefined })
  })

  it('refuses after the deadline or once the collection is closed', () => {
    const late = makeState({ deadlineAt: NOW - 1 })
    const closed = makeState({ status: 'awaiting_payment' })

    expect(canAddPizza(late, MENU, ['margherita', 'margherita'], NOW)).toMatchObject({
      error: { code: 'COLLECTION_CLOSED' },
    })
    expect(canAddPizza(closed, MENU, ['margherita', 'margherita'], NOW)).toMatchObject({
      error: { code: 'COLLECTION_CLOSED' },
    })
  })

  it('stops at 10 pizzas', () => {
    const ten = makeState({ pizzas: Array.from({ length: 10 }, () => FULL) })

    expect(canAddPizza(ten, MENU, ['margherita', 'margherita'], NOW)).toMatchObject({
      error: { code: 'PIZZA_LIMIT', details: { limit: 10 } },
    })
  })

  it('sends people to an empty pizza first', () => {
    const state = makeState({ pizzas: [FULL, ['mushroom', '........']] })

    expect(canAddPizza(state, MENU, ['margherita', 'margherita'], NOW)).toMatchObject({
      error: { code: 'EMPTY_PIZZA_EXISTS', details: { pizzaId: 'p2' } },
    })
    expect(canAddPizza(state, MENU, ['hawaiian', 'hawaiian'], NOW)).toMatchObject({
      error: { code: 'EMPTY_PIZZA_EXISTS', details: { pizzaId: 'p2' } },
    })
  })

  it('sends people to an empty half — except Гавайская, which needs a whole pizza', () => {
    const state = makeState({ pizzas: [['margherita', 'AAAA ....']] })

    expect(canAddPizza(state, MENU, ['pepperoni', 'pepperoni'], NOW)).toMatchObject({
      error: { code: 'EMPTY_HALF_EXISTS', details: { pizzaId: 'p1', half: 1 } },
    })
    expect(canAddPizza(state, MENU, ['hawaiian', 'hawaiian'], NOW).ok).toBe(true)
  })

  it('sends people to an existing half of the same filling with free slices', () => {
    const state = makeState({ pizzas: [[['pepperoni', 'margherita'], 'AAA. BBB.']] })

    expect(canAddPizza(state, MENU, ['margherita', 'margherita'], NOW)).toMatchObject({
      error: {
        code: 'FREE_SLOTS_EXIST',
        details: { pizzaId: 'p1', half: 1, menuItemId: 'margherita' },
      },
    })
    expect(canAddPizza(state, MENU, ['mushroom', 'bbq_chicken'], NOW).ok).toBe(true)
  })

  it('allows a second Гавайская only when the first one is full', () => {
    const notFull = makeState({ pizzas: [['hawaiian', 'AAA. ....']] })
    const full = makeState({ pizzas: [['hawaiian', 'AAAA BBCC']] })

    expect(canAddPizza(notFull, MENU, ['hawaiian', 'hawaiian'], NOW)).toMatchObject({
      error: { code: 'FREE_SLOTS_EXIST', details: { pizzaId: 'p1', menuItemId: 'hawaiian' } },
    })
    expect(canAddPizza(full, MENU, ['hawaiian', 'hawaiian'], NOW).ok).toBe(true)
  })
})

describe('fillingsWithFreeHalf', () => {
  it('lists the fillings canAddPizza refuses, with the half to take slices from', () => {
    const state = makeState({
      pizzas: [FULL, [['margherita', 'mushroom'], 'AA.. BBBB'], ['hawaiian', 'CCC. ....']],
    })
    const busy = fillingsWithFreeHalf(state, MENU)

    expect([...busy]).toEqual([
      ['margherita', { pizzaId: 'p2', half: 0 }],
      ['hawaiian', { pizzaId: 'p3', half: 0 }],
    ])
    for (const item of MENU.items) {
      const refused = !canAddPizza(state, MENU, [item.id, item.id], NOW).ok
      expect(busy.has(item.id)).toBe(refused)
    }
  })

  it('skips the pizza being re-filled, as canChangeHalves does', () => {
    const state = makeState({ pizzas: [[['margherita', 'pepperoni'], 'AAA. ....']] })

    expect(fillingsWithFreeHalf(state, MENU).has('margherita')).toBe(true)
    expect(fillingsWithFreeHalf(state, MENU, 'p1').size).toBe(0)
  })
})

describe('canRetypeHalf', () => {
  it('re-fills the empty half of a whole pizza, keeping the other one from the current state', () => {
    const state = makeState({ pizzas: [['margherita', 'A... ....']] })

    expect(canRetypeHalf(state, MENU, 'p1', 1, 'pepperoni', NOW)).toEqual({
      ok: true,
      data: ['margherita', 'pepperoni'],
    })
  })

  it('keeps the rules of re-filling: an empty half only, no Hawaiian half, open collection', () => {
    const state = makeState({ pizzas: [['margherita', 'A... ....']] })

    expect(canRetypeHalf(state, MENU, 'p1', 0, 'pepperoni', NOW)).toMatchObject({
      error: { code: 'HALF_NOT_EMPTY' },
    })
    expect(canRetypeHalf(state, MENU, 'p1', 1, 'hawaiian', NOW)).toMatchObject({
      error: { code: 'HALF_NOT_ALLOWED' },
    })
    expect(canRetypeHalf(state, MENU, 'p9', 1, 'pepperoni', NOW)).toMatchObject({
      error: { code: 'PIZZA_NOT_FOUND' },
    })
    expect(canRetypeHalf(state, MENU, 'p1', 1, 'pepperoni', NOW + 2 * HOUR)).toMatchObject({
      error: { code: 'COLLECTION_CLOSED' },
    })
  })
})

describe('canChangeHalves', () => {
  it('changes the filling of an empty half', () => {
    const state = makeState({ pizzas: [['margherita', 'AAAA ....']] })

    expect(canChangeHalves(state, MENU, 'p1', ['margherita', 'pepperoni'], NOW).ok).toBe(true)
  })

  it('never touches a half with confirmed slices', () => {
    const state = makeState({ pizzas: [['margherita', 'AAAA B...']] })

    expect(canChangeHalves(state, MENU, 'p1', ['margherita', 'pepperoni'], NOW)).toMatchObject({
      error: { code: 'HALF_NOT_EMPTY', details: { pizzaId: 'p1', half: 1 } },
    })
  })

  it('follows the rule against splitting, but the same pizza may become whole', () => {
    const state = makeState({
      pizzas: [
        [['margherita', 'pepperoni'], 'AAA. BBB.'],
        ['mushroom', 'CCCC ....'],
      ],
    })

    expect(canChangeHalves(state, MENU, 'p2', ['mushroom', 'pepperoni'], NOW)).toMatchObject({
      error: { code: 'FREE_SLOTS_EXIST', details: { pizzaId: 'p1', half: 1 } },
    })
    const sameColumn = makeState({ pizzas: [[['margherita', 'pepperoni'], 'AAA. ....']] })
    expect(canChangeHalves(sameColumn, MENU, 'p1', ['margherita', 'margherita'], NOW).ok).toBe(true)
  })

  it('puts Гавайская only on a whole empty pizza', () => {
    const empty = makeState({ pizzas: [['margherita', '........']] })
    const started = makeState({ pizzas: [['margherita', 'A... ....']] })

    expect(canChangeHalves(empty, MENU, 'p1', ['hawaiian', 'hawaiian'], NOW).ok).toBe(true)
    expect(canChangeHalves(empty, MENU, 'p1', ['margherita', 'hawaiian'], NOW)).toMatchObject({
      error: { code: 'HALF_NOT_ALLOWED' },
    })
    expect(canChangeHalves(started, MENU, 'p1', ['hawaiian', 'hawaiian'], NOW)).toMatchObject({
      error: { code: 'HALF_NOT_EMPTY', details: { half: 0 } },
    })
  })

  it('reports an unknown pizza', () => {
    expect(
      canChangeHalves(makeState(), MENU, 'nope', ['margherita', 'margherita'], NOW),
    ).toMatchObject({ error: { code: 'PIZZA_NOT_FOUND' } })
  })
})

describe('canDeletePizza', () => {
  it('removes only a pizza without confirmed slices', () => {
    const state = makeState({
      pizzas: [
        ['margherita', '........'],
        ['pepperoni', 'A... ....'],
      ],
    })

    expect(canDeletePizza(state, 'p1', NOW).ok).toBe(true)
    expect(canDeletePizza(state, 'p2', NOW)).toMatchObject({ error: { code: 'PIZZA_NOT_EMPTY' } })
    expect(canDeletePizza(state, 'p1', NOW + 2 * HOUR)).toMatchObject({
      error: { code: 'COLLECTION_CLOSED' },
    })
  })
})
