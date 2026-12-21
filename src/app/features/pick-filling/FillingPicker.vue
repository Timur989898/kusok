<script setup lang="ts">
import { computed, watch } from 'vue'

import { MENU, type MenuItem, type MenuItemId } from '@/domain'
import { usePrefsStore } from '@/app/entities/session/prefs'
import { copy } from '@/app/shared/copy'
import { formatRubles } from '@/app/shared/lib/format'

/**
 * Pick a filling from the menu. A filling the rules refuse right now is off, with the reason:
 * whole-only (Гавайская) when a half is being chosen; with `wholeOnly` the other way round — an empty
 * half blocks the rest; `busy` — fillings that still have free slices, with the pizza number.
 */
const props = withDefaults(
  defineProps<{
    label: string
    forHalf?: boolean
    wholeOnly?: boolean
    busy?: ReadonlyMap<MenuItemId, number>
  }>(),
  { forHalf: false, wholeOnly: false, busy: () => new Map() },
)
const value = defineModel<MenuItemId | null>({ required: true })

const prefs = usePrefsStore()

function blockedBy(item: MenuItem): string | undefined {
  if (props.forHalf && !item.halfAllowed) return copy.addPizza.wholeOnly
  if (props.wholeOnly && item.halfAllowed) return copy.addPizza.halfFirst
  const number = props.busy.get(item.id)
  return number === undefined ? undefined : copy.addPizza.freeIn(number)
}

const choices = computed(() =>
  MENU.items
    .filter((item) => !prefs.vegOnly || item.vegetarian)
    .map((item) => ({ item, blocked: blockedBy(item) })),
)

// Another tab may take the picked filling's spot while the sheet is open: drop the pick.
watch(choices, (list) => {
  if (list.some(({ item, blocked }) => item.id === value.value && blocked)) value.value = null
})
</script>

<template>
  <fieldset class="filling-picker">
    <legend class="filling-picker__legend">{{ label }}</legend>
    <label class="filling-picker__veg">
      <input v-model="prefs.vegOnly" type="checkbox" />
      <span>🌿 {{ copy.addPizza.vegOnly }}</span>
    </label>
    <div class="filling-picker__list">
      <button
        v-for="{ item, blocked } in choices"
        :key="item.id"
        type="button"
        class="filling-picker__item"
        :class="{ 'filling-picker__item--on': value === item.id }"
        :style="{ '--tint': `var(--c-filling-${item.id})` }"
        :disabled="blocked !== undefined"
        :aria-pressed="value === item.id"
        @click="value = item.id"
      >
        <span class="filling-picker__name">
          {{ item.name }}<span v-if="item.vegetarian" :title="copy.board.vegetarian"> 🌿</span>
        </span>
        <span class="filling-picker__price">{{ formatRubles(item.price / 100) }}</span>
        <span v-if="blocked" class="filling-picker__note">{{ blocked }}</span>
      </button>
    </div>
  </fieldset>
</template>

<style scoped>
.filling-picker {
  display: grid;
  gap: var(--space-2);
  margin: 0;
  padding: 0;
  border: none;
}

.filling-picker__legend {
  margin-bottom: var(--space-1);
  font-size: var(--text-s);
  font-weight: 700;
  color: var(--c-ink-soft);
}

.filling-picker__veg {
  display: inline-flex;
  align-items: center;
  gap: var(--space-2);
  min-height: 44px;
  font-size: var(--text-s);
  font-weight: 700;
}

.filling-picker__veg input {
  width: 20px;
  height: 20px;
  accent-color: var(--c-ok);
}

.filling-picker__list {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(150px, 1fr));
  gap: var(--space-2);
}

.filling-picker__item {
  display: grid;
  gap: 2px;
  min-height: 56px;
  padding: var(--space-2) var(--space-3);
  border: 2px solid var(--c-ink);
  border-radius: var(--radius-m);
  text-align: left;
  background: var(--tint);
  transition: transform var(--dur-fast) var(--ease-out);
}

.filling-picker__item:active:not(:disabled) {
  transform: scale(0.97);
}

.filling-picker__item--on {
  outline: 3px solid var(--c-ink);
  outline-offset: 2px;
}

.filling-picker__item:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}

.filling-picker__name {
  font-weight: 800;
}

.filling-picker__price,
.filling-picker__note {
  font-size: var(--text-s);
  color: var(--c-ink-soft);
}

@media (hover: hover) and (pointer: fine) {
  .filling-picker__item:hover:not(:disabled) {
    transform: translateY(-2px);
  }
}
</style>
