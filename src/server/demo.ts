import {
  ok,
  type Collection,
  type CollectionDraft,
  type CollectionId,
  type Confirmation,
  type MenuItemId,
  type PersonId,
  type Pizza,
  type Result,
  type SliceRef,
} from '@/domain'

/** The commands the demo plays, each as a real person: every step passes the same rules. */
export interface DemoCommands {
  createCollection(actorId: PersonId, draft: CollectionDraft): Promise<Result<Collection>>
  addPizza(
    actorId: PersonId,
    collectionId: CollectionId,
    halves: readonly [MenuItemId, MenuItemId],
  ): Promise<Result<Pizza>>
  confirmSlices(
    actorId: PersonId,
    collectionId: CollectionId,
    slices: readonly SliceRef[],
  ): Promise<Result<Confirmation>>
  closeNow(actorId: PersonId, collectionId: CollectionId): Promise<Result<void>>
}

export interface DemoCollections {
  /** A Friday in progress, to play with. */
  readonly openId: CollectionId
  /** Last Friday, closed — «Итоги» right away. */
  readonly closedId: CollectionId
}

interface DemoPizza {
  readonly by: PersonId
  readonly halves: readonly [MenuItemId, MenuItemId]
  /** Confirmations in order: who takes which slices (0–3 first half, 4–7 second). */
  readonly takes: readonly (readonly [PersonId, readonly number[]])[]
}

interface DemoScript {
  readonly title: string
  readonly host: PersonId
  readonly pizzas: readonly DemoPizza[]
  readonly close: boolean
}

/**
 * Last Friday: pepperoni filled with two orphan slices, the margherita / four cheese pizza short
 * of six and dropped, mushroom filled. Six people pay Аня, Вера and Катя stay without pizza.
 */
const LAST_FRIDAY: DemoScript = {
  title: 'Демо: прошлая пятница',
  host: 'anya',
  close: true,
  pizzas: [
    {
      by: 'borya',
      halves: ['pepperoni', 'pepperoni'],
      takes: [
        ['borya', [0, 1, 2]],
        ['igor', [4, 5, 6]],
      ],
    },
    {
      by: 'vera',
      halves: ['margherita', 'four_cheese'],
      takes: [
        ['vera', [0, 1, 2]],
        ['katya', [4, 5]],
      ],
    },
    {
      by: 'lev',
      halves: ['mushroom', 'mushroom'],
      takes: [
        ['anya', [0, 1]],
        ['lev', [2, 3]],
        ['masha', [4, 5]],
        ['dasha', [6]],
      ],
    },
  ],
}

/**
 * This Friday, in progress: margherita and four cheese filled, pepperoni / mushroom one slice short
 * (and one pizza short of −5%), Женя's Hawaiian far from six. Егор and Зоя haven't come yet.
 */
const THIS_FRIDAY: DemoScript = {
  title: 'Демо: пятничная пицца',
  host: 'anya',
  close: false,
  pizzas: [
    {
      by: 'anya',
      halves: ['margherita', 'margherita'],
      takes: [
        ['anya', [0, 1, 2, 3]],
        ['katya', [4, 5]],
        ['dasha', [6]],
      ],
    },
    {
      by: 'borya',
      halves: ['pepperoni', 'mushroom'],
      takes: [
        ['borya', [0, 1, 2]],
        ['vera', [4, 5]],
      ],
    },
    {
      by: 'igor',
      halves: ['four_cheese', 'four_cheese'],
      takes: [
        ['igor', [0, 1]],
        ['lev', [2, 3]],
        ['gleb', [4]],
        ['masha', [5]],
      ],
    },
    {
      by: 'zhenya',
      halves: ['hawaiian', 'hawaiian'],
      takes: [['zhenya', [0, 1]]],
    },
  ],
}

async function play(commands: DemoCommands, script: DemoScript): Promise<Result<CollectionId>> {
  const created = await commands.createCollection(script.host, {
    title: script.title,
    durationHours: 1,
  })
  if (!created.ok) return created
  const collectionId = created.data.id

  for (const pizza of script.pizzas) {
    const added = await commands.addPizza(pizza.by, collectionId, pizza.halves)
    if (!added.ok) return added
    for (const [personId, indexes] of pizza.takes) {
      const slices = indexes.map((index) => ({ pizzaId: added.data.id, index }))
      const confirmed = await commands.confirmSlices(personId, collectionId, slices)
      if (!confirmed.ok) return confirmed
    }
  }

  if (script.close) {
    const closed = await commands.closeNow(script.host, collectionId)
    if (!closed.ok) return closed
  }
  return ok(collectionId)
}

/**
 * «Демо-сбор» (testing panel): two collections made of ordinary commands. Not atomic — a dev tool;
 * if a step fails, its error comes back and what was made stays, like after real clicks.
 */
export async function createDemo(commands: DemoCommands): Promise<Result<DemoCollections>> {
  const closed = await play(commands, LAST_FRIDAY)
  if (!closed.ok) return closed
  const open = await play(commands, THIS_FRIDAY)
  if (!open.ok) return open
  return ok({ openId: open.data, closedId: closed.data })
}
