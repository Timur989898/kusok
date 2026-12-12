import { KOPECKS_PER_RUBLE } from '../catalog/menu'
import { ceil, compare, div, floor, frac, sub, sum, type Fraction } from './fraction'
import type { PersonId } from './pizza'

const RUBLE = frac(KOPECKS_PER_RUBLE)

/**
 * Rounds exact shares (in kopecks) to whole rubles (DECISIONS.md → округление).
 * Everyone is rounded down; the rubles left up to the order total rounded up go one by one to the largest
 * fractional parts; on a tie — to whoever confirmed first. Nobody pays a ruble or more above their share.
 */
export function roundToRubles(
  shares: ReadonlyMap<PersonId, Fraction>,
  tieOrder: readonly PersonId[],
): Map<PersonId, number> {
  const rank = (person: PersonId): number => {
    const index = tieOrder.indexOf(person)
    return index === -1 ? Number.MAX_SAFE_INTEGER : index
  }

  const target = ceil(div(sum(shares.values()), RUBLE))
  const entries = [...shares].map(([person, share]) => {
    const rubles = div(share, RUBLE)
    const whole = floor(rubles)
    return { person, whole, remainder: sub(rubles, frac(whole)) }
  })

  let leftover = target - entries.reduce((total, entry) => total + entry.whole, 0n)
  if (leftover < 0n || leftover > BigInt(entries.length)) {
    throw new Error(`Cannot distribute ${leftover} rubles between ${entries.length} people`)
  }

  const order = [...entries].sort(
    (a, b) =>
      compare(b.remainder, a.remainder) ||
      rank(a.person) - rank(b.person) ||
      (a.person < b.person ? -1 : 1),
  )

  const result = new Map<PersonId, number>()
  for (const entry of order) {
    const bonus = leftover > 0n ? 1n : 0n
    leftover -= bonus
    result.set(entry.person, Number(entry.whole + bonus))
  }
  return result
}
