import { describe, expect, it } from 'vitest'

import { frac } from '../fraction'
import { roundToRubles } from '../rounding'

const thirds = new Map([
  ['A', frac(100_000, 3)],
  ['B', frac(100_000, 3)],
  ['C', frac(100_000, 3)],
])

describe('roundToRubles', () => {
  it('splits 1000 ₽ between three as 334 + 333 + 333, the extra ruble to who confirmed first', () => {
    expect(roundToRubles(thirds, ['B', 'A', 'C'])).toEqual(
      new Map([
        ['B', 334],
        ['A', 333],
        ['C', 333],
      ]),
    )
    expect(roundToRubles(thirds, ['C', 'A', 'B']).get('C')).toBe(334)
  })

  it('gives leftover rubles to the largest fractional part before the confirmation order', () => {
    const shares = new Map([
      ['A', frac(10_040)],
      ['B', frac(10_060)],
    ])

    expect(roundToRubles(shares, ['A', 'B'])).toEqual(
      new Map([
        ['B', 101],
        ['A', 100],
      ]),
    )
  })

  it('rounds the order total up, so the host never pays the kopecks', () => {
    // 3 × 752,1666… ₽ = 2256,50 ₽ → 2257 ₽ in total
    const shares = new Map([
      ['A', frac(4_513_000, 60)],
      ['B', frac(4_513_000, 60)],
      ['C', frac(4_513_000, 60)],
    ])
    const rubles = roundToRubles(shares, ['A', 'B', 'C'])

    expect([...rubles.values()].reduce((a, b) => a + b, 0)).toBe(2257)
    expect(rubles.get('A')).toBe(753)
  })
})
