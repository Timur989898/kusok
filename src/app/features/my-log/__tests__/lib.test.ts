import { describe, expect, it } from 'vitest'

import type { EventRecord, Person } from '@/domain'
import { personalLog } from '../lib'

const person = (id: string, name: string, emoji: string): Person => ({
  id,
  name,
  emoji,
  note: '',
  createdAt: 0,
})
const people = new Map([
  ['anya', person('anya', 'Аня', '🦊')],
  ['katya', person('katya', 'Катя', '🐼')],
  ['igor', person('igor', 'Игорь', '🐿️')],
])
const record = (
  seq: number,
  partial: Omit<EventRecord, 'seq' | 'collectionId' | 'version' | 'at'>,
) => ({ seq, collectionId: 'c1', version: seq, at: 0, ...partial }) as EventRecord

describe('personalLog', () => {
  const events: EventRecord[] = [
    record(1, {
      actorId: 'anya',
      event: { type: 'collection_created', title: 'Пятница', deadlineAt: 0 },
      effects: [],
    }),
    record(2, {
      actorId: 'katya',
      event: {
        type: 'slices_confirmed',
        confirmationId: 'k1',
        slices: [{ pizzaId: 'p1', index: 0 }],
      },
      effects: [{ kind: 'total_changed', personId: 'igor', before: 412, after: 405 }],
    }),
    record(3, {
      actorId: 'katya',
      event: {
        type: 'slices_confirmed',
        confirmationId: 'k2',
        slices: [{ pizzaId: 'p1', index: 1 }],
      },
      effects: [],
    }),
  ]

  it('shows Игорь why his total moved, newest first, and skips what did not touch him', () => {
    const log = personalLog(events, 'igor', people, new Map([['p1', 1]]))

    expect(log.map((entry) => entry.title)).toEqual(['Катя: +1 кусок в пицце №1', 'Сбор открыт'])
    expect(log[0]?.lines[0]?.replace(/\s/g, ' ')).toBe('Итог: 412 ₽ → 405 ₽')
  })

  it('calls my own actions «Ты»', () => {
    const log = personalLog(events, 'katya', people, new Map([['p1', 1]]))

    expect(log[0]?.title).toBe('Ты: +1 кусок в пицце №1')
  })

  it('tells me at closing which of my pizzas do not go', () => {
    const closing = record(4, {
      actorId: null,
      event: {
        type: 'collection_closed',
        status: 'awaiting_payment',
        orderedPizzaIds: ['p1'],
        droppedPizzaIds: ['p2', 'p3'],
      },
      effects: [],
    })
    const numbers = new Map([
      ['p1', 1],
      ['p2', 2],
      ['p3', 3],
    ])

    const log = personalLog([...events, closing], 'igor', people, numbers, new Set(['p1', 'p2']))

    expect(log[0]?.title).toBe('Звонок! Сбор закрыт — заказ уходит')
    expect(log[0]?.lines).toHaveLength(1)
    expect(log[0]?.lines[0]).toContain('Пицца №2 не едет')
  })

  it('splits a confirmation across pizzas and leaves time travel out', () => {
    const many = record(5, {
      actorId: 'igor',
      event: {
        type: 'slices_confirmed',
        confirmationId: 'k3',
        slices: [
          { pizzaId: 'p1', index: 2 },
          { pizzaId: 'p2', index: 0 },
          { pizzaId: 'p1', index: 3 },
        ],
      },
      effects: [],
    })
    const clock = record(6, {
      actorId: null,
      event: { type: 'clock_advanced', ms: 600_000 },
      effects: [],
    })
    const numbers = new Map([
      ['p1', 1],
      ['p2', 2],
    ])

    const log = personalLog([...events, many, clock], 'igor', people, numbers)

    expect(log[0]?.title).toBe('Ты: +2 куска в пицце №1, +1 в №2')
    expect(log.some((entry) => entry.title.includes('Перемотка'))).toBe(false)
  })
})
