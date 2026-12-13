import { describe, expect, it } from 'vitest'

import {
  canAdvanceClock,
  canCancel,
  canChangeDeadline,
  canCloseNow,
  canMarkPaid,
  canTransferHost,
} from '../host'
import { closed, HOUR, makeState, MINUTE, NOW } from './helpers'

const open = makeState({
  hostId: 'A',
  pizzas: [
    ['margherita', 'AAAA BB..'],
    ['pepperoni', 'CCCC CC..'],
    ['mushroom', 'D... ....'],
  ],
})

describe('canChangeDeadline', () => {
  it('lets the host move the deadline from a minute to 12 hours ahead', () => {
    expect(canChangeDeadline(open, 'A', NOW + MINUTE, NOW).ok).toBe(true)
    expect(canChangeDeadline(open, 'A', NOW + 12 * HOUR, NOW).ok).toBe(true)
    expect(canChangeDeadline(open, 'A', NOW + 30_000, NOW)).toMatchObject({
      error: { code: 'DEADLINE_OUT_OF_RANGE' },
    })
    expect(canChangeDeadline(open, 'A', NOW + 12 * HOUR + 1, NOW)).toMatchObject({
      error: { code: 'DEADLINE_OUT_OF_RANGE' },
    })
  })

  it('is for the host only, while the collection is open', () => {
    expect(canChangeDeadline(open, 'B', NOW + HOUR, NOW)).toMatchObject({
      error: { code: 'NOT_HOST' },
    })
    expect(canChangeDeadline(open, 'A', NOW + 3 * HOUR, NOW + 2 * HOUR)).toMatchObject({
      error: { code: 'COLLECTION_CLOSED' },
    })
  })
})

describe('closing and cancelling', () => {
  it('lets the host close before the timer', () => {
    expect(canCloseNow(open, 'A').ok).toBe(true)
    expect(canCloseNow(open, 'B')).toMatchObject({ error: { code: 'NOT_HOST' } })
    expect(canCloseNow(closed(open), 'A')).toMatchObject({ error: { code: 'WRONG_STATUS' } })
  })

  it('tells the host how many people a cancel affects', () => {
    expect(canCancel(open, 'A', NOW)).toEqual({ ok: true, data: { affectedPeople: 4 } })
    expect(canCancel(open, 'C', NOW)).toMatchObject({ error: { code: 'NOT_HOST' } })
  })

  it('does not cancel once the deadline has passed, even before the timer closes it', () => {
    expect(canCancel(open, 'A', NOW + 2 * HOUR)).toMatchObject({
      error: { code: 'COLLECTION_CLOSED' },
    })
  })
})

describe('canTransferHost', () => {
  it('hands the role to a participant while the collection is open', () => {
    expect(canTransferHost(open, 'A', 'D').ok).toBe(true)
    expect(canTransferHost(open, 'A', 'Z')).toMatchObject({
      error: { code: 'NOT_A_PARTICIPANT' },
    })
    expect(canTransferHost(open, 'A', 'A')).toMatchObject({ error: { code: 'ALREADY_HOST' } })
    expect(canTransferHost(open, 'B', 'C')).toMatchObject({ error: { code: 'NOT_HOST' } })
  })

  it('after closing, hands it to any participant until it is paid — even one without pizza', () => {
    const awaiting = closed(open)

    expect(awaiting.collection.status).toBe('awaiting_payment')
    expect(canTransferHost(awaiting, 'A', 'C').ok).toBe(true)
    // D's mushroom didn't go, but D is still a participant (STATES.md → роль хоста).
    expect(canTransferHost(awaiting, 'A', 'D').ok).toBe(true)
    expect(canTransferHost(awaiting, 'A', 'Z')).toMatchObject({
      error: { code: 'NOT_A_PARTICIPANT' },
    })
    const paid = { ...awaiting, collection: { ...awaiting.collection, status: 'paid' as const } }
    expect(canTransferHost(paid, 'A', 'C')).toMatchObject({ error: { code: 'WRONG_STATUS' } })
  })
})

describe('canMarkPaid', () => {
  it('is the host’s button in «Ожидает оплаты»', () => {
    expect(canMarkPaid(closed(open), 'A').ok).toBe(true)
    expect(canMarkPaid(closed(open), 'B')).toMatchObject({ error: { code: 'NOT_HOST' } })
    expect(canMarkPaid(open, 'A')).toMatchObject({ error: { code: 'WRONG_STATUS' } })
  })
})

describe('canAdvanceClock', () => {
  it('moves the clock only forward and only while open', () => {
    expect(canAdvanceClock(open, MINUTE).ok).toBe(true)
    expect(canAdvanceClock(open, 0)).toMatchObject({ error: { code: 'CLOCK_BACKWARDS' } })
    expect(canAdvanceClock(open, -MINUTE)).toMatchObject({ error: { code: 'CLOCK_BACKWARDS' } })
    expect(canAdvanceClock(closed(open), MINUTE)).toMatchObject({
      error: { code: 'WRONG_STATUS' },
    })
  })
})
