import type { Person } from '../model'
import { fail, ok, type Result } from '../result'
import { LIMITS } from './limits'

export interface CollectionDraft {
  readonly title: string
  readonly durationHours: number
}

/** A new collection: an optional title and a duration of 1–12 whole hours. */
export function validateCollectionDraft(draft: CollectionDraft): Result<CollectionDraft> {
  const { min, max } = LIMITS.durationHours
  const hours = draft.durationHours
  if (!Number.isInteger(hours) || hours < min || hours > max) {
    return fail('INVALID_DURATION', { min, max })
  }
  const title = draft.title.trim()
  if (title.length > LIMITS.titleLength) return fail('TITLE_TOO_LONG', { max: LIMITS.titleLength })
  return ok({ title, durationHours: hours })
}

export interface PersonDraft {
  readonly name: string
  readonly note: string
  readonly emoji: string
}

/** A new person: a name, an optional note and an emoji nobody else has — it marks their slices. */
export function validatePersonDraft(
  draft: PersonDraft,
  people: readonly Person[],
): Result<PersonDraft> {
  const name = draft.name.trim()
  if (name.length === 0 || name.length > LIMITS.nameLength) {
    return fail('INVALID_NAME', { max: LIMITS.nameLength })
  }
  const note = draft.note.trim()
  if (note.length > LIMITS.noteLength) return fail('NOTE_TOO_LONG', { max: LIMITS.noteLength })
  const emoji = draft.emoji.trim()
  if (emoji.length === 0) return fail('INVALID_EMOJI')
  if (people.some((person) => person.emoji === emoji)) return fail('EMOJI_TAKEN', { emoji })
  return ok({ name, note, emoji })
}
