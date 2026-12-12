import { defineStore } from 'pinia'
import { ref } from 'vue'

import { MENU, type CollectionId, type CollectionState } from '@/domain'
import { useSessionStore } from '@/app/entities/session/model'
import { cartKey, pruneCart, toggleSlice, type CartSlice } from './lib'

/**
 * Personal carts, one per person and collection. Nobody else sees them and they take nothing:
 * a slice is taken only by a confirmation (DECISIONS.md → двое нажали на один кусок).
 */
export const useCartStore = defineStore(
  'cart',
  () => {
    const session = useSessionStore()
    const carts = ref<Record<string, CartSlice[]>>({})

    const keyFor = (collectionId: CollectionId) => cartKey(session.personId, collectionId)

    function itemsFor(collectionId: CollectionId): CartSlice[] {
      return carts.value[keyFor(collectionId)] ?? []
    }

    function set(collectionId: CollectionId, items: CartSlice[]): void {
      const key = keyFor(collectionId)
      const next = { ...carts.value }
      if (items.length === 0) delete next[key]
      else next[key] = items
      carts.value = next
    }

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

    function clearAll(): void {
      carts.value = {}
    }

    return { carts, itemsFor, toggle, remove, clear, prune, clearAll }
  },
  { persist: { storage: localStorage, pick: ['carts'] } },
)
