import {
  participants,
  participantStatus,
  type CollectionState,
  type ParticipantStatus,
  type PersonBill,
  type PersonId,
} from '@/domain'

/** One line of «кто кому сколько». Every debt goes to whoever is host now (DECISIONS.md). */
export interface SettlementRow {
  readonly personId: PersonId
  readonly rubles: number
  readonly isHost: boolean
}

/** What the closed collection means for me. */
export type MyOutcome =
  | { readonly kind: 'debtor'; readonly status: ParticipantStatus; readonly line: PersonBill }
  | {
      readonly kind: 'host'
      readonly status: ParticipantStatus
      readonly owedRubles: number
      readonly ownRubles?: number
    }
  | { readonly kind: 'nothing'; readonly status: ParticipantStatus }

export interface SettlementView {
  readonly hostId: PersonId
  readonly orderRubles: number
  readonly discountPercent: number
  /** What the others owe the host: the order minus the host's own share. */
  readonly owedToHostRubles: number
  /** In confirmation order, as in the bill. */
  readonly rows: readonly SettlementRow[]
  /** Participants whose pizzas didn't fill — «Без пиццы». */
  readonly noPizza: readonly PersonId[]
  readonly me: MyOutcome
}

/**
 * The frozen bill seen by me, with debts pointed at the current host. Only for «Ожидает оплаты»
 * and «Оплачен»: a failed or cancelled collection has no bill.
 */
export function settlementView(state: CollectionState, me: PersonId): SettlementView | undefined {
  const bill = state.settlement?.bill
  if (!bill) return undefined

  const hostId = state.collection.hostId
  const rows = bill.people.map((person) => ({
    personId: person.personId,
    rubles: person.totalRubles,
    isHost: person.personId === hostId,
  }))
  const hostShare = rows.find((row) => row.isHost)?.rubles
  const owedToHostRubles = bill.orderTotalRubles - (hostShare ?? 0)
  const inOrder = new Set(rows.map((row) => row.personId))

  const status = participantStatus(state, me)
  const myLine = bill.people.find((person) => person.personId === me)
  let outcome: MyOutcome
  if (me === hostId) {
    outcome = { kind: 'host', status, owedRubles: owedToHostRubles, ownRubles: hostShare }
  } else if (myLine) {
    outcome = { kind: 'debtor', status, line: myLine }
  } else {
    outcome = { kind: 'nothing', status }
  }

  return {
    hostId,
    orderRubles: bill.orderTotalRubles,
    discountPercent: bill.discountPercent,
    owedToHostRubles,
    rows,
    noPizza: participants(state).filter((id) => !inOrder.has(id)),
    me: outcome,
  }
}
