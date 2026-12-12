<script setup lang="ts">
import { computed, ref, watch } from 'vue'

import {
  halfSlices,
  menuItem,
  MENU,
  slicePrice,
  takenCount,
  takenSlices,
  type MenuItemId,
  type Person,
  type PersonId,
} from '@/domain'
import type { SliceLook } from '@/app/entities/pizza/lib'
import PizzaSvg from '@/app/entities/pizza/ui/PizzaSvg.vue'
import FillingPicker from '@/app/features/pick-filling/FillingPicker.vue'
import { useApi } from '@/app/shared/api'
import { copy, errorText } from '@/app/shared/copy'
import { keepIfSame } from '@/app/shared/lib/same'
import { usePeopleStore } from '@/app/entities/person/model'
import UiAvatar from '@/app/shared/ui/UiAvatar.vue'
import UiButton from '@/app/shared/ui/UiButton.vue'
import UiMoney from '@/app/shared/ui/UiMoney.vue'
import UiSheet from '@/app/shared/ui/UiSheet.vue'
import { useToastStore } from '@/app/shared/ui/toast/model'
import { fly, prefersReducedMotion } from '@/app/shared/motion'
import { useBoard } from './useBoard'

/** The big pizza: pick slices, see who took what, give an empty half a filling. */
const pizzaId = defineModel<string | null>('pizzaId', { required: true })

const api = useApi()
const toasts = useToastStore()
const board = useBoard()
const people = usePeopleStore()

const findPizza = (id: string | null) =>
  id === null ? undefined : board.state.value?.pizzas.find((candidate) => candidate.id === id)

const open = computed({
  get: () => findPizza(pizzaId.value) !== undefined,
  set: (value: boolean) => {
    if (!value) pizzaId.value = null
  },
})
/** Stays on the last pizza while the sheet closes, so it doesn't go blank on the way out. */
const shownId = ref<string | null>(pizzaId.value)
const pizza = computed(() => findPizza(shownId.value))

// The big pizza grows out of its card and goes back into it (CLAUDE.md → экраны).
const bigPizza = ref<HTMLElement>()
const appear = ref<'slide' | 'fade'>('slide')
// The card keeps its own pizza while the copy flies: it sits under the backdrop anyway,
// and an empty card flashing behind the sheet looks broken.
let flyFrom: DOMRect | null = null

/** The card's pizza, if it is on screen to fly from. */
function originOf(id: string): HTMLElement | null {
  if (prefersReducedMotion()) return null
  const origin = document.querySelector<HTMLElement>(`[data-pizza-origin="${CSS.escape(id)}"]`)
  if (!origin) return null
  const rect = origin.getBoundingClientRect()
  return rect.width > 0 && rect.bottom > 0 && rect.top < window.innerHeight ? origin : null
}

watch(pizzaId, (id, previous) => {
  if (id !== null) shownId.value = id
  if (id !== null && previous === null) {
    const origin = originOf(id)
    flyFrom = origin ? origin.getBoundingClientRect() : null
    appear.value = origin ? 'fade' : 'slide'
  } else if (id === null && previous !== null) {
    const origin = originOf(previous)
    const big = bigPizza.value
    appear.value = origin && big ? 'fade' : 'slide'
    if (origin && big) {
      void fly(big, big.getBoundingClientRect(), origin.getBoundingClientRect(), [big])
    }
  }
})

watch(
  bigPizza,
  (element) => {
    if (!element || !flyFrom) return
    const rect = flyFrom
    flyFrom = null
    void fly(element, rect, element.getBoundingClientRect(), [element])
  },
  { flush: 'post' },
)
const looks = computed((previous?: readonly SliceLook[]) =>
  keepIfSame(previous, pizza.value ? board.looksFor(pizza.value) : []),
)
const owners = computed((previous?: readonly (Person | undefined)[]) =>
  keepIfSame(previous, pizza.value ? board.ownersFor(pizza.value) : []),
)
const editable = computed(() => board.state.value?.collection.status === 'open')

const halves = computed(() => {
  const current = pizza.value
  if (!current) return []
  const list = ([0, 1] as const).map((half) => ({
    half,
    item: menuItem(MENU, current.halves[half]),
    price: slicePrice(MENU, current.halves[half]),
    empty: takenCount(halfSlices(MENU, current, half)) === 0,
  }))
  return current.halves[0] === current.halves[1] ? list.slice(0, 1) : list
})

const legend = computed(() => {
  const counts = new Map<PersonId, number>()
  for (const owner of pizza.value?.slices ?? []) {
    if (owner !== null) counts.set(owner, (counts.get(owner) ?? 0) + 1)
  }
  return [...counts].map(([id, count]) => ({ person: people.byId.get(id), count }))
})

const editingHalf = ref<0 | 1 | 'whole' | null>(null)
const filling = ref<MenuItemId | null>(null)
watch(pizzaId, () => {
  editingHalf.value = null
  filling.value = null
})

const wholeEmpty = computed(() => (pizza.value ? takenSlices(pizza.value) === 0 : false))

async function applyFilling(): Promise<void> {
  const current = pizza.value
  const state = board.state.value
  if (!current || !state || filling.value === null || editingHalf.value === null) return
  const next: [MenuItemId, MenuItemId] =
    editingHalf.value === 'whole'
      ? [filling.value, filling.value]
      : editingHalf.value === 0
        ? [filling.value, current.halves[1]]
        : [current.halves[0], filling.value]
  const result = await api.changeHalves(state.collection.id, current.id, next)
  if (result.ok) {
    toasts.push(copy.board.changed, { emoji: '🍕' })
    editingHalf.value = null
  } else toasts.push(errorText(result.error), { tone: 'danger' })
}

async function remove(): Promise<void> {
  const current = pizza.value
  const state = board.state.value
  if (!current || !state) return
  const result = await api.deletePizza(state.collection.id, current.id)
  if (result.ok) {
    toasts.push(copy.board.deleted, { emoji: '🗑️' })
    pizzaId.value = null
  } else toasts.push(errorText(result.error), { tone: 'danger' })
}
</script>

<template>
  <UiSheet
    v-model:open="open"
    :title="pizza ? copy.board.pizza(pizza.number) : ''"
    :appear="appear"
  >
    <!-- The bottom bar with «Подтвердить» stays under the sheet, so the page passes it in here. -->
    <template v-if="editable && $slots.footer" #footer><slot name="footer" /></template>
    <div v-if="pizza" class="pizza-sheet">
      <div ref="bigPizza" class="pizza-sheet__pizza">
        <PizzaSvg
          :pizza="pizza"
          :looks="looks"
          :owners="owners"
          :interactive="editable"
          @toggle="(index) => board.toggle(pizza!, index)"
        />
      </div>

      <ul class="pizza-sheet__halves">
        <li v-for="half in halves" :key="half.half" class="pizza-sheet__half">
          <span
            class="pizza-sheet__swatch"
            :style="{ background: `var(--c-filling-${half.item.id})` }"
          />
          <span class="pizza-sheet__name">
            {{ half.item.name }}<span v-if="half.item.vegetarian"> 🌿</span>
          </span>
          <span class="pizza-sheet__soft"
            ><UiMoney :exact="half.price" /> {{ copy.board.perSlice }}</span
          >
          <UiButton
            v-if="editable && half.empty && half.item.halfAllowed && halves.length > 1"
            variant="ghost"
            size="s"
            @click="editingHalf = half.half"
          >
            {{ copy.board.changeFilling }}
          </UiButton>
        </li>
      </ul>

      <div v-if="editable && wholeEmpty && editingHalf === null" class="pizza-sheet__actions">
        <UiButton variant="secondary" size="s" @click="editingHalf = 'whole'">{{
          copy.board.changeFilling
        }}</UiButton>
        <UiButton variant="ghost" size="s" @click="remove">{{ copy.board.deletePizza }}</UiButton>
      </div>

      <div v-if="editingHalf !== null" class="pizza-sheet__editor">
        <FillingPicker
          v-model="filling"
          :label="copy.addPizza.filling"
          :for-half="editingHalf !== 'whole'"
        />
        <div class="pizza-sheet__actions">
          <UiButton variant="ghost" size="s" @click="editingHalf = null">{{
            copy.common.cancel
          }}</UiButton>
          <UiButton size="s" :disabled="filling === null" @click="applyFilling">{{
            copy.board.changeFilling
          }}</UiButton>
        </div>
      </div>

      <section v-if="legend.length > 0" class="pizza-sheet__legend">
        <h3 class="pizza-sheet__heading">{{ copy.board.owners }}</h3>
        <ul class="pizza-sheet__owners">
          <li v-for="entry in legend" :key="entry.person?.id" class="pizza-sheet__owner">
            <UiAvatar
              v-if="entry.person"
              :emoji="entry.person.emoji"
              :person-id="entry.person.id"
              :label="entry.person.name"
              size="s"
              :me="entry.person.id === board.me.value"
            />
            <span>{{ entry.person?.name }} · {{ copy.board.slices(entry.count) }}</span>
          </li>
        </ul>
      </section>
    </div>
  </UiSheet>
</template>

<style scoped>
.pizza-sheet {
  display: grid;
  gap: var(--space-4);
}

.pizza-sheet__pizza {
  width: min(320px, 100%);
  margin: 0 auto;
}

.pizza-sheet__halves,
.pizza-sheet__owners {
  display: grid;
  gap: var(--space-2);
  margin: 0;
  padding: 0;
  list-style: none;
}

.pizza-sheet__half,
.pizza-sheet__owner {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-2);
}

.pizza-sheet__swatch {
  width: 20px;
  height: 20px;
  border: 2px solid var(--c-ink);
  border-radius: 50%;
}

.pizza-sheet__name {
  font-weight: 800;
}

.pizza-sheet__soft {
  font-size: var(--text-s);
  color: var(--c-ink-soft);
}

.pizza-sheet__actions {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-2);
}

.pizza-sheet__editor {
  display: grid;
  gap: var(--space-3);
}

.pizza-sheet__heading {
  margin-bottom: var(--space-2);
  font-size: var(--text-m);
}
</style>
