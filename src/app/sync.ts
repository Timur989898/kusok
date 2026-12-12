import { useApi } from './shared/api'
import { useCollectionsStore, useCollectionStore } from './entities/collection/model'
import { usePeopleStore } from './entities/person/model'
import { DEFAULT_PERSON, useSessionStore } from './entities/session/model'
import { useCartStore } from './features/cart/model'

/** How often a tab checks whether some collection's deadline has come. */
const DEADLINE_CHECK_MS = 2_000

/** If the chosen person no longer exists (say, after «Сбросить всё»), fall back to Аня. */
export function keepSessionValid(): void {
  const session = useSessionStore()
  if (!usePeopleStore().byId.has(session.personId)) session.signIn(DEFAULT_PERSON)
}

/**
 * Wires change signals from this and other tabs to the stores, and closes collections whose deadline
 * has come. Every tab does it; closing is idempotent, so only one tab actually closes.
 */
export function startLiveSync(): () => void {
  const api = useApi()
  const people = usePeopleStore()
  const collections = useCollectionsStore()
  const collection = useCollectionStore()
  const cart = useCartStore()

  let listTimer: ReturnType<typeof setTimeout> | undefined
  const reloadList = () => {
    clearTimeout(listTimer)
    listTimer = setTimeout(() => void collections.load(), 50)
  }

  const unsubscribe = api.subscribe((change) => {
    if (change.type === 'people') void people.load()
    if (change.type === 'collection') {
      reloadList()
      collection.onChange(change)
    }
    if (change.type === 'reset') {
      cart.clearAll()
      void people.load().then(keepSessionValid)
      reloadList()
      collection.onChange(change)
    }
  })

  const ticker = setInterval(() => void api.closeAllDue(), DEADLINE_CHECK_MS)

  return () => {
    unsubscribe()
    clearInterval(ticker)
    clearTimeout(listTimer)
  }
}
