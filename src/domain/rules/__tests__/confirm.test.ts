import { describe, expect, it } from 'vitest'

import { MENU } from '../../catalog/menu'
import { canConfirm } from '../confirm'
import { makeState, NOW } from './helpers'

describe('canConfirm', () => {
  const state = makeState({ pizzas: [['margherita', 'AAAA B...']] })

  it('takes free slices, ignoring duplicates', () => {
    const result = canConfirm(
      state,
      MENU,
      'C',
      [
        { pizzaId: 'p1', index: 5 },
        { pizzaId: 'p1', index: 5 },
        { pizzaId: 'p1', index: 6 },
      ],
      NOW,
    )

    expect(result).toEqual({
      ok: true,
      data: [
        { pizzaId: 'p1', index: 5 },
        { pizzaId: 'p1', index: 6 },
      ],
    })
  })

  it('takes nothing if any slice is already taken, and names every taken one', () => {
    const result = canConfirm(
      state,
      MENU,
      'C',
      [
        { pizzaId: 'p1', index: 0 },
        { pizzaId: 'p1', index: 4 },
        { pizzaId: 'p1', index: 7 },
      ],
      NOW,
    )

    expect(result).toEqual({
      ok: false,
      error: {
        code: 'SLICE_TAKEN',
        details: {
          slices: [
            { pizzaId: 'p1', index: 0 },
            { pizzaId: 'p1', index: 4 },
          ],
        },
      },
    })
  })

  it('takes nothing if a half got another filling after the slice was picked', () => {
    const mixed = makeState({ pizzas: [[['margherita', 'four_cheese'], 'AA.. ....']] })

    const result = canConfirm(
      mixed,
      MENU,
      'C',
      [
        { pizzaId: 'p1', index: 2, menuItemId: 'margherita' },
        { pizzaId: 'p1', index: 5, menuItemId: 'mushroom' },
      ],
      NOW,
    )

    expect(result).toEqual({
      ok: false,
      error: { code: 'SLICE_CHANGED', details: { slices: [{ pizzaId: 'p1', index: 5 }] } },
    })
    expect(
      canConfirm(mixed, MENU, 'C', [{ pizzaId: 'p1', index: 5, menuItemId: 'four_cheese' }], NOW),
    ).toEqual({ ok: true, data: [{ pizzaId: 'p1', index: 5 }] })
  })

  it('rejects an empty cart, unknown slices and a closed collection', () => {
    expect(canConfirm(state, MENU, 'C', [], NOW)).toMatchObject({ error: { code: 'EMPTY_CART' } })
    expect(canConfirm(state, MENU, 'C', [{ pizzaId: 'p9', index: 0 }], NOW)).toMatchObject({
      error: { code: 'UNKNOWN_SLICE' },
    })
    expect(canConfirm(state, MENU, 'C', [{ pizzaId: 'p1', index: 8 }], NOW)).toMatchObject({
      error: { code: 'UNKNOWN_SLICE' },
    })
    const late = makeState({ pizzas: [['margherita', '........']], deadlineAt: NOW })
    expect(canConfirm(late, MENU, 'C', [{ pizzaId: 'p1', index: 0 }], NOW)).toMatchObject({
      error: { code: 'COLLECTION_CLOSED' },
    })
  })

  it('lets nobody new in after 30 participants, but participants can add slices', () => {
    const thirty = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123'
    const crowded = makeState({
      pizzas: [
        ['margherita', thirty.slice(0, 8)],
        ['pepperoni', thirty.slice(8, 16)],
        ['mushroom', thirty.slice(16, 24)],
        ['bbq_chicken', `${thirty.slice(24, 30)}..`],
      ],
    })
    const lastSlice = [{ pizzaId: 'p4', index: 7 }]

    expect(canConfirm(crowded, MENU, 'new', lastSlice, NOW)).toMatchObject({
      error: { code: 'PARTICIPANT_LIMIT', details: { limit: 30 } },
    })
    expect(canConfirm(crowded, MENU, 'A', lastSlice, NOW).ok).toBe(true)
  })
})
