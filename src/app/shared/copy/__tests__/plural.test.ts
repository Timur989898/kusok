import { describe, expect, it } from 'vitest'

import { plural } from '..'

describe('plural', () => {
  it.each([
    [1, 'пицца'],
    [2, 'пиццы'],
    [4, 'пиццы'],
    [5, 'пицц'],
    [11, 'пицц'],
    [12, 'пицц'],
    [21, 'пицца'],
    [22, 'пиццы'],
    [0, 'пицц'],
  ])('%i → %s', (count, word) => {
    expect(plural(count, 'пицца', 'пиццы', 'пицц')).toBe(word)
  })
})
