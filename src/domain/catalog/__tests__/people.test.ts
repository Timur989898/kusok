import { describe, expect, it } from 'vitest'

import { EMOJI_PALETTE, freeEmoji, SEED_PEOPLE } from '../people'

describe('people catalog', () => {
  it('reads the 12 people from data/people.json, each with an emoji of their own', () => {
    expect(SEED_PEOPLE).toHaveLength(12)
    expect(SEED_PEOPLE[0]).toMatchObject({ id: 'anya', name: 'Аня', emoji: '🦊' })
    expect(SEED_PEOPLE.find((person) => person.id === 'katya')?.note).toBe('')
    expect(new Set(SEED_PEOPLE.map((person) => person.emoji)).size).toBe(12)
  })

  it('has a palette without repeats, big enough for far more than 30 people', () => {
    expect(new Set(EMOJI_PALETTE).size).toBe(EMOJI_PALETTE.length)
    expect(EMOJI_PALETTE.length).toBeGreaterThanOrEqual(40)
  })

  it('offers only emojis nobody has', () => {
    const taken = EMOJI_PALETTE.slice(0, -1).map((emoji) => ({ emoji }))

    expect(freeEmoji(taken, () => 0.5)).toBe(EMOJI_PALETTE.at(-1))
    expect(freeEmoji([...taken, { emoji: EMOJI_PALETTE.at(-1)! }], () => 0.5)).toBeUndefined()
  })
})
