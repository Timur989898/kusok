import { describe, expect, it } from 'vitest'

import { makeState } from '@/domain/rules/__tests__/helpers'
import { isMember, justClosed, reuseUnchanged, statusesOf } from '../lib'

describe('reuseUnchanged', () => {
  const previous = makeState({
    pizzas: [
      ['margherita', 'AAAA ....'],
      ['pepperoni', 'B... ....'],
    ],
  })

  it('keeps unchanged pizzas as the same objects and takes the changed ones', () => {
    const next = makeState({
      pizzas: [
        ['margherita', 'AAAA ....'],
        ['pepperoni', 'BB.. ....'],
      ],
    })

    const merged = reuseUnchanged(previous, next)

    expect(merged.pizzas[0]).toBe(previous.pizzas[0])
    expect(merged.pizzas[1]).toBe(next.pizzas[1])
    expect(merged.collection).toBe(next.collection)
  })

  it('treats a changed filling as a change', () => {
    const next = makeState({
      pizzas: [
        [['margherita', 'mushroom'], 'AAAA ....'],
        ['pepperoni', 'B... ....'],
      ],
    })

    expect(reuseUnchanged(previous, next).pizzas[0]).toBe(next.pizzas[0])
  })

  it('takes everything new for another collection', () => {
    const other = { ...previous, collection: { ...previous.collection, id: 'c2' } }

    expect(reuseUnchanged(previous, other)).toBe(other)
  })
})

describe('isMember', () => {
  it('counts the host and people with confirmed slices as «мои»', () => {
    const state = makeState({ hostId: 'H', pizzas: [['margherita', 'AB.. ....']] })

    expect(isMember(state, 'H')).toBe(true)
    expect(isMember(state, 'B')).toBe(true)
    expect(isMember(state, 'Z')).toBe(false)
  })
})

describe('justClosed', () => {
  const withStatus = (id: string, status: 'open' | 'awaiting_payment' | 'cancelled') => {
    const state = makeState()
    return { ...state, collection: { ...state.collection, id, status } }
  }

  it('finds collections that left «Идёт сбор» since the last look, and only them', () => {
    const before = statusesOf([
      withStatus('a', 'open'),
      withStatus('b', 'open'),
      withStatus('c', 'cancelled'),
    ])

    const closed = justClosed(before, [
      withStatus('a', 'awaiting_payment'),
      withStatus('b', 'open'),
      withStatus('c', 'cancelled'),
      withStatus('d', 'cancelled'),
    ])

    expect(closed.map((state) => state.collection.id)).toEqual(['a'])
  })
})
