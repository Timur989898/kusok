import { describe, expect, it } from 'vitest'

import { keepIfSame } from '../same'

describe('keepIfSame', () => {
  it('keeps the previous array when every item is the same', () => {
    const previous = ['free', 'cart']

    expect(keepIfSame(previous, ['free', 'cart'])).toBe(previous)
  })

  it('takes the new array when anything differs', () => {
    const next = ['free', 'mine']

    expect(keepIfSame(['free', 'cart'], next)).toBe(next)
    expect(keepIfSame(undefined, next)).toBe(next)
    expect(keepIfSame(['free'], next)).toBe(next)
  })
})
