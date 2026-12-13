import { defineStore } from 'pinia'
import { ref, shallowRef } from 'vue'

import {
  fail,
  type Change,
  type CollectionDraft,
  type CollectionId,
  type CollectionState,
  type EventRecord,
  type MenuItemId,
  type PersonId,
  type PizzaId,
  type Result,
  type SliceRequest,
  type Timestamp,
} from '@/domain'
import { useApi } from '@/app/shared/api'
import { reuseUnchanged } from './lib'

type Halves = readonly [MenuItemId, MenuItemId]

/** All collections for the list screen, and what makes new ones. */
export const useCollectionsStore = defineStore('collections', () => {
  const api = useApi()
  const states = shallowRef<CollectionState[]>([])
  const loaded = ref(false)

  async function load(): Promise<void> {
    states.value = await api.listCollections()
    loaded.value = true
  }

  const create = (draft: CollectionDraft) => api.createCollection(draft)

  /** «Панель проверки»: testing tools, not product features. */
  const createDemo = () => api.dev.createDemo()
  const resetAll = () => api.dev.resetAll()

  return { states, loaded, load, create, createDemo, resetAll }
})

export type CollectionLoadStatus = 'idle' | 'loading' | 'ready' | 'missing'

/** The collection on screen, refetched on every newer version from any tab. */
export const useCollectionStore = defineStore('collection', () => {
  const api = useApi()
  const id = ref<CollectionId | null>(null)
  const state = shallowRef<CollectionState | undefined>()
  const events = shallowRef<EventRecord[]>([])
  const status = ref<CollectionLoadStatus>('idle')
  let request = 0

  async function refresh(): Promise<void> {
    const current = id.value
    if (current === null) return
    const ticket = ++request
    const [next, nextEvents] = await Promise.all([
      api.getCollection(current),
      api.getEvents(current),
    ])
    if (ticket !== request || id.value !== current) return
    if (!next) {
      state.value = undefined
      events.value = []
      status.value = 'missing'
      return
    }
    state.value = reuseUnchanged(state.value, next)
    events.value = nextEvents
    status.value = 'ready'
  }

  async function open(collectionId: CollectionId): Promise<void> {
    if (id.value !== collectionId) {
      id.value = collectionId
      state.value = undefined
      events.value = []
      status.value = 'loading'
    }
    await api.closeIfDue(collectionId)
    await refresh()
  }

  function leave(): void {
    id.value = null
    state.value = undefined
    events.value = []
    status.value = 'idle'
    request += 1
  }

  /** Refetch only when the signal is about this collection and is newer than what we show. */
  function onChange(change: Change): void {
    if (change.type === 'reset') {
      void refresh()
      return
    }
    if (change.type !== 'collection' || change.collectionId !== id.value) return
    if (change.version > (state.value?.collection.version ?? 0)) void refresh()
  }

  /**
   * Commands on the collection on screen (CLAUDE.md: components go to stores, stores to api/).
   * They return the API's Result; the change signal then refreshes the state — no manual refetch.
   */
  function onOpen<T>(run: (collectionId: CollectionId) => Promise<Result<T>>): Promise<Result<T>> {
    const current = id.value
    return current === null ? Promise.resolve(fail('COLLECTION_NOT_FOUND')) : run(current)
  }

  const addPizza = (halves: Halves) => onOpen((c) => api.addPizza(c, halves))
  const changeHalves = (pizzaId: PizzaId, halves: Halves) =>
    onOpen((c) => api.changeHalves(c, pizzaId, halves))
  const retypeHalf = (pizzaId: PizzaId, half: 0 | 1, menuItemId: MenuItemId) =>
    onOpen((c) => api.retypeHalf(c, pizzaId, half, menuItemId))
  const deletePizza = (pizzaId: PizzaId) => onOpen((c) => api.deletePizza(c, pizzaId))
  const confirm = (slices: readonly SliceRequest[]) => onOpen((c) => api.confirmSlices(c, slices))
  const changeDeadline = (deadlineAt: Timestamp) => onOpen((c) => api.changeDeadline(c, deadlineAt))
  const closeNow = () => onOpen((c) => api.closeNow(c))
  const closeIfDue = () => onOpen((c) => api.closeIfDue(c))
  const cancel = () => onOpen((c) => api.cancel(c))
  const transferHost = (personId: PersonId) => onOpen((c) => api.transferHost(c, personId))
  const markPaid = () => onOpen((c) => api.markPaid(c))
  const advanceClock = (ms: number) => onOpen((c) => api.dev.advanceClock(c, ms))

  return {
    id,
    state,
    events,
    status,
    open,
    refresh,
    leave,
    onChange,
    addPizza,
    changeHalves,
    retypeHalf,
    deletePizza,
    confirm,
    changeDeadline,
    closeNow,
    closeIfDue,
    cancel,
    transferHost,
    markPaid,
    advanceClock,
  }
})
