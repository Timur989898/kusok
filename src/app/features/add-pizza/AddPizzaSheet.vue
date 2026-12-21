<script setup lang="ts">
import { computed, ref, watch } from 'vue'

import { findEmptyHalf, MENU, type MenuItemId } from '@/domain'
import { useBoard } from '@/app/features/board/useBoard'
import FillingPicker from '@/app/features/pick-filling/FillingPicker.vue'
import { busyFillings } from '@/app/features/pick-filling/lib'
import { useCollectionStore } from '@/app/entities/collection/model'
import { copy, errorText } from '@/app/shared/copy'
import UiButton from '@/app/shared/ui/UiButton.vue'
import UiSegmented from '@/app/shared/ui/UiSegmented.vue'
import UiSheet from '@/app/shared/ui/UiSheet.vue'
import { useToastStore } from '@/app/shared/ui/toast/model'

/**
 * A new pizza: whole or two halves. While an empty half waits on the board, only a whole Hawaiian may be
 * added (DECISIONS.md) — the sheet says so. Fillings with free slices elsewhere are off up front; a rule
 * error from a race with another tab still points to the pizza to use instead.
 */
const open = defineModel<boolean>('open', { required: true })
const emit = defineEmits<{ openPizza: [pizzaId: string] }>()

const collection = useCollectionStore()
const toasts = useToastStore()
const board = useBoard()

type Mode = 'whole' | 'halves'
const mode = ref<Mode>('whole')
const modes = [
  { value: 'whole' as const, label: copy.addPizza.whole },
  { value: 'halves' as const, label: copy.addPizza.halves },
]
const first = ref<MenuItemId | null>(null)
const second = ref<MenuItemId | null>(null)
const saving = ref(false)

const waitingHalf = computed(() => {
  const state = board.state.value
  const half = state && findEmptyHalf(state, MENU)
  return half ? state.pizzas.find((pizza) => pizza.id === half.pizzaId) : undefined
})

const busy = computed(() => busyFillings(board.state.value))

function goToHalf(): void {
  const pizza = waitingHalf.value
  if (!pizza) return
  open.value = false
  emit('openPizza', pizza.id)
}

watch(open, (isOpen) => {
  if (isOpen) {
    mode.value = 'whole'
    first.value = null
    second.value = null
  }
})

async function submit(): Promise<void> {
  const state = board.state.value
  const a = first.value
  const b = mode.value === 'whole' || waitingHalf.value ? first.value : second.value
  if (!state || a === null || b === null) return
  saving.value = true
  const result = await collection.addPizza([a, b])
  saving.value = false
  if (result.ok) {
    toasts.push(copy.addPizza.added(result.data.number), { emoji: '🍕', tone: 'ok' })
    open.value = false
    return
  }
  toasts.push(errorText(result.error), { tone: 'danger' })
  const pizzaId = result.error.details?.pizzaId
  if (typeof pizzaId === 'string') {
    open.value = false
    emit('openPizza', pizzaId)
  }
}
</script>

<template>
  <UiSheet v-model:open="open" :title="copy.addPizza.title">
    <div class="add-pizza">
      <div v-if="waitingHalf" class="add-pizza__notice">
        <p>{{ copy.addPizza.emptyHalfFirst(waitingHalf.number) }}</p>
        <UiButton variant="secondary" size="s" @click="goToHalf">
          {{ copy.addPizza.openPizza(waitingHalf.number) }}
        </UiButton>
      </div>
      <UiSegmented v-else v-model="mode" :options="modes" :label="copy.addPizza.title" />
      <FillingPicker
        v-model="first"
        :label="mode === 'whole' || waitingHalf ? copy.addPizza.filling : copy.addPizza.first"
        :for-half="mode === 'halves' && !waitingHalf"
        :whole-only="!!waitingHalf"
        :busy="busy"
      />
      <FillingPicker
        v-if="mode === 'halves' && !waitingHalf"
        v-model="second"
        :label="copy.addPizza.second"
        for-half
        :busy="busy"
      />
    </div>
    <template #footer>
      <UiButton
        block
        :disabled="
          saving || first === null || (mode === 'halves' && !waitingHalf && second === null)
        "
        @click="submit"
      >
        {{ copy.addPizza.submit }}
      </UiButton>
    </template>
  </UiSheet>
</template>

<style scoped>
.add-pizza {
  display: grid;
  gap: var(--space-4);
}

.add-pizza__notice {
  display: grid;
  gap: var(--space-2);
  justify-items: start;
  padding: var(--space-3);
  border: 2px dashed var(--c-ink-soft);
  border-radius: var(--radius-m);
  background: var(--c-paper);
}
</style>
