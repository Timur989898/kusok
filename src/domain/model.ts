import type { MenuItemId } from './catalog/menu'
import type { Bill, PersonId } from './money'

/** Milliseconds since epoch. Rules always get "now" on the collection's own clock. */
export type Timestamp = number
export type CollectionId = string
export type PizzaId = string
export type ConfirmationId = string

export interface Person {
  readonly id: PersonId
  readonly name: string
  readonly note: string
  readonly emoji: string
  readonly createdAt: Timestamp
}

/** Statuses from docs/STATES.md → Сбор. */
export type CollectionStatus = 'open' | 'awaiting_payment' | 'paid' | 'failed' | 'cancelled'
export type FailReason = 'no_pizzas' | 'too_few_people'

export interface Collection {
  readonly id: CollectionId
  readonly title: string
  readonly hostId: PersonId
  readonly createdAt: Timestamp
  /** On the collection's clock: real time + clockOffset. */
  readonly deadlineAt: Timestamp
  /** Forward-only time travel for testing, in ms. */
  readonly clockOffset: number
  readonly status: CollectionStatus
  readonly failReason?: FailReason
  readonly closedAt?: Timestamp
  readonly paidAt?: Timestamp
  /** Bumped by every change; tabs refetch on a newer version. */
  readonly version: number
}

export interface Pizza {
  readonly id: PizzaId
  readonly collectionId: CollectionId
  /** Shown as «Пицца №N». */
  readonly number: number
  /** The same id twice means a whole pizza. */
  readonly halves: readonly [MenuItemId, MenuItemId]
  readonly createdAt: Timestamp
  readonly createdBy: PersonId
}

export interface SliceRef {
  readonly pizzaId: PizzaId
  /** 0–3 — first half, 4–7 — second half. */
  readonly index: number
}

/**
 * A slice someone asks to confirm, with the filling it had when they picked it. If the half has been
 * re-filled since, the confirmation doesn't go through — nobody gets a filling they didn't choose.
 */
export interface SliceRequest extends SliceRef {
  readonly menuItemId?: MenuItemId
}

/** One irreversible confirmation: a person takes these slices. */
export interface Confirmation {
  readonly id: ConfirmationId
  readonly collectionId: CollectionId
  readonly personId: PersonId
  readonly at: Timestamp
  readonly slices: readonly SliceRef[]
}

/** Frozen when the collection closes into «Ожидает оплаты». Debts go to whoever is host now. */
export interface Settlement {
  readonly collectionId: CollectionId
  readonly closedAt: Timestamp
  readonly bill: Bill
}

/** A pizza together with its confirmed owners per slice; null — free. */
export interface PizzaWithSlices extends Pizza {
  readonly slices: readonly (PersonId | null)[]
}

/** Everything the rules need to know about one collection. */
export interface CollectionState {
  readonly collection: Collection
  readonly pizzas: readonly PizzaWithSlices[]
  /** In the order they happened. */
  readonly confirmations: readonly Confirmation[]
  readonly settlement?: Settlement
}
