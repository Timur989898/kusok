<script setup lang="ts">
import { computed, ref } from 'vue'

import { MENU, menuItem, takenSlices } from '@/domain'
import { useCollectionStore } from '@/app/entities/collection/model'
import { useBoard } from '@/app/features/board/useBoard'
import { useCartStore } from '@/app/features/cart/model'
import { takenInCart } from '@/app/features/cart/lib'
import { useApi } from '@/app/shared/api'
import { copy, errorText } from '@/app/shared/copy'
import { formatRubles } from '@/app/shared/lib/format'
import UiButton from '@/app/shared/ui/UiButton.vue'
import UiMoney from '@/app/shared/ui/UiMoney.vue'
import UiSheet from '@/app/shared/ui/UiSheet.vue'
import { useToastStore } from '@/app/shared/ui/toast/model'
import { myMoney } from '@/app/widgets/my-page/lib'

/**
 * The irreversible step (DECISIONS.md → передумать нельзя): what I take, the most I'll pay,
 * and when it can still move.
 */
const open = defineModel<boolean>('open', { required: true })

const api = useApi()
const toasts = useToastStore()
const cart = useCartStore()
const board = useBoard()
const collection = useCollectionStore()
const saving = ref(false)

const state = computed(() => board.state.value)
const items = computed(() => board.cartItems.value)
const conflicts = computed(() => (state.value ? takenInCart(items.value, state.value) : []))
const money = computed(() =>
  state.value ? myMoney(state.value, MENU, board.me.value, items.value) : undefined,
)

const groups = computed(() => {
  const current = state.value
  if (!current) return []
  return current.pizzas
    .map((pizza) => {
      const mine = items.value.filter((item) => item.pizzaId === pizza.id)
      return {
        pizza,
        count: mine.length,
        names: [...new Set(mine.map((item) => menuItem(MENU, item.menuItemId).name))].join(' / '),
      }
    })
    .filter((group) => group.count > 0)
})

const pendingNotes = computed(() =>
  (money.value?.pendingPizzas ?? []).map((pizza) =>
    copy.confirm.pending(pizza.number, takenSlices(pizza)),
  ),
)

/** «Дальше только вниз» — with the exceptions DECISIONS.md names next to the cap. */
const capNote = computed(() =>
  (money.value?.pendingPizzas.length ?? 0) > 0
    ? copy.money.capNotePending
    : copy.money.capNoteFilled,
)

async function confirm(): Promise<void> {
  const current = state.value
  if (!current || items.value.length === 0) return
  saving.value = true
  try {
    // Each slice goes with the filling it was picked with: a re-filled half stops the confirmation.
    const result = await api.confirmSlices(current.collection.id, items.value)
    if (result.ok) {
      cart.remove(current.collection.id, items.value)
      toasts.push(copy.confirm.done, { emoji: '🍕', tone: 'ok' })
      open.value = false
      return
    }
    toasts.push(errorText(result.error), { tone: 'danger' })
    // The fresh state drops re-filled slices from the cart (CollectionPage prunes it).
    if (result.error.code === 'SLICE_CHANGED') await collection.refresh()
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <UiSheet v-model:open="open" :title="copy.confirm.title">
    <div v-if="money" class="confirm">
      <ul class="confirm__groups">
        <li v-for="group in groups" :key="group.pizza.id">
          <strong>{{ copy.board.pizza(group.pizza.number) }}</strong> · {{ group.names }} ·
          {{ copy.board.slices(group.count) }}
        </li>
      </ul>
      <p v-if="conflicts.length > 0" class="confirm__conflict" role="alert">
        {{ copy.errors.SLICE_TAKEN }}
      </p>
      <p class="confirm__cap">
        {{ copy.confirm.capAfter }} <strong><UiMoney :rubles="money.capWithCart.rubles" /></strong>
      </p>
      <p class="confirm__note">{{ capNote }}</p>
      <p v-if="money.nextTier" class="confirm__note">
        {{
          copy.confirm.nextTier(
            money.nextTier.percent,
            formatRubles(money.nextTier.rubles),
            money.nextTier.missing,
          )
        }}
      </p>
      <p v-for="note in pendingNotes" :key="note" class="confirm__note">{{ note }}</p>
      <p class="confirm__warning">{{ copy.confirm.irreversible }}</p>
    </div>
    <template #footer>
      <UiButton
        block
        :disabled="saving || items.length === 0 || conflicts.length > 0"
        @click="confirm"
      >
        {{ copy.confirm.submit }}
      </UiButton>
    </template>
  </UiSheet>
</template>

<style scoped>
.confirm {
  display: grid;
  gap: var(--space-3);
}

.confirm__groups {
  display: grid;
  gap: var(--space-1);
  margin: 0;
  padding: 0;
  list-style: none;
}

.confirm__cap {
  font-size: var(--text-l);
}

.confirm__note {
  font-size: var(--text-s);
  color: var(--c-ink-soft);
}

.confirm__conflict,
.confirm__warning {
  padding: var(--space-2) var(--space-3);
  border: 2px solid var(--c-ink);
  border-radius: var(--radius-s);
  font-weight: 700;
  background: var(--c-me);
}

.confirm__conflict {
  background: var(--c-danger);
}
</style>
