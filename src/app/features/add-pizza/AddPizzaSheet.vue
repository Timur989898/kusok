<script setup lang="ts">
import { ref, watch } from 'vue'

import type { MenuItemId } from '@/domain'
import { useBoard } from '@/app/features/board/useBoard'
import FillingPicker from '@/app/features/pick-filling/FillingPicker.vue'
import { useCollectionStore } from '@/app/entities/collection/model'
import { copy, errorText } from '@/app/shared/copy'
import UiButton from '@/app/shared/ui/UiButton.vue'
import UiSegmented from '@/app/shared/ui/UiSegmented.vue'
import UiSheet from '@/app/shared/ui/UiSheet.vue'
import { useToastStore } from '@/app/shared/ui/toast/model'

/** A new pizza: whole or two halves. Rule errors point to the pizza to use instead. */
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
  const b = mode.value === 'whole' ? first.value : second.value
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
      <UiSegmented v-model="mode" :options="modes" :label="copy.addPizza.title" />
      <FillingPicker
        v-model="first"
        :label="mode === 'whole' ? copy.addPizza.filling : copy.addPizza.first"
        :for-half="mode === 'halves'"
      />
      <FillingPicker
        v-if="mode === 'halves'"
        v-model="second"
        :label="copy.addPizza.second"
        for-half
      />
    </div>
    <template #footer>
      <UiButton
        block
        :disabled="saving || first === null || (mode === 'halves' && second === null)"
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
</style>
