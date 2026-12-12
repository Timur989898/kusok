import { describe, expect, it } from 'vitest'

import { add, ceil, compare, div, floor, frac, max, min, mul, sub, sum } from '../fraction'

describe('fraction', () => {
  it('normalizes sign and common factors', () => {
    expect(frac(6, 8)).toEqual({ n: 3n, d: 4n })
    expect(frac(3, -6)).toEqual({ n: -1n, d: 2n })
    expect(frac(0, 5)).toEqual({ n: 0n, d: 1n })
  })

  it('does exact arithmetic', () => {
    expect(add(frac(1, 3), frac(1, 6))).toEqual(frac(1, 2))
    expect(sub(frac(1, 2), frac(1, 3))).toEqual(frac(1, 6))
    expect(mul(frac(2, 3), frac(3, 4))).toEqual(frac(1, 2))
    expect(div(frac(1, 2), frac(1, 4))).toEqual(frac(2))
    expect(sum([frac(1, 3), frac(1, 3), frac(1, 3)])).toEqual(frac(1))
  })

  it('refuses floats and zero denominators', () => {
    expect(() => frac(1.5)).toThrow(RangeError)
    expect(() => frac(1, 0)).toThrow(RangeError)
    expect(() => div(frac(1), frac(0))).toThrow(RangeError)
  })

  it('floors and ceils toward the right side for negatives too', () => {
    expect(floor(frac(7, 2))).toBe(3n)
    expect(floor(frac(-7, 2))).toBe(-4n)
    expect(ceil(frac(7, 2))).toBe(4n)
    expect(ceil(frac(-7, 2))).toBe(-3n)
    expect(floor(frac(4))).toBe(4n)
    expect(ceil(frac(4))).toBe(4n)
  })

  it('compares', () => {
    expect(compare(frac(1, 3), frac(1, 2))).toBe(-1)
    expect(compare(frac(2, 4), frac(1, 2))).toBe(0)
    expect(max(frac(1, 3), frac(1, 2))).toEqual(frac(1, 2))
    expect(min(frac(1, 3), frac(1, 2))).toEqual(frac(1, 3))
  })
})
