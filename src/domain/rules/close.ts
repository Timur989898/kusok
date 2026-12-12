import type { Menu } from '../catalog/menu'
import { computeBill, isFilled, type Bill } from '../money'
import type { CollectionState, FailReason, PizzaId } from '../model'
import { LIMITS } from './limits'
import { participants } from './state'

export type CloseOutcome =
  | {
      readonly status: 'awaiting_payment'
      readonly orderedPizzaIds: readonly PizzaId[]
      readonly droppedPizzaIds: readonly PizzaId[]
      readonly bill: Bill
    }
  | {
      readonly status: 'failed'
      readonly failReason: FailReason
      readonly droppedPizzaIds: readonly PizzaId[]
    }

/**
 * What closing does (DECISIONS.md → дедлайн): carts are gone, pizzas under the minimum don't go,
 * and the order happens only with at least one pizza and three people in it.
 * Pure and repeatable — the server applies it once, while the status is still «Идёт сбор».
 */
export function closeOutcome(state: CollectionState, menu: Menu): CloseOutcome {
  const ordered = state.pizzas.filter((pizza) => isFilled(menu, pizza))
  const orderedIds = new Set(ordered.map((pizza) => pizza.id))
  const droppedPizzaIds = state.pizzas
    .filter((pizza) => !orderedIds.has(pizza.id))
    .map((pizza) => pizza.id)

  if (ordered.length === 0) {
    return {
      status: 'failed',
      failReason: 'no_pizzas',
      droppedPizzaIds: state.pizzas.map((pizza) => pizza.id),
    }
  }

  const bill = computeBill(menu, { pizzas: ordered, confirmationOrder: participants(state) })
  if (bill.people.length < LIMITS.minParticipants) {
    return {
      status: 'failed',
      failReason: 'too_few_people',
      droppedPizzaIds: state.pizzas.map((pizza) => pizza.id),
    }
  }

  return { status: 'awaiting_payment', orderedPizzaIds: [...orderedIds], droppedPizzaIds, bill }
}
