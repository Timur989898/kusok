import { fail, MENU, type PersonId, type Result } from '@/domain'
import {
  createBroadcastFeed,
  createServer,
  KusokDb,
  systemClock,
  uuidIds,
  type ChangeFeed,
  type Clock,
  type IdSource,
} from '@/server'
import type { KusokApi } from '../contract'

export interface LocalApiOptions {
  /** Who is acting now — the app passes its session; null means nobody is chosen. */
  readonly actorId: () => PersonId | null
  readonly db?: KusokDb
  readonly feed?: ChangeFeed
  readonly clock?: Clock
  readonly ids?: IdSource
}

/** The API backed by the in-browser server: IndexedDB for data, BroadcastChannel between tabs. */
export async function createLocalApi(options: LocalApiOptions): Promise<KusokApi> {
  const feed = options.feed ?? createBroadcastFeed()
  const server = createServer({
    db: options.db ?? new KusokDb(),
    menu: MENU,
    clock: options.clock ?? systemClock,
    ids: options.ids ?? uuidIds,
    feed,
  })
  await server.init()

  const asActor = async <T>(run: (actorId: PersonId) => Promise<Result<T>>): Promise<Result<T>> => {
    const actorId = options.actorId()
    return actorId === null ? fail('UNKNOWN_PERSON') : run(actorId)
  }

  return {
    listPeople: () => server.listPeople(),
    listCollections: () => server.listCollections(),
    getCollection: (collectionId) => server.getCollection(collectionId),
    getEvents: (collectionId) => server.getEvents(collectionId),

    createPerson: (draft) => server.createPerson(draft),
    createCollection: (draft) => asActor((actor) => server.createCollection(actor, draft)),
    addPizza: (collectionId, halves) =>
      asActor((actor) => server.addPizza(actor, collectionId, halves)),
    changeHalves: (collectionId, pizzaId, halves) =>
      asActor((actor) => server.changeHalves(actor, collectionId, pizzaId, halves)),
    retypeHalf: (collectionId, pizzaId, half, menuItemId) =>
      asActor((actor) => server.retypeHalf(actor, collectionId, pizzaId, half, menuItemId)),
    deletePizza: (collectionId, pizzaId) =>
      asActor((actor) => server.deletePizza(actor, collectionId, pizzaId)),
    confirmSlices: (collectionId, slices) =>
      asActor((actor) => server.confirmSlices(actor, collectionId, slices)),
    changeDeadline: (collectionId, deadlineAt) =>
      asActor((actor) => server.changeDeadline(actor, collectionId, deadlineAt)),
    closeNow: (collectionId) => asActor((actor) => server.closeNow(actor, collectionId)),
    cancel: (collectionId) => asActor((actor) => server.cancel(actor, collectionId)),
    transferHost: (collectionId, toPersonId) =>
      asActor((actor) => server.transferHost(actor, collectionId, toPersonId)),
    markPaid: (collectionId) => asActor((actor) => server.markPaid(actor, collectionId)),
    closeIfDue: (collectionId) => server.closeIfDue(collectionId),
    closeAllDue: () => server.closeAllDue(),

    dev: {
      advanceClock: (collectionId, ms) => server.advanceClock(collectionId, ms),
      resetAll: () => server.resetAll(),
      createDemo: () => server.createDemo(),
    },

    subscribe: (listener) => feed.subscribe(listener),
  }
}
