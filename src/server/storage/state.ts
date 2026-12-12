import type { CollectionId, CollectionState, Confirmation, Menu } from '@/domain'
import type { KusokDb } from './db'

/** Reads one collection with its pizzas, slice owners, confirmations and settlement. */
export async function loadCollectionState(
  db: KusokDb,
  menu: Menu,
  collectionId: CollectionId,
): Promise<CollectionState | undefined> {
  const collection = await db.collections.get(collectionId)
  if (!collection) return undefined

  const [pizzas, slices, confirmations, settlement] = await Promise.all([
    db.pizzas.where('collectionId').equals(collectionId).toArray(),
    db.slices.where('collectionId').equals(collectionId).toArray(),
    db.confirmations.where('collectionId').equals(collectionId).toArray(),
    db.settlements.get(collectionId),
  ])

  const owners = new Map(slices.map((slice) => [`${slice.pizzaId}:${slice.index}`, slice.ownerId]))
  const ordered: Confirmation[] = confirmations
    .sort((a, b) => a.seq - b.seq)
    .map(({ id, collectionId: owner, personId, at, slices: refs }) => ({
      id,
      collectionId: owner,
      personId,
      at,
      slices: refs,
    }))

  return {
    collection,
    pizzas: pizzas
      .sort((a, b) => a.number - b.number)
      .map((pizza) => ({
        ...pizza,
        slices: Array.from(
          { length: menu.rules.slicesPerPizza },
          (_, index) => owners.get(`${pizza.id}:${index}`) ?? null,
        ),
      })),
    confirmations: ordered,
    ...(settlement ? { settlement } : {}),
  }
}

/** Every collection, newest first. */
export async function loadAllStates(db: KusokDb, menu: Menu): Promise<CollectionState[]> {
  const collections = await db.collections.orderBy('createdAt').reverse().primaryKeys()
  const states = await Promise.all(collections.map((id) => loadCollectionState(db, menu, id)))
  return states.filter((state): state is CollectionState => state !== undefined)
}
