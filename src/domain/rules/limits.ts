const MINUTE = 60_000
const HOUR = 60 * MINUTE

/** Limits from docs/DECISIONS.md. */
export const LIMITS = {
  pizzas: 10,
  participants: 30,
  minParticipants: 3,
  durationHours: { min: 1, max: 12 },
  /** How close and how far the host may move the deadline from now. */
  deadline: { minAhead: MINUTE, maxAhead: 12 * HOUR },
  titleLength: 60,
  nameLength: 30,
  noteLength: 60,
} as const

export const TIME = { MINUTE, HOUR } as const
