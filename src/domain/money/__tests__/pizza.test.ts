import { describe, expect, it } from 'vitest'

import { MENU } from '../../catalog/menu'
import { add, frac, sum } from '../fraction'
import { isFilled, pizzaPrice, slicePrice, splitPizza } from '../pizza'
import { pizza } from './helpers'

const total = (share: { own: ReturnType<typeof frac>; orphanSurcharge: ReturnType<typeof frac> }) =>
  add(share.own, share.orphanSurcharge)

describe('pizza prices', () => {
  it('prices a half-and-half pizza as half of each price (DECISIONS: «Четыре сыра» + «Маргарита»)', () => {
    const halfAndHalf = pizza('p', ['four_cheese', 'margherita'], '........')

    expect(pizzaPrice(MENU, halfAndHalf)).toEqual(frac(79_000))
    expect(slicePrice(MENU, 'four_cheese')).toEqual(frac(11_125))
    expect(slicePrice(MENU, 'margherita')).toEqual(frac(8_625))
  })

  it('needs 6 confirmed slices to be filled', () => {
    expect(isFilled(MENU, pizza('p', 'margherita', 'AAAA A...'))).toBe(false)
    expect(isFilled(MENU, pizza('p', 'margherita', 'AAAA AA..'))).toBe(true)
  })
})

describe('splitPizza', () => {
  it('splits orphans of a whole pizza by slice count', () => {
    const shares = splitPizza(MENU, pizza('p', 'margherita', 'AAAA BB..'))

    expect(shares.get('A')).toEqual({ own: frac(34_500), orphanSurcharge: frac(11_500) })
    expect(shares.get('B')).toEqual({ own: frac(17_250), orphanSurcharge: frac(5_750) })
  })

  it('puts the expensive half premium on its owners (DECISIONS: Аня 460 ₽, Боря 330 ₽)', () => {
    const shares = splitPizza(MENU, pizza('p', ['margherita', 'four_cheese'], 'AAAA BB..'))

    expect(shares.get('A')).toEqual({ own: frac(34_500), orphanSurcharge: frac(11_500) })
    expect(shares.get('B')).toEqual({ own: frac(22_250), orphanSurcharge: frac(10_750) })
    expect(total(shares.get('A')!)).toEqual(frac(46_000))
    expect(total(shares.get('B')!)).toEqual(frac(33_000))
  })

  it('shares cheap-half orphans by everyone, with no premium', () => {
    const shares = splitPizza(MENU, pizza('p', ['margherita', 'four_cheese'], 'XX.. YYYY'))

    expect(total(shares.get('X')!)).toEqual(frac(23_000))
    expect(total(shares.get('Y')!)).toEqual(frac(56_000))
  })

  it('adds no surcharge to a full pizza', () => {
    const shares = splitPizza(MENU, pizza('p', 'pepperoni', 'AABB CCDD'))

    for (const share of shares.values()) expect(share.orphanSurcharge).toEqual(frac(0))
  })

  it.each([
    ['margherita', 'AAAA BB..'],
    [['margherita', 'four_cheese'], 'AB.. CDEF'],
    [['bbq_chicken', 'mushroom'], 'A.BC D.EF'],
    [['pepperoni', 'margherita'], 'ABCD EFG.'],
  ] as const)('shares of %j %s add up to the pizza price', (halves, layout) => {
    const filled = pizza('p', typeof halves === 'string' ? halves : [...halves], layout)
    const shares = [...splitPizza(MENU, filled).values()].map(total)

    expect(sum(shares)).toEqual(pizzaPrice(MENU, filled))
  })

  it('refuses to split an unfilled pizza', () => {
    expect(() => splitPizza(MENU, pizza('p', 'margherita', 'AAAA ....'))).toThrow('not filled')
  })
})
