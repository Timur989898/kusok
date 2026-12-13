import {
  add,
  ceil,
  computeBill,
  computeCap,
  div,
  frac,
  isFilled,
  mul,
  participants,
  type Cap,
  type CollectionState,
  type Menu,
  type PersonBill,
  type PersonId,
  type PizzaWithSlices,
  type SliceRef,
} from '@/domain'

/** The collection as if I confirmed my cart now — for previews only, never stored. */
export function withCart(
  state: CollectionState,
  personId: PersonId,
  cart: readonly SliceRef[],
): CollectionState {
  if (cart.length === 0) return state
  const mine = new Set(cart.map((slice) => `${slice.pizzaId}:${slice.index}`))
  return {
    ...state,
    pizzas: state.pizzas.map((pizza) => ({
      ...pizza,
      slices: pizza.slices.map((owner, index) =>
        owner === null && mine.has(`${pizza.id}:${index}`) ? personId : owner,
      ),
    })),
  }
}

export interface MyMoney {
  /** My bill line if I have slices in filled pizzas. */
  readonly line?: PersonBill
  readonly discountPercent: number
  /** «Не больше X ₽» for what I already confirmed. */
  readonly cap: Cap
  /** The same if I confirm my cart right now. */
  readonly capWithCart: Cap
  /** My not-yet-filled pizzas, cart included — they carry the neighbour-half exception. */
  readonly pendingPizzas: readonly PizzaWithSlices[]
  /** The next discount tier, how many more pizzas it needs, and roughly what I'd pay with it. */
  readonly nextTier?: {
    readonly percent: number
    readonly missing: number
    readonly rubles: number
  }
}

/** Everything «Моя страница» shows about my money, from the shared domain rules. */
export function myMoney(
  state: CollectionState,
  menu: Menu,
  me: PersonId,
  cart: readonly SliceRef[],
): MyMoney {
  const order = participants(state)
  const live = computeBill(menu, { pizzas: state.pizzas, confirmationOrder: order })
  // After closing the bill is frozen; a failed or cancelled collection has nobody to pay.
  const bill =
    state.collection.status === 'open'
      ? live
      : (state.settlement?.bill ?? { ...live, discountPercent: 0, people: [] })
  const preview = withCart(state, me, cart)
  const previewOrder = order.includes(me) ? order : [...order, me]
  const previewBill = computeBill(menu, { pizzas: preview.pizzas, confirmationOrder: previewOrder })
  const previewLine = previewBill.people.find((person) => person.personId === me)
  const pendingPizzas = preview.pizzas.filter(
    (pizza) => pizza.slices.includes(me) && !isFilled(menu, pizza),
  )

  // Only when all my pizzas are already filled: then the next tier can come only from other people's
  // pizzas — my part gets the bigger discount and a smaller delivery share, so this is an upper bound.
  // With a pending pizza of mine the next tier might be that very pizza, and my total would grow.
  const tier = [...menu.rules.discounts]
    .sort((a, b) => a.fromPizzas - b.fromPizzas)
    .find((candidate) => candidate.percent > previewBill.discountPercent)
  const nextTier =
    tier && previewLine && pendingPizzas.length === 0
      ? {
          percent: tier.percent,
          missing: tier.fromPizzas - previewBill.filledPizzaIds.length,
          rubles: Number(
            ceil(
              div(
                add(mul(previewLine.subtotal, frac(100 - tier.percent, 100)), previewLine.delivery),
                frac(100),
              ),
            ),
          ),
        }
      : undefined

  return {
    line: bill.people.find((person) => person.personId === me),
    discountPercent: bill.discountPercent,
    cap: computeCap(menu, state.pizzas, me),
    capWithCart: computeCap(menu, preview.pizzas, me),
    pendingPizzas,
    nextTier,
  }
}
