import { describe, expect, it } from 'vitest'

import { slicePath } from '../geometry'

describe('slicePath', () => {
  it('starts the first slice at 12 o’clock and closes a wedge in the center', () => {
    expect(slicePath(0, 8, 100, 0)).toBe('M 100 0 A 100 100 0 0 1 170.71 29.29 L 100 100 Z')
  })

  it('draws a ring segment when there is an inner radius', () => {
    const segment = slicePath(2, 8, 100, 60)

    expect(segment.startsWith('M 200 100')).toBe(true)
    expect(segment).toContain('A 60 60 0 0 0')
  })
})
