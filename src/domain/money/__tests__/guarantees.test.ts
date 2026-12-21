import { describe, expect, it } from 'vitest'

import { MENU } from '../../catalog/menu'
import { computeBill } from '../bill'
import { computeCap } from '../cap'
import { ceil, compare, div, floor, frac, sum, ZERO } from '../fraction'
import { halfIndex, isFilled, pizzaPrice, splitPizza, type PricedPizza } from '../pizza'

/** Deterministic PRNG (mulberry32), so a failing case can be replayed. */
function random(seed: number): () => number {
  let state = seed
  return () => {
    state = (state + 0x6d2b79f5) | 0
    let t = Math.imul(state ^ (state >>> 15), 1 | state)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4_294_967_296
  }
}

const PEOPLE = ['A', 'B', 'C', 'D', 'E', 'F']
const HALVES = MENU.items.filter((item) => item.halfAllowed).map((item) => item.id)
const RUBLE = frac(100)

function randomCollection(next: () => number): PricedPizza[] {
  const pick = <T>(list: readonly T[]): T => list[Math.floor(next() * list.length)] as T
  const count = 1 + Math.floor(next() * 7)
  return Array.from({ length: count }, (_, index) => {
    const whole = next() < 0.4
    const first = whole ? pick(MENU.items).id : pick(HALVES)
    const second = whole ? first : pick(HALVES)
    const slices = Array.from({ length: 8 }, () => (next() < 0.35 ? null : pick(PEOPLE)))
    return { id: `p${index}`, halves: [first, second], slices }
  })
}

const totalOf = (pizzas: PricedPizza[], person: string) =>
  computeBill(MENU, { pizzas, confirmationOrder: PEOPLE }).people.find(
    (bill) => bill.personId === person,
  )?.total ?? ZERO

describe('money guarantees on random collections', () => {
  const next = random(20261212)

  it('keeps every bill consistent: shares, totals and rubles add up', () => {
    for (let run = 0; run < 300; run += 1) {
      const pizzas = randomCollection(next)
      const bill = computeBill(MENU, { pizzas, confirmationOrder: PEOPLE })

      for (const filled of pizzas.filter((pizza) => isFilled(MENU, pizza))) {
        const shares = [...splitPizza(MENU, filled).values()].map((share) =>
          sum([share.own, share.orphanSurcharge]),
        )
        expect(sum(shares)).toEqual(pizzaPrice(MENU, filled))
      }

      expect(sum(bill.people.map((person) => person.total))).toEqual(bill.orderTotal)
      expect(bill.orderTotalRubles).toBe(Number(ceil(div(bill.orderTotal, RUBLE))))
      for (const person of bill.people) {
        const whole = Number(floor(div(person.total, RUBLE)))
        expect([whole, whole + 1]).toContain(person.totalRubles)
      }
    }
  })

  it('never raises anyone else’s cap or filled-pizza total when someone confirms a slice', () => {
    for (let run = 0; run < 300; run += 1) {
      const before = randomCollection(next)
      const free = before.flatMap((pizza, p) =>
        pizza.slices.flatMap((owner, s) => (owner === null ? [[p, s] as const] : [])),
      )
      if (free.length === 0) continue

      const [pizzaIndex, sliceIndex] = free[Math.floor(next() * free.length)]!
      const newcomer = PEOPLE[Math.floor(next() * PEOPLE.length)]!
      const after = before.map((pizza, p) =>
        p !== pizzaIndex
          ? pizza
          : {
              ...pizza,
              slices: pizza.slices.map((owner, s) => (s === sliceIndex ? newcomer : owner)),
            },
      )

      const others = PEOPLE.filter((candidate) => candidate !== newcomer)
      for (const person of others) {
        const capBefore = computeCap(MENU, before, person).exact
        expect(compare(computeCap(MENU, after, person).exact, capBefore)).toBeLessThanOrEqual(0)
        expect(compare(totalOf(after, person), capBefore)).toBeLessThanOrEqual(0)
      }

      const onlyInFilled = others.filter((person) =>
        before.every((pizza) => !pizza.slices.includes(person) || isFilled(MENU, pizza)),
      )
      for (const person of onlyInFilled) {
        expect(compare(totalOf(after, person), totalOf(before, person))).toBeLessThanOrEqual(0)
      }
    }
  })

  it('keeps every cap when an empty half gets another filling and then fills', () => {
    for (let run = 0; run < 300; run += 1) {
      const pizzas = randomCollection(next)
      const target = Math.floor(next() * pizzas.length)
      const pizza = pizzas[target]!
      if (!pizza.halves.every((id) => HALVES.includes(id))) continue

      const half = next() < 0.5 ? 0 : 1
      const emptied = pizza.slices.map((owner, s) => (halfIndex(MENU, s) === half ? null : owner))
      const halves: [string, string] = [...pizza.halves]
      halves[half] = HALVES[Math.floor(next() * HALVES.length)]!
      const newcomer = PEOPLE[Math.floor(next() * PEOPLE.length)]!
      const filled = [...emptied]
      while (!isFilled(MENU, { ...pizza, slices: filled })) {
        const free = filled.flatMap((owner, s) => (owner === null ? [s] : []))
        filled[free[Math.floor(next() * free.length)]!] = newcomer
      }

      const replace = (changes: Partial<PricedPizza>) =>
        pizzas.map((current, p) => (p === target ? { ...current, ...changes } : current))
      const before = replace({ slices: emptied })
      const refilled = replace({ slices: emptied, halves })
      const after = replace({ slices: filled, halves })

      for (const person of PEOPLE.filter((candidate) => candidate !== newcomer)) {
        const capBefore = computeCap(MENU, before, person).exact
        expect(compare(computeCap(MENU, refilled, person).exact, capBefore)).toBeLessThanOrEqual(0)
        expect(compare(totalOf(after, person), capBefore)).toBeLessThanOrEqual(0)
      }
    }
  })
})
