import { SEED_PEOPLE } from '@/domain'
import type { Clock } from './deps'
import type { KusokDb } from './storage/db'

/** Puts the people from data/people.json into the database once. */
export async function ensureSeeded(db: KusokDb, clock: Clock): Promise<void> {
  await db.transaction('rw', [db.people, db.meta], async () => {
    if (await db.meta.get('seeded')) return
    const base = clock.now()
    await db.people.bulkPut(
      SEED_PEOPLE.map((person, index) => ({ ...person, createdAt: base + index })),
    )
    await db.meta.put({ key: 'seeded', value: true })
  })
}
