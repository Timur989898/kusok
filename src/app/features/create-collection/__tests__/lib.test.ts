import { describe, expect, it } from 'vitest'

import { defaultTitle } from '../lib'

describe('defaultTitle', () => {
  it('names a collection after the day, capitalized', () => {
    expect(defaultTitle(new Date(2026, 11, 11, 13, 0))).toBe('Пятница, 11 декабря')
  })
})
