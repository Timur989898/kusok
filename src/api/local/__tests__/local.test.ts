// @vitest-environment node
import { IDBFactory, IDBKeyRange } from 'fake-indexeddb'
import { afterEach, describe, expect, it, vi } from 'vitest'

import type { Change } from '@/domain'
import { createBroadcastFeed, KusokDb, type ChangeFeed } from '@/server'
import { createLocalApi } from '..'

const feeds: ChangeFeed[] = []
afterEach(() => feeds.splice(0).forEach((feed) => feed.close()))

/** One browser tab: its own API instance and session over a shared database and channel. */
async function openTab(factory: IDBFactory, channel: string, session: { id: string | null }) {
  const feed = createBroadcastFeed(channel)
  feeds.push(feed)
  return createLocalApi({
    actorId: () => session.id,
    db: new KusokDb('kusok-api-test', { indexedDB: factory, IDBKeyRange }),
    feed,
  })
}

describe('local API', () => {
  it('acts as whoever the session says, without an actor in the call', async () => {
    const session = { id: 'anya' as string | null }
    const api = await openTab(new IDBFactory(), 'api-actor', session)

    const collection = await api.createCollection({ title: '', durationHours: 1 })
    expect(collection).toMatchObject({ ok: true, data: { hostId: 'anya' } })
    if (!collection.ok) return

    session.id = 'borya'
    const pizza = await api.addPizza(collection.data.id, ['margherita', 'margherita'])
    expect(pizza).toMatchObject({ ok: true, data: { createdBy: 'borya' } })
  })

  it('refuses commands when nobody is chosen, but still answers queries', async () => {
    const api = await openTab(new IDBFactory(), 'api-nobody', { id: null })

    expect(await api.createCollection({ title: '', durationHours: 1 })).toMatchObject({
      error: { code: 'UNKNOWN_PERSON' },
    })
    expect(await api.listPeople()).toHaveLength(12)
  })

  it('lets another tab hear the change and read the new state', async () => {
    const factory = new IDBFactory()
    const anya = await openTab(factory, 'api-tabs', { id: 'anya' })
    const borya = await openTab(factory, 'api-tabs', { id: 'borya' })
    const heard = vi.fn<(change: Change) => void>()
    borya.subscribe(heard)

    const collection = await anya.createCollection({ title: '', durationHours: 1 })
    if (!collection.ok) throw new Error('collection')
    const id = collection.data.id
    const pizza = await anya.addPizza(id, ['margherita', 'margherita'])
    if (!pizza.ok) throw new Error('pizza')
    await anya.confirmSlices(id, [{ pizzaId: pizza.data.id, index: 0 }])

    await vi.waitFor(() =>
      expect(heard).toHaveBeenCalledWith({ type: 'collection', collectionId: id, version: 3 }),
    )
    const seenByBorya = await borya.getCollection(id)
    expect(seenByBorya?.pizzas[0]?.slices[0]).toBe('anya')
  })

  it('gives a slice to one of two tabs that confirm it at once', async () => {
    const factory = new IDBFactory()
    const anya = await openTab(factory, 'api-race', { id: 'anya' })
    const borya = await openTab(factory, 'api-race', { id: 'borya' })
    const collection = await anya.createCollection({ title: '', durationHours: 1 })
    if (!collection.ok) throw new Error('collection')
    const pizza = await anya.addPizza(collection.data.id, ['margherita', 'margherita'])
    if (!pizza.ok) throw new Error('pizza')
    const slice = [{ pizzaId: pizza.data.id, index: 3 }]

    const results = await Promise.all([
      anya.confirmSlices(collection.data.id, slice),
      borya.confirmSlices(collection.data.id, slice),
    ])

    expect(results.filter((result) => result.ok)).toHaveLength(1)
    expect(results.filter((result) => !result.ok)).toMatchObject([
      { error: { code: 'SLICE_TAKEN' } },
    ])
  })
})
