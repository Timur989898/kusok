import type { Timestamp } from '@/domain'

/** Real time. Tests pass a fake one; each collection adds its own offset on top. */
export interface Clock {
  now(): Timestamp
}

export interface IdSource {
  next(): string
}

export const systemClock: Clock = { now: () => Date.now() }

export const uuidIds: IdSource = { next: () => crypto.randomUUID() }
