import { describe, expect, it } from 'vitest'

import { MENU } from '../../catalog/menu'
import type { Confirmation, Pizza } from '../../model'
import { collectionNow, isAcceptingChanges, participants, withSlices } from '../state'
import { HOUR, makeState, NOW } from './helpers'

describe('collection state', () => {
  it('runs the collection clock ahead by its offset', () => {
    const state = makeState()

    expect(collectionNow({ ...state.collection, clockOffset: HOUR }, NOW)).toBe(NOW + HOUR)
  })

  it('accepts changes only while open and before the deadline', () => {
    expect(isAcceptingChanges(makeState({ deadlineAt: NOW + 1 }), NOW)).toBe(true)
    expect(isAcceptingChanges(makeState({ deadlineAt: NOW }), NOW)).toBe(false)
    expect(isAcceptingChanges(makeState({ status: 'cancelled' }), NOW)).toBe(false)
  })

  it('lists participants in the order of their first confirmation', () => {
    const state = makeState({ pizzas: [['margherita', 'BBAA C...']] })

    expect(participants(state)).toEqual(['B', 'A', 'C'])
  })

  it('lays confirmations onto pizzas', () => {
    const pizza: Pizza = {
      id: 'p1',
      collectionId: 'c1',
      number: 1,
      halves: ['margherita', 'margherita'],
      createdAt: NOW,
      createdBy: 'A',
    }
    const confirmation: Confirmation = {
      id: 'k1',
      collectionId: 'c1',
      personId: 'A',
      at: NOW,
      slices: [
        { pizzaId: 'p1', index: 0 },
        { pizzaId: 'p1', index: 5 },
      ],
    }

    expect(withSlices(MENU, [pizza], [confirmation])[0]?.slices).toEqual([
      'A',
      null,
      null,
      null,
      null,
      'A',
      null,
      null,
    ])
  })
})
