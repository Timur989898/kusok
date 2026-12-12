import { describe, expect, it } from 'vitest'

import { MENU } from '../../catalog/menu'
import { closeOutcome } from '../close'
import { makeState } from './helpers'

describe('closeOutcome', () => {
  it('does not happen without a single filled pizza — an empty collection included', () => {
    expect(closeOutcome(makeState(), MENU)).toEqual({
      status: 'failed',
      failReason: 'no_pizzas',
      droppedPizzaIds: [],
    })
    expect(closeOutcome(makeState({ pizzas: [['margherita', 'ABCD E...']] }), MENU)).toEqual({
      status: 'failed',
      failReason: 'no_pizzas',
      droppedPizzaIds: ['p1'],
    })
  })

  it('needs three people in filled pizzas; people only in dropped pizzas do not count', () => {
    const state = makeState({
      pizzas: [
        ['margherita', 'AAAA BB..'],
        ['pepperoni', 'C... ....'],
      ],
    })

    expect(closeOutcome(state, MENU)).toEqual({
      status: 'failed',
      failReason: 'too_few_people',
      droppedPizzaIds: ['p1', 'p2'],
    })
  })

  it('orders filled pizzas, drops the rest and bills only people in the order', () => {
    const state = makeState({
      pizzas: [
        ['margherita', 'AAAA BB..'],
        ['mushroom', 'D... ....'],
        ['pepperoni', 'CCCC CC..'],
      ],
    })

    const outcome = closeOutcome(state, MENU)

    expect(outcome.status).toBe('awaiting_payment')
    if (outcome.status !== 'awaiting_payment') return
    expect(outcome.orderedPizzaIds).toEqual(['p1', 'p3'])
    expect(outcome.droppedPizzaIds).toEqual(['p2'])
    expect(outcome.bill.people.map((person) => person.personId)).toEqual(['A', 'B', 'C'])
  })

  it('does not count a host without slices', () => {
    const state = makeState({ hostId: 'H', pizzas: [['margherita', 'AAAA BB..']] })

    expect(closeOutcome(state, MENU)).toMatchObject({ failReason: 'too_few_people' })
  })
})
