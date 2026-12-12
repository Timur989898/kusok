import { describe, expect, it } from 'vitest'

import type { Person } from '../../model'
import { validateCollectionDraft, validatePersonDraft } from '../drafts'

describe('validateCollectionDraft', () => {
  it('accepts 1–12 whole hours and trims the title', () => {
    expect(validateCollectionDraft({ title: '  Пятница  ', durationHours: 12 })).toEqual({
      ok: true,
      data: { title: 'Пятница', durationHours: 12 },
    })
  })

  it.each([0, 13, 1.5])('rejects %s hours', (durationHours) => {
    expect(validateCollectionDraft({ title: '', durationHours })).toMatchObject({
      error: { code: 'INVALID_DURATION' },
    })
  })

  it('rejects a title longer than 60 characters', () => {
    expect(validateCollectionDraft({ title: 'я'.repeat(61), durationHours: 1 })).toMatchObject({
      error: { code: 'TITLE_TOO_LONG' },
    })
  })
})

describe('validatePersonDraft', () => {
  const people: Person[] = [{ id: 'anya', name: 'Аня', note: '', emoji: '🦊', createdAt: 0 }]

  it('trims the name and note', () => {
    expect(
      validatePersonDraft({ name: ' Вася ', note: ' новенький ', emoji: '🐸' }, people),
    ).toEqual({
      ok: true,
      data: { name: 'Вася', note: 'новенький', emoji: '🐸' },
    })
  })

  it('needs a name of up to 30 characters', () => {
    expect(validatePersonDraft({ name: '  ', note: '', emoji: '🐸' }, people)).toMatchObject({
      error: { code: 'INVALID_NAME' },
    })
    expect(
      validatePersonDraft({ name: 'я'.repeat(31), note: '', emoji: '🐸' }, people),
    ).toMatchObject({ error: { code: 'INVALID_NAME' } })
  })

  it('keeps the note short', () => {
    expect(
      validatePersonDraft({ name: 'Вася', note: 'я'.repeat(61), emoji: '🐸' }, people),
    ).toMatchObject({ error: { code: 'NOTE_TOO_LONG' } })
  })

  it('needs an emoji nobody else has: it marks the person’s slices', () => {
    expect(validatePersonDraft({ name: 'Вася', note: '', emoji: ' ' }, people)).toMatchObject({
      error: { code: 'INVALID_EMOJI' },
    })
    expect(validatePersonDraft({ name: 'Вася', note: '', emoji: '🦊' }, people)).toMatchObject({
      error: { code: 'EMOJI_TAKEN', details: { emoji: '🦊' } },
    })
  })
})
