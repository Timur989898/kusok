import { defineStore } from 'pinia'
import { ref } from 'vue'

import { MENU, type CollectionId, type CollectionState } from '@/domain'
import { useSessionStore } from '@/app/entities/session/model'
import { cartKey, pruneCart, toggleSlice, type CartSlice } from './lib'

/**
 * Every cart lives under its own localStorage key, «person + collection». Two tabs for different
 * people then never overwrite each other's carts, and a change in one tab reaches the others through
 * the `storage` event.
 */
const PREFIX = 'kusok:cart:'
/** Where pinia-plugin-persistedstate kept all carts as one object before. */
const LEGACY_KEY = 'cart'

function parse(raw: string | null): CartSlice[] | undefined {
  if (!raw) return undefined
  try {
    const value: unknown = JSON.parse(raw)
    return Array.isArray(value) && value.length > 0 ? (value as CartSlice[]) : undefined
  } catch {
    return undefined
  }
}

function migrateLegacy(): void {
  const raw = localStorage.getItem(LEGACY_KEY)
  if (raw === null) return
  try {
    const legacy = JSON.parse(raw) as { carts?: Record<string, CartSlice[]> }
    for (const [key, items] of Object.entries(legacy.carts ?? {})) {
      if (items.length > 0 && localStorage.getItem(PREFIX + key) === null) {
        localStorage.setItem(PREFIX + key, JSON.stringify(items))
      }
    }
  } catch {
    // A broken legacy value is just dropped.
  }
  localStorage.removeItem(LEGACY_KEY)
}

function readAll(): Record<string, CartSlice[]> {
  const carts: Record<string, CartSlice[]> = {}
  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i)
    if (!key?.startsWith(PREFIX)) continue
    const items = parse(localStorage.getItem(key))
    if (items) carts[key.slice(PREFIX.length)] = items
  }
  return carts
}

/**
 * Personal carts, one per person and collection. Nobody else sees them and they take nothing:
 * a slice is taken only by a confirmation (DECISIONS.md → двое нажали на один кусок).
 */
export const useCartStore = defineStore('cart', () => {
  const session = useSessionStore()
  migrateLegacy()
  const carts = ref<Record<string, CartSlice[]>>(readAll())

  const keyFor = (collectionId: CollectionId) => cartKey(session.personId, collectionId)

  function itemsFor(collectionId: CollectionId): CartSlice[] {
    return carts.value[keyFor(collectionId)] ?? []
  }

  function write(key: string, items: readonly CartSlice[]): void {
    const next = { ...carts.value }
    if (items.length === 0) delete next[key]
    else next[key] = [...items]
    carts.value = next
  }

  function set(collectionId: CollectionId, items: CartSlice[]): void {
    const key = keyFor(collectionId)
    write(key, items)
    if (items.length === 0) localStorage.removeItem(PREFIX + key)
    else localStorage.setItem(PREFIX + key, JSON.stringify(items))
  }

  // Another tab changed some cart: take just that key. A cleared storage (key null) — reread all.
  window.addEventListener('storage', (event) => {
    if (event.storageArea !== localStorage) return
    if (event.key === null) {
      carts.value = readAll()
      return
    }
    if (!event.key.startsWith(PREFIX)) return
    write(event.key.slice(PREFIX.length), parse(event.newValue) ?? [])
  })

  function toggle(collectionId: CollectionId, slice: CartSlice): void {
    set(collectionId, toggleSlice(itemsFor(collectionId), slice))
  }

  function remove(collectionId: CollectionId, slices: readonly CartSlice[]): void {
    const gone = new Set(slices.map((slice) => `${slice.pizzaId}:${slice.index}`))
    set(
      collectionId,
      itemsFor(collectionId).filter((item) => !gone.has(`${item.pizzaId}:${item.index}`)),
    )
  }

  function clear(collectionId: CollectionId): void {
    set(collectionId, [])
  }

  /** Throws out slices of deleted pizzas and changed halves; returns them for a notice. */
  function prune(collectionId: CollectionId, state: CollectionState): CartSlice[] {
    const { kept, dropped } = pruneCart(itemsFor(collectionId), state, MENU)
    if (dropped.length > 0) set(collectionId, kept)
    return dropped
  }

  /** Closing empties the carts of everyone on this device for that collection, not just mine. */
  function clearCollection(collectionId: CollectionId): void {
    const suffix = `:${collectionId}`
    const known = Object.keys(carts.value).filter((key) => key.endsWith(suffix))
    if (known.length === 0) return
    for (const key of known) localStorage.removeItem(PREFIX + key)
    const next = { ...carts.value }
    for (const key of known) delete next[key]
    carts.value = next
  }

  /** «Сбросить всё»: every cart on this device, including ones other tabs wrote. */
  function clearAll(): void {
    const keys: string[] = []
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i)
      if (key?.startsWith(PREFIX)) keys.push(key)
    }
    for (const key of keys) localStorage.removeItem(key)
    carts.value = {}
  }

  return { carts, itemsFor, toggle, remove, clear, prune, clearCollection, clearAll }
})
