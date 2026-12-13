import type { EventRecord, MoneyEffect, Person, PersonId, PizzaId } from '@/domain'
import { copy } from '@/app/shared/copy'
import { formatRubles } from '@/app/shared/lib/format'

export interface LogEntry {
  readonly seq: number
  readonly emoji: string
  readonly title: string
  readonly lines: readonly string[]
}

/**
 * Events everyone hears about, even without money effects: they change the fate of the whole order.
 * Time travel isn't one — it's a testing tool, and my money doesn't move from it.
 */
const FOR_EVERYONE = new Set<EventRecord['event']['type']>([
  'collection_created',
  'deadline_changed',
  'collection_closed',
  'collection_cancelled',
  'host_transferred',
  'collection_paid',
])

/** A confirmation per pizza, in the order the slices came: «+2 в №1, +1 в №2». */
function byPizza(slices: readonly { pizzaId: PizzaId }[], number: (pizzaId: PizzaId) => number) {
  const counts = new Map<PizzaId, number>()
  for (const { pizzaId } of slices) counts.set(pizzaId, (counts.get(pizzaId) ?? 0) + 1)
  return [...counts].map(([pizzaId, count]) => ({ count, number: number(pizzaId) }))
}

/**
 * «Мой лог» (DECISIONS.md → как понять, почему сумма изменилась): only what touched me — my own
 * actions, what changed my money, and collection-wide events. Newest first.
 */
export function personalLog(
  events: readonly EventRecord[],
  me: PersonId,
  people: ReadonlyMap<PersonId, Person>,
  pizzaNumbers: ReadonlyMap<PizzaId, number>,
  /** Pizzas where I have confirmed slices: closing tells me which of them don't go. */
  myPizzaIds: ReadonlySet<PizzaId> = new Set(),
): LogEntry[] {
  const nameOf = (id: PersonId | null): string =>
    id === me ? copy.log.you : ((id && people.get(id)?.name) ?? copy.log.someone)
  const emojiOf = (id: PersonId | null): string => (id && people.get(id)?.emoji) || '📓'
  const number = (pizzaId: PizzaId): number => pizzaNumbers.get(pizzaId) ?? 0

  const lineOf = (effect: MoneyEffect): string => {
    switch (effect.kind) {
      case 'pizza_filled':
        return `🎉 ${copy.log.pizzaFilled(number(effect.pizzaId))}`
      case 'discount_changed':
        return copy.log.discount(effect.before, effect.after)
      case 'total_changed':
        return copy.log.total(formatRubles(effect.before), formatRubles(effect.after))
      case 'cap_changed':
        return copy.log.cap(formatRubles(effect.before), formatRubles(effect.after))
    }
  }

  const entries: LogEntry[] = []
  for (const record of events) {
    const mine = record.effects.filter((effect) => effect.personId === me)
    const relevant = mine.length > 0 || record.actorId === me || FOR_EVERYONE.has(record.event.type)
    if (!relevant) continue

    const who = nameOf(record.actorId)
    const event = record.event
    const lines = mine.map(lineOf)
    let title: string
    let emoji = emojiOf(record.actorId)
    switch (event.type) {
      case 'collection_created':
        title = copy.log.created
        break
      case 'slices_confirmed':
        title = copy.log.confirmed(who, byPizza(event.slices, number))
        break
      case 'pizza_added':
        title = copy.log.pizzaAdded(who, event.number)
        break
      case 'halves_changed':
        title = copy.log.halvesChanged(who, event.number)
        break
      case 'pizza_deleted':
        title = copy.log.pizzaDeleted(who, event.number)
        break
      case 'deadline_changed':
        title = copy.log.deadlineChanged
        emoji = '🔔'
        break
      case 'collection_closed':
        title = event.status === 'awaiting_payment' ? copy.log.closed : copy.log.failed
        emoji = '🔔'
        for (const pizzaId of event.droppedPizzaIds) {
          if (myPizzaIds.has(pizzaId)) lines.push(`🚫 ${copy.log.pizzaDropped(number(pizzaId))}`)
        }
        break
      case 'collection_cancelled':
        title = copy.log.cancelled
        emoji = '✖️'
        break
      case 'host_transferred':
        title = copy.log.hostTransferred(nameOf(event.to))
        emoji = emojiOf(event.to)
        break
      case 'collection_paid':
        title = copy.log.paid
        emoji = '✅'
        break
      case 'clock_advanced':
        title = copy.log.clockAdvanced(Math.round(event.ms / 60_000))
        emoji = '⏩'
        break
    }
    entries.push({ seq: record.seq, emoji, title, lines })
  }
  return entries.reverse()
}
