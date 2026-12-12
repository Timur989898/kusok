// @vitest-environment node
import { describe, expect, it, vi } from 'vitest'

import type { Change } from '@/domain'

import { createBroadcastFeed } from '../feed'

describe('createBroadcastFeed', () => {
  it('delivers a change once to this tab and once to another tab', async () => {
    const thisTab = createBroadcastFeed('kusok-feed-test')
    const otherTab = createBroadcastFeed('kusok-feed-test')
    const here = vi.fn<(change: Change) => void>()
    const there = vi.fn<(change: Change) => void>()
    thisTab.subscribe(here)
    otherTab.subscribe(there)

    const change: Change = { type: 'collection', collectionId: 'c1', version: 2 }
    thisTab.publish(change)

    expect(here).toHaveBeenCalledExactlyOnceWith(change)
    await vi.waitFor(() => expect(there).toHaveBeenCalledExactlyOnceWith(change))
    await new Promise((resolve) => setTimeout(resolve, 20))
    expect(here).toHaveBeenCalledOnce()
    thisTab.close()
    otherTab.close()
  })

  it('stops delivering after unsubscribe', () => {
    const feed = createBroadcastFeed('kusok-feed-test-2')
    const listener = vi.fn<(change: Change) => void>()
    const unsubscribe = feed.subscribe(listener)

    unsubscribe()
    feed.publish({ type: 'people' })

    expect(listener).not.toHaveBeenCalled()
    feed.close()
  })
})
