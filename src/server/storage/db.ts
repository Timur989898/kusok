import Dexie, { type DexieOptions, type EntityTable, type Table } from 'dexie'

import type { Collection, Confirmation, EventRecord, Person, Pizza, Settlement } from '@/domain'

/**
 * A failure of the browser storage itself — quota, a closed or blocked database — not a bug in our
 * code. Commands turn it into an error code; anything else still throws loudly.
 */
export const isStorageError = (error: unknown): boolean =>
  error instanceof Dexie.DexieError ||
  (typeof DOMException !== 'undefined' && error instanceof DOMException)

/** A confirmed slice. The key [pizzaId, index] makes a second owner impossible at the storage level. */
export interface SliceRecord {
  readonly pizzaId: string
  readonly index: number
  readonly collectionId: string
  readonly ownerId: string
  readonly confirmationId: string
}

/** seq keeps the exact order of confirmations — it breaks rounding ties. */
export interface ConfirmationRecord extends Confirmation {
  readonly seq: number
}

export interface MetaRecord {
  readonly key: string
  readonly value: unknown
}

export class KusokDb extends Dexie {
  people!: Table<Person, string>
  collections!: Table<Collection, string>
  pizzas!: Table<Pizza, string>
  slices!: Table<SliceRecord, [string, number]>
  confirmations!: EntityTable<ConfirmationRecord, 'seq'>
  settlements!: Table<Settlement, string>
  events!: EntityTable<EventRecord, 'seq'>
  meta!: Table<MetaRecord, string>

  constructor(name = 'kusok', options?: DexieOptions) {
    super(name, options)
    this.version(1).stores({
      people: 'id, createdAt',
      collections: 'id, status, createdAt',
      pizzas: 'id, collectionId',
      slices: '[pizzaId+index], collectionId',
      confirmations: '++seq, &id, collectionId',
      settlements: 'collectionId',
      events: '++seq, collectionId',
      meta: 'key',
    })
  }
}
