<script setup lang="ts">
import { computed } from 'vue'

import { MENU } from '@/domain'
import { useBoard } from '@/app/features/board/useBoard'
import { copy } from '@/app/shared/copy'
import UiButton from '@/app/shared/ui/UiButton.vue'
import UiMoney from '@/app/shared/ui/UiMoney.vue'
import { myMoney } from './lib'

/**
 * My cart in one line: how many slices, «не больше X ₽», «Подтвердить». In the bottom bar the
 * summary opens «Моя страница»; under the big pizza it is just text.
 */
withDefaults(defineProps<{ opensPage?: boolean }>(), { opensPage: true })
const emit = defineEmits<{ open: []; confirm: [] }>()

const board = useBoard()
const money = computed(() =>
  board.state.value
    ? myMoney(board.state.value, MENU, board.me.value, board.cartItems.value)
    : undefined,
)
const open = computed(() => board.state.value?.collection.status === 'open')
const count = computed(() => (open.value ? board.cartItems.value.length : 0))
</script>

<template>
  <div class="cart-bar">
    <component
      :is="opensPage ? 'button' : 'div'"
      :type="opensPage ? 'button' : undefined"
      class="cart-bar__summary"
      :class="{ 'cart-bar__summary--button': opensPage }"
      @click="opensPage && emit('open')"
    >
      <span class="cart-bar__cart">{{
        count > 0 ? copy.cart.count(count) : opensPage ? copy.cart.myPage : copy.cart.empty
      }}</span>
      <span v-if="money && !open" class="cart-bar__cap">
        <template v-if="money.line">
          {{ copy.money.total }} <UiMoney :rubles="money.line.totalRubles" />
        </template>
        <template v-else>{{ copy.money.nothingToPay }}</template>
      </span>
      <span v-else-if="money && money.capWithCart.rubles > 0" class="cart-bar__cap">
        {{ copy.money.cap }} <UiMoney :rubles="money.capWithCart.rubles" />
      </span>
    </component>
    <UiButton v-if="open" :disabled="count === 0" @click="emit('confirm')">{{
      copy.cart.confirm
    }}</UiButton>
  </div>
</template>

<style scoped>
.cart-bar {
  display: flex;
  align-items: center;
  gap: var(--space-3);
}

.cart-bar__summary {
  display: grid;
  flex: 1;
  min-width: 0;
  min-height: 44px;
  align-content: center;
  text-align: left;
}

.cart-bar__summary--button {
  padding: 0;
  border: none;
  background: transparent;
}

.cart-bar__cart {
  font-weight: 800;
}

.cart-bar__cap {
  font-size: var(--text-s);
  color: var(--c-ink-soft);
}
</style>
