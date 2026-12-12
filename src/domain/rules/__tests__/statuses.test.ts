import { describe, expect, it } from 'vitest'

import { MENU } from '../../catalog/menu'
import type { CollectionState } from '../../model'
import { participantStatus, pizzaStatus, sliceStatus } from '../statuses'
import { closed, makeState } from './helpers'

const open = makeState({
  hostId: 'A',
  pizzas: [
    ['margherita', 'AAAA BB..'],
    ['pepperoni', 'CCCC CC..'],
    ['mushroom', 'D... ....'],
    ['bbq_chicken', '........'],
  ],
})

const pizzas = (state: CollectionState) =>
  state.pizzas.map((pizza) => pizzaStatus(state, MENU, pizza))

const slice = (state: CollectionState, pizzaIndex: number, index: number) =>
  sliceStatus(state, MENU, state.pizzas[pizzaIndex]!, index)

describe('statuses while the collection is open', () => {
  it('pizza: Пустая / Набирается / Набрана', () => {
    expect(pizzas(open)).toEqual(['filled', 'filled', 'filling', 'empty'])
  })

  it('slice: Свободен / Занят', () => {
    expect(slice(open, 0, 0)).toBe('taken')
    expect(slice(open, 0, 7)).toBe('free')
  })

  it('participant: Смотрит / Участник', () => {
    expect(participantStatus(open, 'D')).toBe('participant')
    expect(participantStatus(open, 'Z')).toBe('viewer')
  })
})

describe('statuses after an order', () => {
  const awaiting = closed(open)

  it('pizza: Едет / Не едет', () => {
    expect(pizzas(awaiting)).toEqual(['ordered', 'ordered', 'dropped', 'dropped'])
  })

  it('slice: В заказе / Ничей / Не едет', () => {
    expect(slice(awaiting, 0, 0)).toBe('ordered')
    expect(slice(awaiting, 0, 7)).toBe('orphan')
    expect(slice(awaiting, 2, 0)).toBe('dropped')
  })

  it('participant: Должен хосту / Без пиццы; the host with slices stays a participant', () => {
    expect(participantStatus(awaiting, 'B')).toBe('debtor')
    expect(participantStatus(awaiting, 'D')).toBe('no_pizza')
    expect(participantStatus(awaiting, 'A')).toBe('participant')
    expect(participantStatus(awaiting, 'Z')).toBe('viewer')
  })
})

describe('statuses after a failed or cancelled collection', () => {
  it('drops every pizza and slice, nobody owes anything', () => {
    for (const status of ['failed', 'cancelled'] as const) {
      const state = { ...open, collection: { ...open.collection, status } }

      expect(pizzas(state)).toEqual(['dropped', 'dropped', 'dropped', 'dropped'])
      expect(slice(state, 0, 0)).toBe('dropped')
      expect(participantStatus(state, 'B')).toBe('no_pizza')
    }
  })
})
