<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted } from 'vue'

import { MENU } from '@/domain'
import { useBoard } from '@/app/features/board/useBoard'
import { copy } from '@/app/shared/copy'
import UiButton from '@/app/shared/ui/UiButton.vue'
import UiMoney from '@/app/shared/ui/UiMoney.vue'
import { myMoney } from './lib'

/** Phones and tablets: my cart and my cap always at hand; the rest opens as a sheet. */
const emit = defineEmits<{ open: []; confirm: [] }>()

const board = useBoard()
const money = computed(() =>
  board.state.value
    ? myMoney(board.state.value, MENU, board.me.value, board.cartItems.value)
    : undefined,
)
const count = computed(() => board.cartItems.value.length)
const open = computed(() => board.state.value?.collection.status === 'open')

// The testing panel button sits above the bar.
const BAR_HEIGHT = '76px'
onMounted(() => document.documentElement.style.setProperty('--bottom-bar-h', BAR_HEIGHT))
onBeforeUnmount(() => document.documentElement.style.removeProperty('--bottom-bar-h'))
</script>

<template>
  <div class="bottom-bar">
    <button type="button" class="bottom-bar__summary" @click="emit('open')">
      <span class="bottom-bar__cart">{{
        count > 0 ? copy.cart.count(count) : copy.cart.myPage
      }}</span>
      <span v-if="money && !open" class="bottom-bar__cap">
        <template v-if="money.line">
          {{ copy.money.total }} <UiMoney :rubles="money.line.totalRubles" />
        </template>
        <template v-else>{{ copy.money.nothingToPay }}</template>
      </span>
      <span v-else-if="money && money.capWithCart.rubles > 0" class="bottom-bar__cap">
        {{ copy.money.cap }} <UiMoney :rubles="money.capWithCart.rubles" />
      </span>
    </button>
    <UiButton v-if="open" :disabled="count === 0" @click="emit('confirm')">{{
      copy.cart.confirm
    }}</UiButton>
  </div>
</template>

<style scoped>
.bottom-bar {
  position: fixed;
  right: 0;
  bottom: 0;
  left: 0;
  z-index: var(--z-panel);
  display: flex;
  align-items: center;
  gap: var(--space-3);
  padding: var(--space-3) var(--space-4) calc(var(--space-3) + env(safe-area-inset-bottom));
  border-top: 2px solid var(--c-ink);
  background: var(--c-paper);
}

.bottom-bar__summary {
  display: grid;
  flex: 1;
  min-width: 0;
  min-height: 44px;
  padding: 0;
  border: none;
  text-align: left;
  background: transparent;
}

.bottom-bar__cart {
  font-weight: 800;
}

.bottom-bar__cap {
  font-size: var(--text-s);
  color: var(--c-ink-soft);
}
</style>
