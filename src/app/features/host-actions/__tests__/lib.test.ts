import { describe, expect, it } from 'vitest'

import { MENU } from '@/domain'
import { makeState } from '@/domain/rules/__tests__/helpers'
import { closePreview } from '../lib'

describe('closePreview', () => {
  it('lists who loses which slices and who is left without pizza', () => {
    const state = makeState({
      pizzas: [
        ['margherita', 'AAAA BBCC'],
        ['pepperoni', 'DDD. E...'],
        ['mushroom', '.... ....'],
      ],
    })

    const preview = closePreview(state, MENU)

    expect(preview.failReason).toBeNull()
    expect(preview.dropped).toEqual([
      {
        pizzaId: 'p2',
        number: 2,
        taken: 4,
        owners: [
          { personId: 'D', slices: 3 },
          { personId: 'E', slices: 1 },
        ],
      },
      { pizzaId: 'p3', number: 3, taken: 0, owners: [] },
    ])
    expect(preview.leftWithout).toEqual(['D', 'E'])
  })

  it('warns when nothing goes at all', () => {
    const state = makeState({
      pizzas: [
        ['margherita', 'AAAA BBB.'],
        ['pepperoni', 'C... ....'],
      ],
    })

    const preview = closePreview(state, MENU)

    expect(preview.failReason).toBe('too_few_people')
    expect(preview.dropped.map((pizza) => pizza.number)).toEqual([1, 2])
    expect(preview.leftWithout).toEqual(['A', 'B', 'C'])
  })
})
