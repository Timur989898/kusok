import type { MenuItemId } from './catalog/menu'
import type { PersonId } from './money'
import type { CollectionId, FailReason, PizzaId, SliceRef, Timestamp } from './model'
import type { MoneyEffect } from './rules/effects'

type Halves = readonly [MenuItemId, MenuItemId]

/** What happened in a collection. Append-only; on a backend this would be the outbox. */
export type CollectionEvent =
  | { readonly type: 'collection_created'; readonly title: string; readonly deadlineAt: Timestamp }
  | {
      readonly type: 'pizza_added'
      readonly pizzaId: PizzaId
      readonly number: number
      readonly halves: Halves
    }
  | {
      readonly type: 'halves_changed'
      readonly pizzaId: PizzaId
      readonly number: number
      readonly before: Halves
      readonly after: Halves
    }
  | { readonly type: 'pizza_deleted'; readonly pizzaId: PizzaId; readonly number: number }
  | {
      readonly type: 'slices_confirmed'
      readonly confirmationId: string
      readonly slices: readonly SliceRef[]
    }
  | { readonly type: 'deadline_changed'; readonly before: Timestamp; readonly after: Timestamp }
  | {
      readonly type: 'collection_closed'
      readonly status: 'awaiting_payment' | 'failed'
      readonly failReason?: FailReason
      readonly orderedPizzaIds: readonly PizzaId[]
      readonly droppedPizzaIds: readonly PizzaId[]
    }
  | { readonly type: 'collection_cancelled'; readonly affectedPeople: number }
  | { readonly type: 'host_transferred'; readonly from: PersonId; readonly to: PersonId }
  | { readonly type: 'collection_paid' }
  | { readonly type: 'clock_advanced'; readonly ms: number }

export interface EventRecord {
  /** Auto-increment: the order events happened in. */
  readonly seq: number
  readonly collectionId: CollectionId
  /** Collection version after this event. */
  readonly version: number
  /** On the collection's clock. */
  readonly at: Timestamp
  /** null — the system did it (closing by the timer, time travel). */
  readonly actorId: PersonId | null
  readonly event: CollectionEvent
  /** How it touched each participant's money — their personal log. */
  readonly effects: readonly MoneyEffect[]
}

/** A signal that something changed — never the data itself: listeners refetch. */
export type Change =
  | { readonly type: 'collection'; readonly collectionId: CollectionId; readonly version: number }
  | { readonly type: 'people' }
  | { readonly type: 'reset' }

export type ChangeListener = (change: Change) => void
