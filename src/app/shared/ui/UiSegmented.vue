<script setup lang="ts" generic="T extends string | number">
/** A row of exclusive choices: tabs «Мои / Все», hours 1 / 2 / 3 / 6 / 12. */
defineProps<{ options: readonly { value: T; label: string }[]; label: string }>()
const value = defineModel<T>({ required: true })
</script>

<template>
  <div class="ui-segmented" role="radiogroup" :aria-label="label">
    <button
      v-for="option in options"
      :key="String(option.value)"
      type="button"
      role="radio"
      class="ui-segmented__option"
      :class="{ 'ui-segmented__option--on': option.value === value }"
      :aria-checked="option.value === value"
      @click="value = option.value"
    >
      {{ option.label }}
    </button>
  </div>
</template>

<style scoped>
.ui-segmented {
  display: inline-flex;
  justify-self: start;
  max-width: 100%;
  flex-wrap: wrap;
  gap: var(--space-1);
  padding: var(--space-1);
  border: 2px solid var(--c-ink);
  border-radius: var(--radius-pill);
  background: var(--c-surface);
}

.ui-segmented__option {
  min-width: 44px;
  min-height: 40px;
  padding: 0 var(--space-4);
  border: none;
  border-radius: var(--radius-pill);
  font-weight: 800;
  background: transparent;
  transition: transform var(--dur-fast) var(--ease-out);
}

.ui-segmented__option:active {
  transform: scale(0.95);
}

.ui-segmented__option--on {
  background: var(--c-me);
}

@media (hover: hover) and (pointer: fine) {
  .ui-segmented__option:not(.ui-segmented__option--on):hover {
    background: var(--c-paper);
  }
}
</style>
