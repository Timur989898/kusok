import type {
  ChangeListener,
  Collection,
  CollectionDraft,
  CollectionId,
  CollectionState,
  Confirmation,
  EventRecord,
  MenuItemId,
  Person,
  PersonDraft,
  PersonId,
  Pizza,
  PizzaId,
  Result,
  SliceRequest,
  Timestamp,
} from '@/domain'

export type Halves = readonly [MenuItemId, MenuItemId]

/**
 * Everything the app may ask of the backend. Commands act as the current person — the API takes
 * them from the session, like an auth token, so no method has an actor parameter.
 * Today it runs in the tab (api/local); a backend would implement the same contract over HTTP + SSE.
 */
export interface KusokApi {
  listPeople(): Promise<Person[]>
  listCollections(): Promise<CollectionState[]>
  getCollection(collectionId: CollectionId): Promise<CollectionState | undefined>
  /** The collection's history with money effects — the source of the personal log. */
  getEvents(collectionId: CollectionId): Promise<EventRecord[]>

  createPerson(draft: PersonDraft): Promise<Result<Person>>
  createCollection(draft: CollectionDraft): Promise<Result<Collection>>
  addPizza(collectionId: CollectionId, halves: Halves): Promise<Result<Pizza>>
  /** Both halves of an empty pizza at once. */
  changeHalves(collectionId: CollectionId, pizzaId: PizzaId, halves: Halves): Promise<Result<void>>
  /** One empty half; the other one stays as it is now on the server. */
  retypeHalf(
    collectionId: CollectionId,
    pizzaId: PizzaId,
    half: 0 | 1,
    menuItemId: MenuItemId,
  ): Promise<Result<void>>
  deletePizza(collectionId: CollectionId, pizzaId: PizzaId): Promise<Result<void>>
  /** Pass each slice's filling as picked: if a half was re-filled since, nothing is confirmed. */
  confirmSlices(
    collectionId: CollectionId,
    slices: readonly SliceRequest[],
  ): Promise<Result<Confirmation>>
  changeDeadline(collectionId: CollectionId, deadlineAt: Timestamp): Promise<Result<void>>
  closeNow(collectionId: CollectionId): Promise<Result<void>>
  cancel(collectionId: CollectionId): Promise<Result<void>>
  transferHost(collectionId: CollectionId, toPersonId: PersonId): Promise<Result<void>>
  markPaid(collectionId: CollectionId): Promise<Result<void>>
  /** Safe to call any number of times; only the first call after the deadline closes. */
  closeIfDue(collectionId: CollectionId): Promise<Result<{ closed: boolean }>>
  closeAllDue(): Promise<void>

  /** «Панель проверки» — testing tools, not product features. */
  readonly dev: {
    advanceClock(collectionId: CollectionId, ms: number): Promise<Result<void>>
    resetAll(): Promise<void>
    /** «Демо-сбор»: a Friday in progress and a closed one, made by the usual commands. */
    createDemo(): Promise<
      Result<{ readonly openId: CollectionId; readonly closedId: CollectionId }>
    >
  }

  /** Signals about changes from this and other tabs. Returns unsubscribe. */
  subscribe(listener: ChangeListener): () => void
}
