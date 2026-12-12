<script setup lang="ts">
import { computed } from 'vue'

import { MENU, menuItem } from '@/domain'
import { useBoard } from '@/app/features/board/useBoard'
import { takenInCart } from '@/app/features/cart/lib'
import { useCartStore } from '@/app/features/cart/model'
import MyLog from '@/app/features/my-log/MyLog.vue'
import { copy } from '@/app/shared/copy'
import UiButton from '@/app/shared/ui/UiButton.vue'
import UiMoney from '@/app/shared/ui/UiMoney.vue'
import { myMoney } from './lib'

/** «Моя страница»: my money with its breakdown, my cart, my log — a notebook page with a margin. */
const emit = defineEmits<{ confirm: [] }>()

const board = useBoard()
const cart = useCartStore()

const state = computed(() => board.state.value)
const money = computed(() =>
  state.value ? myMoney(state.value, MENU, board.me.value, []) : undefined,
)
const conflicts = computed(() =>
  state.value
    ? new Set(takenInCart(board.cartItems.value, state.value).map((i) => `${i.pizzaId}:${i.index}`))
    : new Set<string>(),
)
/** «Пицца №1 · Маргарита × 3» instead of one line per slice. */
const cartGroups = computed(() => {
  const groups = new Map<string, { pizzaId: string; name: string; count: number; taken: number }>()
  for (const item of board.cartItems.value) {
    const key = `${item.pizzaId}:${item.menuItemId}`
    const group = groups.get(key) ?? {
      pizzaId: item.pizzaId,
      name: menuItem(MENU, item.menuItemId).name,
      count: 0,
      taken: 0,
    }
    group.count += 1
    if (conflicts.value.has(`${item.pizzaId}:${item.index}`)) group.taken += 1
    groups.set(key, group)
  }
  return [...groups.entries()].map(([key, group]) => ({ key, ...group }))
})
const pending = computed(() => (money.value?.pendingPizzas.length ?? 0) > 0)
const open = computed(() => state.value?.collection.status === 'open')
const numberOf = (pizzaId: string) =>
  state.value?.pizzas.find((pizza) => pizza.id === pizzaId)?.number ?? 0
</script>

<template>
  <div v-if="state && money" class="my-page">
    <section class="my-page__money">
      <template v-if="money.line">
        <dl class="my-page__lines">
          <dt>{{ copy.money.own }}</dt>
          <dd><UiMoney :exact="money.line.own" /></dd>
          <dt>{{ copy.money.orphans }}</dt>
          <dd><UiMoney :exact="money.line.orphanSurcharge" /></dd>
          <template v-if="money.discountPercent > 0">
            <dt>{{ copy.money.discount(money.discountPercent) }}</dt>
            <dd>−<UiMoney :exact="money.line.discount" /></dd>
          </template>
          <dt>{{ copy.money.delivery }}</dt>
          <dd><UiMoney :exact="money.line.delivery" /></dd>
          <dt class="my-page__total">{{ copy.money.total }}</dt>
          <dd class="my-page__total"><UiMoney :rubles="money.line.totalRubles" /></dd>
        </dl>
        <p v-if="!open" class="my-page__soft">{{ copy.money.frozen }}</p>
        <p v-else-if="!pending" class="my-page__soft">{{ copy.money.capNoteFilled }}</p>
      </template>
      <p v-else-if="!open" class="my-page__soft">{{ copy.money.nothingToPay }}</p>
      <p v-else class="my-page__soft">
        {{ money.pendingPizzas.length > 0 ? copy.money.pendingOnly : copy.money.nothingYet }}
      </p>

      <div v-if="pending && open" class="my-page__cap">
        <span
          >{{ copy.money.cap }} <strong><UiMoney :rubles="money.cap.rubles" /></strong
        ></span>
        <span class="my-page__soft">
          {{ copy.money.capNotePending }}
        </span>
      </div>
    </section>

    <section v-if="open" class="my-page__cart">
      <div class="my-page__row">
        <h3 class="my-page__heading">{{ copy.cart.title }}</h3>
        <UiButton
          v-if="board.cartItems.value.length > 0"
          variant="ghost"
          size="s"
          @click="cart.clear(state.collection.id)"
        >
          {{ copy.cart.clear }}
        </UiButton>
      </div>
      <p v-if="board.cartItems.value.length === 0" class="my-page__soft">{{ copy.cart.empty }}</p>
      <ul v-else class="my-page__items">
        <li
          v-for="group in cartGroups"
          :key="group.key"
          :class="{ 'my-page__item--conflict': group.taken > 0 }"
        >
          {{ copy.board.pizza(numberOf(group.pizzaId)) }} · {{ group.name }} × {{ group.count }}
          <span v-if="group.taken > 0"> — {{ copy.cart.conflictCount(group.taken) }}</span>
        </li>
      </ul>
      <UiButton block :disabled="board.cartItems.value.length === 0" @click="emit('confirm')">
        {{ copy.cart.confirm }}
      </UiButton>
    </section>

    <MyLog />
  </div>
</template>

<style scoped>
/* A notebook page: a red margin line on the left. */
.my-page {
  display: grid;
  gap: var(--space-5);
  padding-left: var(--space-4);
  border-left: 2px solid var(--c-margin);
}

.my-page__money,
.my-page__cart {
  display: grid;
  gap: var(--space-3);
}

.my-page__lines {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  gap: var(--space-1) var(--space-3);
  margin: 0;
}

.my-page__lines dd {
  margin: 0;
  text-align: right;
}

.my-page__total {
  padding-top: var(--space-2);
  border-top: 2px dashed var(--c-line);
  font-size: var(--text-l);
  font-weight: 800;
}

.my-page__cap {
  display: grid;
  gap: var(--space-1);
  padding: var(--space-3);
  border: 2px solid var(--c-ink);
  border-radius: var(--radius-m);
  background: var(--c-me);
}

.my-page__soft {
  font-size: var(--text-s);
  color: var(--c-ink-soft);
}

.my-page__row {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.my-page__heading {
  font-size: var(--text-m);
}

.my-page__items {
  display: grid;
  gap: var(--space-1);
  margin: 0;
  padding: 0;
  font-size: var(--text-s);
  list-style: none;
}

.my-page__item--conflict {
  font-weight: 800;
  text-decoration: line-through;
  text-decoration-color: var(--c-danger);
}
</style>
