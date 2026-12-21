import { describe, expect, it } from 'vitest'

import { MENU } from '../../catalog/menu'
import { computeCap, worstShareIfFilled } from '../cap'
import { frac } from '../fraction'
import { pizza } from './helpers'

describe('worstShareIfFilled', () => {
  it('Вера with 2 mushroom slices: 250 ₽ next to «Четыре сыра», 260 ₽ next to «Маргарита» (DECISIONS)', () => {
    expect(
      worstShareIfFilled(MENU, pizza('p', ['mushroom', 'four_cheese'], 'VV.. ....'), 'V'),
    ).toEqual(frac(25_000))
    expect(
      worstShareIfFilled(MENU, pizza('p', ['mushroom', 'margherita'], 'VV.. ....'), 'V'),
    ).toEqual(frac(26_000))
  })

  it('is the actual share once the pizza is filled', () => {
    expect(worstShareIfFilled(MENU, pizza('p', 'margherita', 'AAAA BB..'), 'B')).toEqual(
      frac(23_000),
    )
  })
})

describe('computeCap', () => {
  it('equals the current total when all slices are in filled pizzas', () => {
    const cap = computeCap(MENU, [pizza('p', 'margherita', 'AAAA AA..')], 'A')

    expect(cap).toEqual({ exact: frac(98_000), rubles: 980 })
  })

  it('assumes an unfilled pizza fills with the fewest takers', () => {
    // 2 of 8 margherita slices: 172,50 ₽ + 57,50 ₽ orphans + 290 ₽ × 230 / 690 delivery
    const cap = computeCap(MENU, [pizza('p', 'margherita', 'AA.. ....')], 'A')

    expect(cap.exact).toEqual(frac(98_000, 3))
    expect(cap.rubles).toBe(327)
  })

  it('does not assume that every pizza fills: a small extra pizza can lift the discount', () => {
    const pizzas = [
      pizza('p1', 'margherita', 'AAAA AAAA'),
      pizza('p2', 'margherita', 'AAAA AAAA'),
      pizza('p3', 'margherita', 'AAAA AAAA'),
      pizza('p4', 'margherita', 'AAAA AAAA'),
      pizza('p5', 'margherita', 'A... ....'),
    ]

    // Without p5: 2760 ₽ − 5% + 290 ₽ = 2912 ₽. With p5 the 10% tier makes it ~2829 ₽.
    expect(computeCap(MENU, pizzas, 'A')).toEqual({ exact: frac(291_200), rubles: 2912 })
  })

  it('holds whatever the empty neighbour half gets: counts the worst filling for it', () => {
    // Вера's 2 mushroom slices next to an empty half. Next to «Четыре сыра» she would be promised 339 ₽,
    // but «Маргарита» there costs her more: 260 ₽ + 290 ₽ × 260 / 720 delivery = 364,72 ₽.
    const capNextTo = (filling: string) =>
      computeCap(MENU, [pizza('p', ['mushroom', filling], 'VV.. ....')], 'V')

    expect(capNextTo('four_cheese')).toEqual({ exact: frac(328_250, 9), rubles: 365 })
    for (const filling of ['margherita', 'pepperoni', 'mushroom', 'bbq_chicken']) {
      expect(capNextTo(filling)).toEqual(capNextTo('four_cheese'))
    }
  })

  it('keeps a whole Гавайская as it is: it has no half to re-fill', () => {
    // 2 of 8 slices: 205 ₽ + 68,33 ₽ orphans + 290 ₽ × 273,33 / 820 delivery = 370 ₽
    const cap = computeCap(MENU, [pizza('p', 'hawaiian', 'AA.. ....')], 'A')

    expect(cap.rubles).toBe(370)
  })

  it('is zero for someone without slices', () => {
    expect(computeCap(MENU, [pizza('p', 'margherita', 'AAAA AA..')], 'Z').rubles).toBe(0)
  })
})
