// @vitest-environment node
import { IDBFactory, IDBKeyRange } from 'fake-indexeddb'
import { describe, expect, it, vi } from 'vitest'

import { MENU, TIME, type SliceRef } from '@/domain'
import { createMemoryFeed } from '../feed'
import { createServer } from '../server'
import { KusokDb } from '../storage/db'

const START = Date.UTC(2026, 11, 12, 12, 0)

async function setup() {
  const db = new KusokDb('kusok-test', { indexedDB: new IDBFactory(), IDBKeyRange })
  let now = START
  let counter = 0
  const feed = createMemoryFeed()
  const server = createServer({
    db,
    menu: MENU,
    clock: { now: () => now },
    ids: { next: () => `id${++counter}` },
    feed,
  })
  await server.init()
  return {
    db,
    server,
    feed,
    tick: (ms: number) => {
      now += ms
    },
  }
}

const slices = (pizzaId: string, ...indexes: number[]): SliceRef[] =>
  indexes.map((index) => ({ pizzaId, index }))

/** Аня hosts; margherita: Аня 4 + Боря 2; pepperoni: Вера 6. Both filled, three people. */
async function readyToClose() {
  const env = await setup()
  const { server } = env
  const collection = await server.createCollection('anya', { title: 'Пятница', durationHours: 1 })
  if (!collection.ok) throw new Error('collection')
  const id = collection.data.id
  const margherita = await server.addPizza('anya', id, ['margherita', 'margherita'])
  if (!margherita.ok) throw new Error('margherita')
  await server.confirmSlices('anya', id, slices(margherita.data.id, 0, 1, 2, 3))
  await server.confirmSlices('borya', id, slices(margherita.data.id, 4, 5))
  const pepperoni = await server.addPizza('vera', id, ['pepperoni', 'pepperoni'])
  if (!pepperoni.ok) throw new Error('pepperoni')
  await server.confirmSlices('vera', id, slices(pepperoni.data.id, 0, 1, 2, 3, 4, 5))
  return { ...env, id, margheritaId: margherita.data.id, pepperoniId: pepperoni.data.id }
}

describe('people', () => {
  it('seeds the 12 people once', async () => {
    const { server } = await setup()
    await server.init()

    const people = await server.listPeople()
    expect(people).toHaveLength(12)
    expect(people[0]).toMatchObject({ id: 'anya', emoji: '🦊' })
  })

  it('adds a person with an emoji nobody has and tells the tabs', async () => {
    const { server, feed } = await setup()

    const vasya = await server.createPerson({ name: 'Вася', note: '', emoji: '🐨' })
    expect(vasya).toMatchObject({ ok: true, data: { name: 'Вася', emoji: '🐨' } })
    expect(feed.published).toContainEqual({ type: 'people' })

    expect(await server.createPerson({ name: 'Петя', note: '', emoji: '🦊' })).toMatchObject({
      error: { code: 'EMOJI_TAKEN' },
    })
  })
})

describe('collections', () => {
  it('creates an open collection hosted by the creator', async () => {
    const { server, feed } = await setup()

    const result = await server.createCollection('anya', { title: ' Пятница ', durationHours: 2 })

    expect(result).toMatchObject({
      ok: true,
      data: { title: 'Пятница', hostId: 'anya', status: 'open', version: 1 },
    })
    if (!result.ok) return
    expect(result.data.deadlineAt).toBe(START + 2 * TIME.HOUR)
    expect(feed.published).toContainEqual({
      type: 'collection',
      collectionId: result.data.id,
      version: 1,
    })
    expect((await server.getEvents(result.data.id))[0]?.event.type).toBe('collection_created')
  })

  it('refuses a person who does not exist', async () => {
    const { server } = await setup()

    expect(await server.createCollection('ghost', { title: '', durationHours: 1 })).toMatchObject({
      error: { code: 'UNKNOWN_PERSON' },
    })
  })

  it('passes domain rule errors through and does not bump the version on them', async () => {
    const { server } = await setup()
    const collection = await server.createCollection('anya', { title: '', durationHours: 1 })
    if (!collection.ok) return
    const id = collection.data.id

    expect(await server.addPizza('anya', id, ['margherita', 'margherita'])).toMatchObject({
      ok: true,
      data: { number: 1 },
    })
    expect(await server.addPizza('borya', id, ['pepperoni', 'pepperoni'])).toMatchObject({
      error: { code: 'EMPTY_PIZZA_EXISTS' },
    })
    expect((await server.getCollection(id))?.collection.version).toBe(2)
  })
})

describe('confirming slices', () => {
  it('gives a slice to exactly one of two people who confirm it at the same moment', async () => {
    const { server, db } = await setup()
    const collection = await server.createCollection('anya', { title: '', durationHours: 1 })
    if (!collection.ok) return
    const pizza = await server.addPizza('anya', collection.data.id, ['margherita', 'margherita'])
    if (!pizza.ok) return

    const results = await Promise.all([
      server.confirmSlices('anya', collection.data.id, slices(pizza.data.id, 0, 1)),
      server.confirmSlices('borya', collection.data.id, slices(pizza.data.id, 1, 2)),
    ])

    expect(results.filter((result) => result.ok)).toHaveLength(1)
    expect(results.find((result) => !result.ok)).toMatchObject({
      error: { code: 'SLICE_TAKEN', details: { slices: slices(pizza.data.id, 1) } },
    })
    expect(await db.slices.where('collectionId').equals(collection.data.id).count()).toBe(2)
  })

  it('records money effects for everyone a confirmation touches', async () => {
    const { server, id } = await readyToClose()

    const events = await server.getEvents(id)
    const last = events.at(-1)

    expect(last?.event.type).toBe('slices_confirmed')
    expect(last?.effects).toContainEqual({
      kind: 'pizza_filled',
      personId: 'vera',
      pizzaId: expect.any(String),
    })
  })

  it('refuses after the deadline', async () => {
    const { server, tick } = await setup()
    const collection = await server.createCollection('anya', { title: '', durationHours: 1 })
    if (!collection.ok) return
    const pizza = await server.addPizza('anya', collection.data.id, ['margherita', 'margherita'])
    if (!pizza.ok) return

    tick(TIME.HOUR)

    expect(
      await server.confirmSlices('anya', collection.data.id, slices(pizza.data.id, 0)),
    ).toMatchObject({ error: { code: 'COLLECTION_CLOSED' } })
  })
})

describe('closing', () => {
  it('closes by the deadline exactly once, even when tabs race', async () => {
    const { server, tick, id } = await readyToClose()

    expect(await server.closeIfDue(id)).toEqual({ ok: true, data: { closed: false } })

    tick(TIME.HOUR)
    const results = await Promise.all([
      server.closeIfDue(id),
      server.closeIfDue(id),
      server.closeIfDue(id),
    ])

    expect(results.filter((result) => result.ok && result.data.closed)).toHaveLength(1)
    const state = await server.getCollection(id)
    expect(state?.collection.status).toBe('awaiting_payment')
    expect(state?.settlement?.bill.people.map((person) => person.personId)).toEqual([
      'anya',
      'borya',
      'vera',
    ])
    const closings = (await server.getEvents(id)).filter(
      (record) => record.event.type === 'collection_closed',
    )
    expect(closings).toHaveLength(1)
  })

  it('moves the collection clock forward only, closing it when the deadline comes', async () => {
    const { server, id } = await readyToClose()

    expect(await server.advanceClock(id, -TIME.MINUTE)).toMatchObject({
      error: { code: 'CLOCK_BACKWARDS' },
    })
    expect((await server.advanceClock(id, 30 * TIME.MINUTE)).ok).toBe(true)
    expect((await server.getCollection(id))?.collection.status).toBe('open')

    await server.advanceClock(id, 30 * TIME.MINUTE)

    expect((await server.getCollection(id))?.collection.status).toBe('awaiting_payment')
  })

  it('lets the host close now, hand over the role and mark the order paid', async () => {
    const { server, id } = await readyToClose()

    expect(await server.closeNow('borya', id)).toMatchObject({ error: { code: 'NOT_HOST' } })
    expect((await server.closeNow('anya', id)).ok).toBe(true)

    expect((await server.transferHost('anya', id, 'vera')).ok).toBe(true)
    expect((await server.markPaid('anya', id)).ok).toBe(false)
    expect((await server.markPaid('vera', id)).ok).toBe(true)

    const state = await server.getCollection(id)
    expect(state?.collection).toMatchObject({ hostId: 'vera', status: 'paid' })
  })

  it('cancels with all confirmations', async () => {
    const { server, id } = await readyToClose()

    expect((await server.cancel('anya', id)).ok).toBe(true)

    expect((await server.getCollection(id))?.collection.status).toBe('cancelled')
    expect((await server.getEvents(id)).at(-1)?.event).toEqual({
      type: 'collection_cancelled',
      affectedPeople: 3,
    })
  })
})

describe('reset', () => {
  it('empties everything and seeds the people again', async () => {
    const { server, feed } = await readyToClose()
    await server.createPerson({ name: 'Вася', note: '', emoji: '🐨' })

    await server.resetAll()

    expect(await server.listCollections()).toEqual([])
    expect(await server.listPeople()).toHaveLength(12)
    expect(feed.published.at(-1)).toEqual({ type: 'reset' })
  })
})

describe('demo', () => {
  it('plays a Friday in progress and a closed one through the usual rules', async () => {
    const { server } = await setup()

    const demo = await server.createDemo()
    if (!demo.ok) throw new Error(demo.error.code)

    const open = await server.getCollection(demo.data.openId)
    expect(open?.collection.status).toBe('open')
    expect(open?.pizzas.map((pizza) => pizza.slices.filter(Boolean).length)).toEqual([7, 5, 6, 2])
    expect(new Set(open?.confirmations.map((c) => c.personId)).size).toBe(10)

    const closed = await server.getCollection(demo.data.closedId)
    expect(closed?.collection.status).toBe('awaiting_payment')
    expect(closed?.settlement?.bill.people.map((person) => person.personId)).toEqual([
      'borya',
      'igor',
      'anya',
      'lev',
      'masha',
      'dasha',
    ])
  })

  it('can run again, making new collections', async () => {
    const { server } = await setup()
    await server.createDemo()

    expect((await server.createDemo()).ok).toBe(true)
    expect(await server.listCollections()).toHaveLength(4)
  })
})

describe('races and failures', () => {
  it('keeps both halves when two people re-fill different halves from the same snapshot', async () => {
    const { server } = await setup()
    const collection = await server.createCollection('anya', { title: '', durationHours: 1 })
    if (!collection.ok) throw new Error('collection')
    const id = collection.data.id
    const pizza = await server.addPizza('anya', id, ['margherita', 'mushroom'])
    if (!pizza.ok) throw new Error('pizza')

    expect((await server.retypeHalf('anya', id, pizza.data.id, 0, 'pepperoni')).ok).toBe(true)
    expect((await server.retypeHalf('borya', id, pizza.data.id, 1, 'four_cheese')).ok).toBe(true)

    expect((await server.getCollection(id))?.pizzas[0]?.halves).toEqual([
      'pepperoni',
      'four_cheese',
    ])
  })

  it('confirms nothing if a half was re-filled after the slice went into the cart', async () => {
    const { server } = await setup()
    const collection = await server.createCollection('anya', { title: '', durationHours: 1 })
    if (!collection.ok) throw new Error('collection')
    const id = collection.data.id
    const pizza = await server.addPizza('anya', id, ['margherita', 'mushroom'])
    if (!pizza.ok) throw new Error('pizza')
    await server.retypeHalf('borya', id, pizza.data.id, 1, 'four_cheese')

    const result = await server.confirmSlices('anya', id, [
      { pizzaId: pizza.data.id, index: 5, menuItemId: 'mushroom' },
    ])

    expect(result).toMatchObject({ ok: false, error: { code: 'SLICE_CHANGED' } })
    expect((await server.getCollection(id))?.confirmations).toEqual([])
  })

  it('does not let the host cancel after the deadline, before the timer has closed it', async () => {
    const { server, id, tick } = await readyToClose()
    tick(TIME.HOUR)

    expect(await server.cancel('anya', id)).toMatchObject({
      ok: false,
      error: { code: 'COLLECTION_CLOSED' },
    })
    expect(await server.closeIfDue(id)).toEqual({ ok: true, data: { closed: true } })
    expect((await server.getCollection(id))?.collection.status).toBe('awaiting_payment')
  })

  it('turns a failing storage into an error code and keeps nothing of the confirmation', async () => {
    const { server, db, id, margheritaId } = await readyToClose()
    const add = vi
      .spyOn(db.slices, 'add')
      .mockRejectedValueOnce(new DOMException('No space left', 'QuotaExceededError'))

    const result = await server.confirmSlices('vera', id, slices(margheritaId, 6, 7))

    expect(result).toMatchObject({ ok: false, error: { code: 'STORAGE_FAILED' } })
    expect((await server.getCollection(id))?.confirmations).toHaveLength(3)
    add.mockRestore()
  })
})

describe('deadline polling', () => {
  it('closes only overdue collections and opens a write transaction only for them', async () => {
    const { server, db, id, tick } = await readyToClose()
    const later = await server.createCollection('anya', { title: '', durationHours: 3 })
    if (!later.ok) throw new Error('collection')
    tick(TIME.HOUR)
    const transaction = vi.spyOn(db, 'transaction')

    await server.closeAllDue()

    const writes = transaction.mock.calls.filter(([mode]) => mode === 'rw')
    expect(writes).toHaveLength(1)
    expect((await server.getCollection(id))?.collection.status).toBe('awaiting_payment')
    expect((await server.getCollection(later.data.id))?.collection.status).toBe('open')
    transaction.mockRestore()
  })
})
