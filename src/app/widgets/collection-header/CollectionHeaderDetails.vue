<script setup lang="ts">
import { computed } from 'vue'

import { discountPercent, isFilled, MENU, participants, type CollectionState } from '@/domain'
import { COLLECTION_TONE } from '@/app/entities/collection/lib'
import { copy } from '@/app/shared/copy'
import UiCountdown from '@/app/shared/ui/UiCountdown.vue'
import UiSticker from '@/app/shared/ui/UiSticker.vue'

/** Under the header: status, the bell, pizzas and the next discount, people; the host's menu. */
const props = defineProps<{ state: CollectionState; isHost: boolean }>()
const emit = defineEmits<{ due: []; host: [] }>()

const collection = computed(() => props.state.collection)
const filled = computed(() => props.state.pizzas.filter((pizza) => isFilled(MENU, pizza)).length)
// Open — by the board; after closing — from the frozen bill; failed or cancelled — none goes, no discount.
const percent = computed(() =>
  collection.value.status === 'open'
    ? discountPercent(MENU, filled.value)
    : (props.state.settlement?.bill.discountPercent ?? 0),
)
const nextTier = computed(() =>
  [...MENU.rules.discounts]
    .sort((a, b) => a.fromPizzas - b.fromPizzas)
    .find((tier) => tier.fromPizzas > filled.value),
)
</script>

<template>
  <UiSticker :tone="COLLECTION_TONE[collection.status]">{{
    copy.status.collection[collection.status]
  }}</UiSticker>
  <UiCountdown
    v-if="collection.status === 'open'"
    :deadline-at="collection.deadlineAt"
    :clock-offset="collection.clockOffset"
    @due="emit('due')"
  />
  <span>
    {{ copy.board.pizzas(state.pizzas.length) }}
    <template v-if="percent > 0"> · {{ copy.board.discountNow(percent) }}</template>
    <template v-if="nextTier && collection.status === 'open'">
      · {{ copy.board.toNextDiscount(nextTier.percent, nextTier.fromPizzas - filled) }}
    </template>
  </span>
  <span>{{ copy.board.people(participants(state).length) }}</span>
  <button
    v-if="isHost && (collection.status === 'open' || collection.status === 'awaiting_payment')"
    type="button"
    class="header-host"
    :aria-label="copy.host.menu"
    @click="emit('host')"
  >
    ⋯ {{ copy.host.menu }}
  </button>
</template>

<style scoped>
.header-host {
  min-height: 36px;
  margin-left: auto;
  padding: 0 var(--space-3);
  border: 2px solid var(--c-ink);
  border-radius: var(--radius-pill);
  font-weight: 800;
  background: var(--c-surface);
  transition: transform var(--dur-fast) var(--ease-out);
}

.header-host:active {
  transform: scale(0.96);
}
</style>
