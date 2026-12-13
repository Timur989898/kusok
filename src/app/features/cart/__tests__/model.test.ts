import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it } from 'vitest'

import { useSessionStore } from '@/app/entities/session/model'
import type { CartSlice } from '../lib'
import { useCartStore } from '../model'

const margherita = (index: number): CartSlice => ({
  pizzaId: 'p1',
  index,
  menuItemId: 'margherita',
})

/** A tab: its own Pinia and person, the shared localStorage of the device. */
function tab(personId: string) {
  setActivePinia(createPinia())
  useSessionStore().signIn(personId)
  return useCartStore()
}

beforeEach(() => {
  localStorage.clear()
  sessionStorage.clear()
})

describe('cart store', () => {
  it('keeps the carts of two tabs for different people after a reload', () => {
    tab('anya').toggle('c1', margherita(0))
    tab('borya').toggle('c1', margherita(1))

    expect(tab('anya').itemsFor('c1')).toEqual([margherita(0)])
    expect(tab('borya').itemsFor('c1')).toEqual([margherita(1)])
  })

  it('takes a cart change made in another tab', () => {
    const anya = tab('anya')
    const key = 'kusok:cart:anya:c1'
    localStorage.setItem(key, JSON.stringify([margherita(3)]))

    window.dispatchEvent(
      new StorageEvent('storage', {
        key,
        newValue: localStorage.getItem(key),
        storageArea: localStorage,
      }),
    )

    expect(anya.itemsFor('c1')).toEqual([margherita(3)])
  })

  it('moves carts saved in the old single-object format', () => {
    localStorage.setItem('cart', JSON.stringify({ carts: { 'anya:c1': [margherita(2)] } }))

    expect(tab('anya').itemsFor('c1')).toEqual([margherita(2)])
    expect(localStorage.getItem('cart')).toBeNull()
  })

  it('clears every cart on the device on reset, other tabs included', () => {
    tab('borya').toggle('c1', margherita(1))
    const anya = tab('anya')
    anya.toggle('c1', margherita(0))

    anya.clearAll()

    expect(Object.keys(localStorage).filter((key) => key.startsWith('kusok:cart:'))).toEqual([])
    expect(anya.itemsFor('c1')).toEqual([])
  })
})

describe('closing a collection', () => {
  it('empties the carts of everyone for that collection, and only that one', () => {
    tab('borya').toggle('c1', margherita(1))
    const anya = tab('anya')
    anya.toggle('c1', margherita(0))
    anya.toggle('c2', margherita(2))

    anya.clearCollection('c1')

    expect(Object.keys(localStorage).filter((key) => key.startsWith('kusok:cart:'))).toEqual([
      'kusok:cart:anya:c2',
    ])
    expect(anya.itemsFor('c2')).toEqual([margherita(2)])
  })
})
