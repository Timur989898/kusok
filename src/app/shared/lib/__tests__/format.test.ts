import { describe, expect, it } from 'vitest'

import { frac } from '@/domain'
import { formatKopecks, formatRemaining, formatRubles, personTone } from '../format'

/** Intl may use a regular or a narrow no-break space; compare with plain spaces. */
const plain = (text: string) => text.replace(/\s/g, ' ')

describe('format', () => {
  it('shows totals in whole rubles and breakdown lines with kopecks', () => {
    expect(plain(formatRubles(1234))).toBe('1 234 ₽')
    expect(plain(formatKopecks(frac(8_625)))).toBe('86,25 ₽')
    expect(plain(formatKopecks(frac(98_000, 3)))).toBe('326,67 ₽')
  })

  it('shows the time left as minutes:seconds under an hour, hours and minutes above', () => {
    expect(formatRemaining(42 * 60_000 + 10_000)).toBe('42:10')
    expect(formatRemaining(59_500)).toBe('1:00')
    expect(plain(formatRemaining(2 * 3_600_000 + 5 * 60_000))).toBe('2 ч 05 мин')
    expect(formatRemaining(0)).toBe('0:00')
    expect(formatRemaining(-5_000)).toBe('0:00')
  })

  it('gives each person a stable avatar tone', () => {
    expect(personTone('anya')).toBe(personTone('anya'))
    for (const id of ['anya', 'borya', 'vera', 'id-42']) {
      expect(personTone(id)).toBeGreaterThanOrEqual(0)
      expect(personTone(id)).toBeLessThan(8)
    }
  })
})
