import { defineStore } from 'pinia'
import { ref, shallowRef } from 'vue'

import type { Change, CollectionId, CollectionState, EventRecord } from '@/domain'
import { useApi } from '@/app/shared/api'
import { reuseUnchanged } from './lib'

/** All collections for the list screen. */
export const useCollectionsStore = defineStore('collections', () => {
  const api = useApi()
  const states = shallowRef<CollectionState[]>([])
  const loaded = ref(false)

  async function load(): Promise<void> {
    states.value = await api.listCollections()
    loaded.value = true
  }

  return { states, loaded, load }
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

  return { id, state, events, status, open, refresh, leave, onChange }
})
