import { describe, expect, it } from 'vitest'
import { createMemoryHistory, createRouter } from 'vue-router'

import { routes } from '../index'

describe('routes', () => {
  it('resolves the three app pages', () => {
    const router = createRouter({ history: createMemoryHistory(), routes })

    expect(router.resolve('/').name).toBe('collections')
    expect(router.resolve('/new').name).toBe('new-collection')

    const collection = router.resolve('/c/abc')
    expect(collection.name).toBe('collection')
    expect(collection.params.id).toBe('abc')
  })

  it('redirects unknown paths to the collections list', async () => {
    const router = createRouter({ history: createMemoryHistory(), routes })

    await router.push('/no-such-page')

    expect(router.currentRoute.value.name).toBe('collections')
  })
})
