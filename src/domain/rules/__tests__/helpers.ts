import { MENU } from '../../catalog/menu'
import type {
  CollectionState,
  CollectionStatus,
  Confirmation,
  PizzaWithSlices,
  Settlement,
} from '../../model'
import { closeOutcome } from '../close'

export const NOW = Date.UTC(2026, 11, 12, 12, 0)
export const MINUTE = 60_000
export const HOUR = 60 * MINUTE

/** [halves, layout]: "margherita" or ["margherita", "pepperoni"]; layout as in money tests, "AAAA BB..". */
export type PizzaSpec = readonly [string | readonly [string, string], string]

interface StateOptions {
  readonly pizzas?: readonly PizzaSpec[]
  readonly status?: CollectionStatus
  readonly hostId?: string
  readonly deadlineAt?: number
}

/**
 * A collection state for rule tests. Pizzas get ids p1, p2…; every person gets one confirmation
 * with all their slices, in the order they first appear in the layouts.
 */
export function makeState(options: StateOptions = {}): CollectionState {
  const hostId = options.hostId ?? 'A'
  const pizzas: PizzaWithSlices[] = (options.pizzas ?? []).map(([halves, layout], index) => {
    const compact = layout.replace(/\s/g, '')
    if (compact.length !== MENU.rules.slicesPerPizza) throw new Error(`Bad layout "${layout}"`)
    const [first, second] = typeof halves === 'string' ? [halves, halves] : halves
    return {
      id: `p${index + 1}`,
      collectionId: 'c1',
      number: index + 1,
      halves: [first, second],
      createdAt: NOW - HOUR,
      createdBy: hostId,
      slices: [...compact].map((cell) => (cell === '.' ? null : cell)),
    }
  })

  const order: string[] = []
  const slicesOf = new Map<string, { pizzaId: string; index: number }[]>()
  for (const pizza of pizzas) {
    pizza.slices.forEach((owner, index) => {
      if (owner === null) return
      if (!slicesOf.has(owner)) {
        order.push(owner)
        slicesOf.set(owner, [])
      }
      slicesOf.get(owner)!.push({ pizzaId: pizza.id, index })
    })
  }
  const confirmations: Confirmation[] = order.map((personId, index) => ({
    id: `k${index + 1}`,
    collectionId: 'c1',
    personId,
    at: NOW - (order.length - index) * MINUTE,
    slices: slicesOf.get(personId)!,
  }))

  return {
    collection: {
      id: 'c1',
      title: 'Пятница',
      hostId,
      createdAt: NOW - 2 * HOUR,
      deadlineAt: options.deadlineAt ?? NOW + HOUR,
      clockOffset: 0,
      status: options.status ?? 'open',
      version: 1,
    },
    pizzas,
    confirmations,
  }
}

/** Closes the state as the server would and returns it in the resulting status. */
export function closed(state: CollectionState): CollectionState {
  const outcome = closeOutcome(state, MENU)
  const settlement: Settlement | undefined =
    outcome.status === 'awaiting_payment'
      ? { collectionId: state.collection.id, closedAt: NOW, bill: outcome.bill }
      : undefined
  return {
    ...state,
    collection: { ...state.collection, status: outcome.status, closedAt: NOW },
    settlement,
  }
}
