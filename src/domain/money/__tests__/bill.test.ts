import { describe, expect, it } from 'vitest'

import { MENU } from '../../catalog/menu'
import { computeBill } from '../bill'
import { frac, sum } from '../fraction'
import { pizza } from './helpers'

describe('computeBill', () => {
  it('counts only filled pizzas and only people who have slices in them', () => {
    const bill = computeBill(MENU, {
      pizzas: [pizza('p1', 'margherita', 'AAAA AA..'), pizza('p2', 'pepperoni', 'DDDD D...')],
      confirmationOrder: ['A', 'D'],
    })

    expect(bill.filledPizzaIds).toEqual(['p1'])
    expect(bill.people.map((person) => person.personId)).toEqual(['A'])
    expect(bill.people[0]?.total).toEqual(frac(69_000 + 29_000))
    expect(bill.orderTotalRubles).toBe(980)
  })

  it('discounts pizzas only and splits delivery by pizza subtotal', () => {
    const bill = computeBill(MENU, {
      pizzas: [
        pizza('p1', 'margherita', 'AAAA AAAA'),
        pizza('p2', 'margherita', 'BBBB BBBB'),
        pizza('p3', 'margherita', 'CCCC CC..'),
      ],
      confirmationOrder: ['C', 'A', 'B'],
    })

    expect(bill.discountPercent).toBe(5)
    for (const person of bill.people) {
      expect(person.subtotal).toEqual(frac(69_000))
      expect(person.discount).toEqual(frac(3_450))
      expect(person.delivery).toEqual(frac(29_000, 3))
    }
    // 2070 ₽ − 5% + 290 ₽ = 2256,50 ₽ → 2257 ₽, the extra ruble to C who confirmed first
    expect(bill.orderTotal).toEqual(frac(225_650))
    expect(bill.orderTotalRubles).toBe(2257)
    expect(bill.people.map((person) => [person.personId, person.totalRubles])).toEqual([
      ['C', 753],
      ['A', 752],
      ['B', 752],
    ])
  })

  it('keeps exact totals equal to the order total', () => {
    const bill = computeBill(MENU, {
      pizzas: [
        pizza('p1', ['margherita', 'four_cheese'], 'AAAA BB..'),
        pizza('p2', 'pepperoni', 'ABCA BC.D'),
        pizza('p3', ['mushroom', 'bbq_chicken'], 'C.DD AB.B'),
      ],
      confirmationOrder: ['B', 'A', 'C', 'D'],
    })

    expect(sum(bill.people.map((person) => person.total))).toEqual(bill.orderTotal)
  })

  it('has nothing to pay when no pizza is filled', () => {
    const bill = computeBill(MENU, {
      pizzas: [pizza('p1', 'margherita', 'AAAA A...')],
      confirmationOrder: ['A'],
    })

    expect(bill.people).toEqual([])
    expect(bill.orderTotal).toEqual(frac(0))
    expect(bill.orderTotalRubles).toBe(0)
  })
})
