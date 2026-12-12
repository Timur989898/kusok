import { computed } from 'vue'

import {
  collectionNow,
  halfIndex,
  isAcceptingChanges,
  MENU,
  type Person,
  type PizzaWithSlices,
} from '@/domain'
import { useCollectionStore } from '@/app/entities/collection/model'
import { usePeopleStore } from '@/app/entities/person/model'
import { useSessionStore } from '@/app/entities/session/model'
import { useCartStore } from '@/app/features/cart/model'
import { copy } from '@/app/shared/copy'
import { useToastStore } from '@/app/shared/ui/toast/model'
import { sliceKey, sliceLook, type SliceLook } from '@/app/entities/pizza/lib'

/** The open collection seen by me: how each slice looks and what a tap on it does. */
export function useBoard() {
  const collection = useCollectionStore()
  const cart = useCartStore()
  const session = useSessionStore()
  const people = usePeopleStore()
  const toasts = useToastStore()

  const state = computed(() => collection.state)
  const me = computed(() => session.personId)
  const cartItems = computed(() => (state.value ? cart.itemsFor(state.value.collection.id) : []))
  const cartSet = computed(
    () => new Set(cartItems.value.map((item) => sliceKey(item.pizzaId, item.index))),
  )

  const acceptingNow = (): boolean =>
    state.value
      ? isAcceptingChanges(state.value, collectionNow(state.value.collection, Date.now()))
      : false

  function looksFor(pizza: PizzaWithSlices): SliceLook[] {
    const current = state.value
    if (!current) return []
    return pizza.slices.map((_, index) =>
      sliceLook(current, MENU, pizza, index, me.value, cartSet.value),
    )
  }

  const ownersFor = (pizza: PizzaWithSlices): (Person | undefined)[] =>
    pizza.slices.map((owner) => (owner === null ? undefined : people.byId.get(owner)))

  /** A tap on a slice: in or out of my cart; a taken slice just says whose it is. */
  function toggle(pizza: PizzaWithSlices, index: number): void {
    const current = state.value
    if (!current) return
    if (!acceptingNow()) {
      toasts.push(copy.board.closed)
      return
    }
    const owner = pizza.slices[index] ?? null
    const inCart = cartSet.value.has(sliceKey(pizza.id, index))
    if (owner === me.value) {
      toasts.push(copy.board.alreadyMine)
      return
    }
    if (owner !== null && !inCart) {
      toasts.push(copy.board.takenBy(people.byId.get(owner)?.name ?? '?'))
      return
    }
    cart.toggle(current.collection.id, {
      pizzaId: pizza.id,
      index,
      menuItemId: pizza.halves[halfIndex(MENU, index)],
    })
  }

  return { state, me, cartItems, cartSet, acceptingNow, looksFor, ownersFor, toggle }
}
