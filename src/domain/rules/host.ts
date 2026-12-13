import type { PersonId } from '../money'
import type { CollectionState, Timestamp } from '../model'
import { fail, ok, type Result } from '../result'
import { LIMITS } from './limits'
import { isAcceptingChanges, participants } from './state'

const isHost = (state: CollectionState, actorId: PersonId): boolean =>
  state.collection.hostId === actorId

/** The host may move the deadline while the collection is open: from a minute to 12 hours ahead. */
export function canChangeDeadline(
  state: CollectionState,
  actorId: PersonId,
  deadlineAt: Timestamp,
  now: Timestamp,
): Result<void> {
  if (!isAcceptingChanges(state, now)) return fail('COLLECTION_CLOSED')
  if (!isHost(state, actorId)) return fail('NOT_HOST')
  const { minAhead, maxAhead } = LIMITS.deadline
  if (deadlineAt < now + minAhead || deadlineAt > now + maxAhead) {
    return fail('DEADLINE_OUT_OF_RANGE', { min: now + minAhead, max: now + maxAhead })
  }
  return ok(undefined)
}

/** «Закрыть сейчас»: the host doesn't have to wait for the timer. */
export function canCloseNow(state: CollectionState, actorId: PersonId): Result<void> {
  if (state.collection.status !== 'open') return fail('WRONG_STATUS')
  if (!isHost(state, actorId)) return fail('NOT_HOST')
  return ok(undefined)
}

/**
 * The only way to undo confirmations. Returns how many people it affects, for the warning.
 * Only before the deadline: after it the collection closes by the rule, even if the timer hasn't fired.
 */
export function canCancel(
  state: CollectionState,
  actorId: PersonId,
  now: Timestamp,
): Result<{ affectedPeople: number }> {
  if (state.collection.status !== 'open') return fail('WRONG_STATUS')
  if (!isAcceptingChanges(state, now)) return fail('COLLECTION_CLOSED')
  if (!isHost(state, actorId)) return fail('NOT_HOST')
  return ok({ affectedPeople: participants(state).length })
}

/**
 * The host role (and paying the pizzeria) can go to any participant until the order is paid
 * (STATES.md → роль хоста), including someone whose pizza didn't go.
 */
export function canTransferHost(
  state: CollectionState,
  actorId: PersonId,
  toPersonId: PersonId,
): Result<void> {
  const { status } = state.collection
  if (status !== 'open' && status !== 'awaiting_payment') return fail('WRONG_STATUS')
  if (!isHost(state, actorId)) return fail('NOT_HOST')
  if (toPersonId === actorId) return fail('ALREADY_HOST')

  if (!participants(state).includes(toPersonId)) {
    return fail('NOT_A_PARTICIPANT', { personId: toPersonId })
  }
  return ok(undefined)
}

export function canMarkPaid(state: CollectionState, actorId: PersonId): Result<void> {
  if (state.collection.status !== 'awaiting_payment') return fail('WRONG_STATUS')
  if (!isHost(state, actorId)) return fail('NOT_HOST')
  return ok(undefined)
}

/** Testing tool: the collection's clock only moves forward, and only while it is open. */
export function canAdvanceClock(state: CollectionState, ms: number): Result<void> {
  if (!(ms > 0)) return fail('CLOCK_BACKWARDS')
  if (state.collection.status !== 'open') return fail('WRONG_STATUS')
  return ok(undefined)
}
