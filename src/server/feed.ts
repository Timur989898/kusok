import type { CollectionId } from '@/domain'

/** A signal that something changed — never the data itself: listeners refetch. */
export type Change =
  | { readonly type: 'collection'; readonly collectionId: CollectionId; readonly version: number }
  | { readonly type: 'people' }
  | { readonly type: 'reset' }

export type ChangeListener = (change: Change) => void

/** Push channel from the server to every open tab. On a real backend — SSE or WebSocket. */
export interface ChangeFeed {
  publish(change: Change): void
  subscribe(listener: ChangeListener): () => void
  close(): void
}

/**
 * Tabs of one browser talk through BroadcastChannel. It doesn't deliver a message back to the
 * tab that sent it, so listeners in this tab are called directly.
 */
export function createBroadcastFeed(channelName = 'kusok'): ChangeFeed {
  const listeners = new Set<ChangeListener>()
  const notify = (change: Change) => listeners.forEach((listener) => listener(change))
  const channel =
    typeof BroadcastChannel === 'undefined' ? undefined : new BroadcastChannel(channelName)
  channel?.addEventListener('message', (message: MessageEvent<Change>) => notify(message.data))

  return {
    publish(change) {
      notify(change)
      channel?.postMessage(change)
    },
    subscribe(listener) {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
    close() {
      listeners.clear()
      channel?.close()
    },
  }
}

/** For tests: remembers everything published. */
export function createMemoryFeed(): ChangeFeed & { readonly published: Change[] } {
  const listeners = new Set<ChangeListener>()
  const published: Change[] = []
  return {
    published,
    publish(change) {
      published.push(change)
      listeners.forEach((listener) => listener(change))
    },
    subscribe(listener) {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
    close() {
      listeners.clear()
    },
  }
}
