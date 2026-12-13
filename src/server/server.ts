import {
  canAddPizza,
  canAdvanceClock,
  canCancel,
  canChangeDeadline,
  canChangeHalves,
  canCloseNow,
  canConfirm,
  canDeletePizza,
  canMarkPaid,
  canRetypeHalf,
  canTransferHost,
  closeOutcome,
  collectionNow,
  fail,
  isDeadlinePassed,
  moneyEffects,
  ok,
  TIME,
  validateCollectionDraft,
  validatePersonDraft,
  type Change,
  type Collection,
  type CollectionDraft,
  type CollectionEvent,
  type CollectionId,
  type CollectionState,
  type Confirmation,
  type DomainError,
  type EventRecord,
  type Menu,
  type MenuItemId,
  type Person,
  type PersonDraft,
  type PersonId,
  type Pizza,
  type PizzaId,
  type Result,
  type SliceRequest,
  type Timestamp,
} from '@/domain'
import type { Clock, IdSource } from './deps'
import { createDemo } from './demo'
import type { ChangeFeed } from './feed'
import { ensureSeeded } from './seed'
import { isStorageError, type KusokDb } from './storage/db'
import { loadAllStates, loadCollectionState } from './storage/state'

export interface ServerDeps {
  readonly db: KusokDb
  readonly menu: Menu
  readonly clock: Clock
  readonly ids: IdSource
  readonly feed: ChangeFeed
}

type Halves = readonly [MenuItemId, MenuItemId]

/** What a command did: its answer and the event to record. No event — nothing changed. */
interface Done<T> {
  readonly data: T
  readonly event: CollectionEvent | null
}

const passError = <T>(result: { readonly error: DomainError }): Result<T> => ({
  ok: false,
  error: result.error,
})

const done = <T>(data: T, event: CollectionEvent | null): Result<Done<T>> => ok({ data, event })

/** Commands never throw (CLAUDE.md): a failing browser storage becomes an error code too. */
async function guarded<T>(run: () => Promise<Result<T>>): Promise<Result<T>> {
  try {
    return await run()
  } catch (error) {
    // The storage key guards slices even if a check was somehow skipped: the transaction is rolled back.
    if (error instanceof Error && error.name === 'ConstraintError') return fail('SLICE_TAKEN')
    if (isStorageError(error)) return fail('STORAGE_FAILED')
    throw error
  }
}

/**
 * The backend that lives in the browser (CLAUDE.md → Архитектура). Every command is one
 * read-write transaction: load the collection → check the domain rule → write → bump the version →
 * append the event with money effects. The change signal goes out only after the commit.
 * The acting person comes first, like the user of an authenticated request.
 */
export function createServer({ db, menu, clock, ids, feed }: ServerDeps) {
  const collectionTables = [
    db.people,
    db.collections,
    db.pizzas,
    db.slices,
    db.confirmations,
    db.settlements,
    db.events,
  ]

  async function command<T>(
    collectionId: CollectionId,
    actorId: PersonId | null,
    work: (state: CollectionState, now: Timestamp) => Promise<Result<Done<T>>>,
  ): Promise<Result<T>> {
    let change: Change | undefined
    const result = await guarded(() =>
      db.transaction('rw', collectionTables, async (): Promise<Result<T>> => {
        if (actorId !== null && !(await db.people.get(actorId))) {
          return fail('UNKNOWN_PERSON', { personId: actorId })
        }
        const before = await loadCollectionState(db, menu, collectionId)
        if (!before) return fail('COLLECTION_NOT_FOUND', { collectionId })

        const now = collectionNow(before.collection, clock.now())
        const outcome = await work(before, now)
        if (!outcome.ok) return passError(outcome)
        const { data, event } = outcome.data
        if (event === null) return ok(data)

        const version = before.collection.version + 1
        await db.collections.update(collectionId, { version })
        const after = await loadCollectionState(db, menu, collectionId)
        const stillOpen = before.collection.status === 'open' && after?.collection.status === 'open'
        const effects = after && stillOpen ? moneyEffects(menu, before, after) : []
        await db.events.add({ collectionId, version, at: now, actorId, event, effects })
        change = { type: 'collection', collectionId, version }
        return ok(data)
      }),
    )
    if (change) feed.publish(change)
    return result
  }

  async function writeHalves(
    state: CollectionState,
    pizzaId: PizzaId,
    halves: Halves,
  ): Promise<Result<Done<void>>> {
    const pizza = state.pizzas.find((candidate) => candidate.id === pizzaId)!
    if (pizza.halves[0] === halves[0] && pizza.halves[1] === halves[1]) return done(undefined, null)
    await db.pizzas.update(pizzaId, { halves: [halves[0], halves[1]] })
    return done(undefined, {
      type: 'halves_changed',
      pizzaId,
      number: pizza.number,
      before: pizza.halves,
      after: [halves[0], halves[1]],
    })
  }

  async function close(state: CollectionState, now: Timestamp): Promise<CollectionEvent> {
    const outcome = closeOutcome(state, menu)
    const id = state.collection.id
    if (outcome.status === 'awaiting_payment') {
      await db.collections.update(id, { status: outcome.status, closedAt: now })
      await db.settlements.put({ collectionId: id, closedAt: now, bill: outcome.bill })
      return {
        type: 'collection_closed',
        status: outcome.status,
        orderedPizzaIds: outcome.orderedPizzaIds,
        droppedPizzaIds: outcome.droppedPizzaIds,
      }
    }
    await db.collections.update(id, {
      status: outcome.status,
      failReason: outcome.failReason,
      closedAt: now,
    })
    return {
      type: 'collection_closed',
      status: outcome.status,
      failReason: outcome.failReason,
      orderedPizzaIds: [],
      droppedPizzaIds: outcome.droppedPizzaIds,
    }
  }

  async function closeIfDue(collectionId: CollectionId): Promise<Result<{ closed: boolean }>> {
    return command<{ closed: boolean }>(collectionId, null, async (state, now) => {
      if (state.collection.status !== 'open' || !isDeadlinePassed(state, now)) {
        return done({ closed: false }, null)
      }
      return done({ closed: true }, await close(state, now))
    })
  }

  const server = {
    /** Seeds the people from data/people.json on the first run. */
    init: () => ensureSeeded(db, clock),

    listPeople: (): Promise<Person[]> => db.people.orderBy('createdAt').toArray(),

    listCollections: (): Promise<CollectionState[]> =>
      db.transaction('r', collectionTables, () => loadAllStates(db, menu)),

    getCollection: (collectionId: CollectionId): Promise<CollectionState | undefined> =>
      db.transaction('r', collectionTables, () => loadCollectionState(db, menu, collectionId)),

    getEvents: (collectionId: CollectionId): Promise<EventRecord[]> =>
      db.events.where('collectionId').equals(collectionId).sortBy('seq'),

    async createPerson(draft: PersonDraft): Promise<Result<Person>> {
      const result = await guarded(() =>
        db.transaction('rw', db.people, async (): Promise<Result<Person>> => {
          const valid = validatePersonDraft(draft, await db.people.toArray())
          if (!valid.ok) return passError(valid)
          const person: Person = { id: ids.next(), ...valid.data, createdAt: clock.now() }
          await db.people.add(person)
          return ok(person)
        }),
      )
      if (result.ok) feed.publish({ type: 'people' })
      return result
    },

    async createCollection(actorId: PersonId, draft: CollectionDraft): Promise<Result<Collection>> {
      const valid = validateCollectionDraft(draft)
      if (!valid.ok) return passError(valid)
      const now = clock.now()
      const collection: Collection = {
        id: ids.next(),
        title: valid.data.title,
        hostId: actorId,
        createdAt: now,
        deadlineAt: now + valid.data.durationHours * TIME.HOUR,
        clockOffset: 0,
        status: 'open',
        version: 1,
      }
      const result = await guarded(() =>
        db.transaction(
          'rw',
          [db.people, db.collections, db.events],
          async (): Promise<Result<Collection>> => {
            if (!(await db.people.get(actorId)))
              return fail('UNKNOWN_PERSON', { personId: actorId })
            await db.collections.add(collection)
            await db.events.add({
              collectionId: collection.id,
              version: 1,
              at: now,
              actorId,
              event: {
                type: 'collection_created',
                title: collection.title,
                deadlineAt: collection.deadlineAt,
              },
              effects: [],
            })
            return ok(collection)
          },
        ),
      )
      if (result.ok) feed.publish({ type: 'collection', collectionId: collection.id, version: 1 })
      return result
    },

    addPizza: (actorId: PersonId, collectionId: CollectionId, halves: Halves) =>
      command<Pizza>(collectionId, actorId, async (state, now) => {
        const check = canAddPizza(state, menu, halves, now)
        if (!check.ok) return passError(check)
        const number = Math.max(0, ...state.pizzas.map((pizza) => pizza.number)) + 1
        const pizza: Pizza = {
          id: ids.next(),
          collectionId,
          number,
          halves: [halves[0], halves[1]],
          createdAt: now,
          createdBy: actorId,
        }
        await db.pizzas.add(pizza)
        return done(pizza, { type: 'pizza_added', pizzaId: pizza.id, number, halves: pizza.halves })
      }),

    changeHalves: (
      actorId: PersonId,
      collectionId: CollectionId,
      pizzaId: PizzaId,
      halves: Halves,
    ) =>
      command<void>(collectionId, actorId, async (state, now) => {
        const check = canChangeHalves(state, menu, pizzaId, halves, now)
        if (!check.ok) return passError(check)
        return writeHalves(state, pizzaId, halves)
      }),

    /** One half only: the other one is read inside the transaction (see canRetypeHalf). */
    retypeHalf: (
      actorId: PersonId,
      collectionId: CollectionId,
      pizzaId: PizzaId,
      half: 0 | 1,
      menuItemId: MenuItemId,
    ) =>
      command<void>(collectionId, actorId, async (state, now) => {
        const check = canRetypeHalf(state, menu, pizzaId, half, menuItemId, now)
        if (!check.ok) return passError(check)
        return writeHalves(state, pizzaId, check.data)
      }),

    deletePizza: (actorId: PersonId, collectionId: CollectionId, pizzaId: PizzaId) =>
      command<void>(collectionId, actorId, async (state, now) => {
        const check = canDeletePizza(state, pizzaId, now)
        if (!check.ok) return passError(check)
        const pizza = state.pizzas.find((candidate) => candidate.id === pizzaId)!
        await db.pizzas.delete(pizzaId)
        return done(undefined, { type: 'pizza_deleted', pizzaId, number: pizza.number })
      }),

    confirmSlices: (
      actorId: PersonId,
      collectionId: CollectionId,
      slices: readonly SliceRequest[],
    ) =>
      command<Confirmation>(collectionId, actorId, async (state, now) => {
        const check = canConfirm(state, menu, actorId, slices, now)
        if (!check.ok) return passError(check)
        const confirmation: Confirmation = {
          id: ids.next(),
          collectionId,
          personId: actorId,
          at: now,
          slices: check.data,
        }
        await db.confirmations.add(confirmation)
        for (const slice of check.data) {
          await db.slices.add({
            ...slice,
            collectionId,
            ownerId: actorId,
            confirmationId: confirmation.id,
          })
        }
        return done(confirmation, {
          type: 'slices_confirmed',
          confirmationId: confirmation.id,
          slices: confirmation.slices,
        })
      }),

    changeDeadline: (actorId: PersonId, collectionId: CollectionId, deadlineAt: Timestamp) =>
      command<void>(collectionId, actorId, async (state, now) => {
        const check = canChangeDeadline(state, actorId, deadlineAt, now)
        if (!check.ok) return passError(check)
        await db.collections.update(collectionId, { deadlineAt })
        return done(undefined, {
          type: 'deadline_changed',
          before: state.collection.deadlineAt,
          after: deadlineAt,
        })
      }),

    closeNow: (actorId: PersonId, collectionId: CollectionId) =>
      command<void>(collectionId, actorId, async (state, now) => {
        const check = canCloseNow(state, actorId)
        if (!check.ok) return passError(check)
        return done(undefined, await close(state, now))
      }),

    /** Idempotent: any tab may call it on open and by a timer; only the first call closes. */
    closeIfDue,

    /**
     * Every tab calls this every couple of seconds. A cheap read picks the overdue collections first;
     * only they get a read-write transaction, where closeIfDue checks status and time again.
     */
    async closeAllDue(): Promise<void> {
      const realNow = clock.now()
      const due = await db.collections
        .where('status')
        .equals('open')
        .filter((collection) => collectionNow(collection, realNow) >= collection.deadlineAt)
        .primaryKeys()
      for (const collectionId of due) await closeIfDue(collectionId)
    },

    cancel: (actorId: PersonId, collectionId: CollectionId) =>
      command<void>(collectionId, actorId, async (state, now) => {
        const check = canCancel(state, actorId, now)
        if (!check.ok) return passError(check)
        await db.collections.update(collectionId, { status: 'cancelled', closedAt: now })
        return done(undefined, {
          type: 'collection_cancelled',
          affectedPeople: check.data.affectedPeople,
        })
      }),

    transferHost: (actorId: PersonId, collectionId: CollectionId, toPersonId: PersonId) =>
      command<void>(collectionId, actorId, async (state) => {
        const check = canTransferHost(state, actorId, toPersonId)
        if (!check.ok) return passError(check)
        await db.collections.update(collectionId, { hostId: toPersonId })
        return done(undefined, { type: 'host_transferred', from: actorId, to: toPersonId })
      }),

    markPaid: (actorId: PersonId, collectionId: CollectionId) =>
      command<void>(collectionId, actorId, async (state, now) => {
        const check = canMarkPaid(state, actorId)
        if (!check.ok) return passError(check)
        await db.collections.update(collectionId, { status: 'paid', paidAt: now })
        return done(undefined, { type: 'collection_paid' })
      }),

    /** Testing tool: moves the collection's clock forward, then closes it if the deadline has come. */
    async advanceClock(collectionId: CollectionId, ms: number): Promise<Result<void>> {
      const moved = await command<void>(collectionId, null, async (state) => {
        const check = canAdvanceClock(state, ms)
        if (!check.ok) return passError(check)
        await db.collections.update(collectionId, {
          clockOffset: state.collection.clockOffset + ms,
        })
        return done(undefined, { type: 'clock_advanced', ms })
      })
      if (!moved.ok) return moved
      await closeIfDue(collectionId)
      return ok(undefined)
    },

    /** «Сбросить всё»: empties the database and seeds the people again. */
    async resetAll(): Promise<void> {
      await db.transaction('rw', [...collectionTables, db.meta], async () => {
        await Promise.all([...collectionTables, db.meta].map((table) => table.clear()))
      })
      await ensureSeeded(db, clock)
      feed.publish({ type: 'reset' })
    },
  }

  return {
    ...server,
    /** «Демо-сбор»: ordinary commands played by people from people.json, see demo.ts. */
    createDemo: () => createDemo(server),
  }
}

export type KusokServer = ReturnType<typeof createServer>
