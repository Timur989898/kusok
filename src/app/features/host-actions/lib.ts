import {
  closeOutcome,
  participants,
  type CollectionState,
  type FailReason,
  type Menu,
  type PersonId,
} from '@/domain'

export interface DroppedPizza {
  readonly pizzaId: string
  readonly number: number
  readonly taken: number
  /** Who loses how many slices, the biggest loss first. */
  readonly owners: readonly { readonly personId: PersonId; readonly slices: number }[]
}

export interface ClosePreview {
  /** null — the order goes; otherwise nothing goes, and why. */
  readonly failReason: FailReason | null
  readonly dropped: readonly DroppedPizza[]
  /** People whose every slice is in a pizza that doesn't go. */
  readonly leftWithout: readonly PersonId[]
}

/**
 * What «Закрыть сейчас» would do, from the same rule the server applies (DECISIONS.md → дедлайн),
 * so the host sees whom it cuts before pressing the button.
 */
export function closePreview(state: CollectionState, menu: Menu): ClosePreview {
  const outcome = closeOutcome(state, menu)
  const droppedIds = new Set(outcome.droppedPizzaIds)

  const dropped = state.pizzas
    .filter((pizza) => droppedIds.has(pizza.id))
    .map((pizza) => {
      const counts = new Map<PersonId, number>()
      for (const owner of pizza.slices) {
        if (owner !== null) counts.set(owner, (counts.get(owner) ?? 0) + 1)
      }
      return {
        pizzaId: pizza.id,
        number: pizza.number,
        taken: [...counts.values()].reduce((total, count) => total + count, 0),
        owners: [...counts]
          .map(([personId, slices]) => ({ personId, slices }))
          .sort((a, b) => b.slices - a.slices),
      }
    })

  const ordered = new Set(
    outcome.status === 'awaiting_payment'
      ? outcome.bill.people.map((person) => person.personId)
      : [],
  )
  return {
    failReason: outcome.status === 'failed' ? outcome.failReason : null,
    dropped,
    leftWithout: participants(state).filter((personId) => !ordered.has(personId)),
  }
}
