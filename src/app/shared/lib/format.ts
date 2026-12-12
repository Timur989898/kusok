import { toNumber, type Fraction } from '@/domain'

const NBSP = ' '
const wholeRubles = new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 0 })
const withKopecks = new Intl.NumberFormat('ru-RU', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
})

/** «1 234 ₽» — for totals, which are always whole rubles. */
export const formatRubles = (rubles: number): string => `${wholeRubles.format(rubles)}${NBSP}₽`

/** «86,25 ₽» — for breakdown lines, exact to the kopeck. Display only. */
export const formatKopecks = (kopecks: Fraction): string =>
  `${withKopecks.format(toNumber(kopecks) / 100)}${NBSP}₽`

/** Time left before the deadline: «42:10» under an hour, «2 ч 05 мин» above. */
export function formatRemaining(ms: number): string {
  if (ms <= 0) return '0:00'
  const seconds = Math.ceil(ms / 1000)
  const hours = Math.floor(seconds / 3600)
  const minutes = Math.floor((seconds % 3600) / 60)
  if (hours > 0) return `${hours}${NBSP}ч ${String(minutes).padStart(2, '0')}${NBSP}мин`
  return `${minutes}:${String(seconds % 60).padStart(2, '0')}`
}

const PERSON_TONES = 8

/** A stable background tone for a person's avatar: same id — same color in every tab. */
export function personTone(personId: string): number {
  let hash = 0
  for (const char of personId) hash = (hash * 31 + char.codePointAt(0)!) | 0
  return Math.abs(hash) % PERSON_TONES
}
