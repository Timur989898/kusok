<script setup lang="ts">
import { computed } from 'vue'

import { findEmptyHalf, findEmptyPizza, LIMITS, MENU } from '@/domain'
import PizzaCard from '@/app/features/board/PizzaCard.vue'
import { useBoard } from '@/app/features/board/useBoard'
import { copy } from '@/app/shared/copy'

/** The board: pizza cards and, while open, «+ Пицца» — which first points to an empty pizza or half. */
const emit = defineEmits<{ openPizza: [pizzaId: string]; addPizza: [] }>()
const board = useBoard()

const state = computed(() => board.state.value)
const isOpen = computed(() => state.value?.collection.status === 'open')
const full = computed(() => (state.value?.pizzas.length ?? 0) >= LIMITS.pizzas)
const hint = computed(() => {
  const current = state.value
  if (!current) return undefined
  const emptyPizza = findEmptyPizza(current)
  if (emptyPizza) {
    return {
      text: copy.board.emptyPizzaFirst(emptyPizza.number),
      pizzaId: emptyPizza.id,
      blocks: true,
    }
  }
  const half = findEmptyHalf(current, MENU)
  const pizza = half && current.pizzas.find((candidate) => candidate.id === half.pizzaId)
  return pizza
    ? { text: copy.board.emptyHalfFirst(pizza.number), pizzaId: pizza.id, blocks: false }
    : undefined
})

// An empty pizza blocks any new one — go to it. An empty half still lets a whole Hawaiian in, so the
// add sheet opens and explains (DECISIONS.md → две недобранные пиццы).
function onAdd(): void {
  if (hint.value?.blocks) emit('openPizza', hint.value.pizzaId)
  else emit('addPizza')
}
</script>

<template>
  <TransitionGroup v-if="state" tag="div" name="board" class="board">
    <PizzaCard
      v-for="pizza in state.pizzas"
      :key="pizza.id"
      :pizza="pizza"
      @open="emit('openPizza', $event)"
    />
    <button
      v-if="isOpen"
      key="add"
      type="button"
      class="board__add"
      :disabled="full"
      @click="onAdd"
    >
      <span class="board__plus">{{ copy.board.addPizza }}</span>
      <span v-if="full" class="board__hint">{{ copy.board.pizzaLimit }}</span>
      <span v-else-if="hint" class="board__hint">{{ hint.text }}</span>
    </button>
  </TransitionGroup>
</template>

<style scoped>
.board {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: var(--space-3);
  align-content: start;
}

.board__add {
  display: grid;
  gap: var(--space-2);
  place-content: center;
  min-height: 200px;
  padding: var(--space-4);
  border: 2px dashed var(--c-ink);
  border-radius: var(--radius-m);
  text-align: center;
  background: transparent;
  transition: transform var(--dur-fast) var(--ease-out);
}

.board__add:active:not(:disabled) {
  transform: scale(0.97);
}

.board__add:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.board__plus {
  font-size: var(--text-l);
  font-weight: 800;
}

.board__hint {
  font-size: var(--text-s);
  color: var(--c-ink-soft);
}

.board-enter-active,
.board-move {
  transition:
    transform var(--dur-slow) var(--ease-spring),
    opacity var(--dur-base) var(--ease-out);
}

.board-enter-from {
  opacity: 0;
  transform: scale(0.9);
}

@media (min-width: 768px) {
  .board {
    grid-template-columns: repeat(auto-fill, minmax(240px, 1fr));
  }
}

@media (hover: hover) and (pointer: fine) {
  .board__add:hover:not(:disabled) {
    background: var(--c-surface);
  }
}

@media (prefers-reduced-motion: reduce) {
  .board-enter-from {
    transform: none;
  }
}
</style>
