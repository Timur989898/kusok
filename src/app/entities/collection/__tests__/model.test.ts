import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import type { KusokApi } from '@/api'
import type { CollectionState } from '@/domain'
import { makeState } from '@/domain/rules/__tests__/helpers'
import { provideApi } from '@/app/shared/api'
import { useCollectionStore } from '../model'

/** A stand-in API that serves whatever state the test sets. */
function fakeApi(initial: CollectionState) {
  let current = initial
  const api = {
    getCollection: vi.fn<KusokApi['getCollection']>(async () => current),
    getEvents: vi.fn<KusokApi['getEvents']>(async () => []),
    closeIfDue: vi.fn<KusokApi['closeIfDue']>(async () => ({ ok: true, data: { closed: false } })),
  }
  provideApi(api as unknown as KusokApi)
  return {
    api,
    serve: (state: CollectionState) => {
      current = state
    },
  }
}

const withVersion = (state: CollectionState, version: number): CollectionState => ({
  ...state,
  collection: { ...state.collection, version },
})

describe('collection store', () => {
  beforeEach(() => setActivePinia(createPinia()))

  it('opens a collection, closing it first if its deadline has come', async () => {
    const { api } = fakeApi(makeState({ pizzas: [['margherita', 'AAAA ....']] }))
    const store = useCollectionStore()

    await store.open('c1')

    expect(api.closeIfDue).toHaveBeenCalledWith('c1')
    expect(store.status).toBe('ready')
    expect(store.state?.pizzas).toHaveLength(1)
  })

  it('refetches only on a newer version and keeps unchanged pizzas', async () => {
    const first = withVersion(
      makeState({
        pizzas: [
          ['margherita', 'AAAA ....'],
          ['pepperoni', 'B... ....'],
        ],
      }),
      3,
    )
    const { api, serve } = fakeApi(first)
    const store = useCollectionStore()
    await store.open('c1')
    const untouched = store.state?.pizzas[0]

    store.onChange({ type: 'collection', collectionId: 'c1', version: 3 })
    store.onChange({ type: 'collection', collectionId: 'other', version: 9 })
    expect(api.getCollection).toHaveBeenCalledTimes(1)

    serve(
      withVersion(
        makeState({
          pizzas: [
            ['margherita', 'AAAA ....'],
            ['pepperoni', 'BB.. ....'],
          ],
        }),
        4,
      ),
    )
    store.onChange({ type: 'collection', collectionId: 'c1', version: 4 })
    await vi.waitFor(() => expect(store.state?.collection.version).toBe(4))

    expect(store.state?.pizzas[0]).toBe(untouched)
    expect(store.state?.pizzas[1]?.slices[1]).toBe('B')
  })

  it('says when the collection does not exist', async () => {
    const { serve } = fakeApi(makeState())
    serve(undefined as unknown as CollectionState)
    const store = useCollectionStore()

    await store.open('nope')

    expect(store.status).toBe('missing')
  })
})

describe('collection store commands', () => {
  beforeEach(() => setActivePinia(createPinia()))

  it('sends a command for the collection on screen, and refuses without one', async () => {
    const { api } = fakeApi(makeState({ pizzas: [['margherita', 'AAAA ....']] }))
    const markPaid = vi.fn<KusokApi['markPaid']>(async () => ({ ok: true, data: undefined }))
    Object.assign(api, { markPaid })
    const store = useCollectionStore()

    expect(await store.markPaid()).toMatchObject({
      ok: false,
      error: { code: 'COLLECTION_NOT_FOUND' },
    })
    await store.open('c1')
    expect(await store.markPaid()).toEqual({ ok: true, data: undefined })
    expect(markPaid).toHaveBeenCalledWith('c1')
  })
})
