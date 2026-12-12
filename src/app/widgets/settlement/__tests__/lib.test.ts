import { describe, expect, it } from 'vitest'

import { closed, makeState } from '@/domain/rules/__tests__/helpers'
import { settlementView } from '../lib'

// Маргарита 690 ₽ набрана целиком: A 4 куска, B и C по 2; доставка 290 ₽.
// A 345 + 145 = 490, B и C по 172,50 + 72,50 = 245. Пепперони D не набралась.
const closedState = closed(
  makeState({
    pizzas: [
      ['margherita', 'AAAA BBCC'],
      ['pepperoni', 'D... ....'],
    ],
  }),
)

describe('settlementView', () => {
  it('points every debt at the host and leaves the host only their own share', () => {
    const view = settlementView(closedState, 'A')!

    expect(view.rows).toEqual([
      { personId: 'A', rubles: 490, isHost: true },
      { personId: 'B', rubles: 245, isHost: false },
      { personId: 'C', rubles: 245, isHost: false },
    ])
    expect(view.orderRubles).toBe(980)
    expect(view.owedToHostRubles).toBe(490)
    expect(view.noPizza).toEqual(['D'])
    expect(view.me).toEqual({
      kind: 'host',
      status: 'participant',
      owedRubles: 490,
      ownRubles: 490,
    })
  })

  it('tells a debtor, someone whose pizza did not go and a viewer what they owe', () => {
    const debtor = settlementView(closedState, 'B')!.me
    expect(debtor.kind).toBe('debtor')
    expect(debtor.status).toBe('debtor')
    expect(debtor.kind === 'debtor' && debtor.line.totalRubles).toBe(245)

    expect(settlementView(closedState, 'D')!.me).toEqual({ kind: 'nothing', status: 'no_pizza' })
    expect(settlementView(closedState, 'Z')!.me).toEqual({ kind: 'nothing', status: 'viewer' })
  })

  it('moves the debts to the new host after a transfer', () => {
    const transferred = {
      ...closedState,
      collection: { ...closedState.collection, hostId: 'B' },
    }

    const view = settlementView(transferred, 'A')!

    expect(view.rows.find((row) => row.isHost)?.personId).toBe('B')
    expect(view.owedToHostRubles).toBe(735)
    expect(view.me.kind).toBe('debtor')
    expect(view.me.status).toBe('debtor')
  })

  it('has no bill for a collection that did not happen', () => {
    const failed = closed(makeState({ pizzas: [['margherita', 'AAAA BBB.']] }))

    expect(failed.collection.status).toBe('failed')
    expect(settlementView(failed, 'A')).toBeUndefined()
  })
})
