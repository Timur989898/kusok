<script setup lang="ts">
import { computed, watch } from 'vue'

import type { Timestamp } from '@/domain'
import { copy } from '@/app/shared/copy'
import { formatRemaining } from '@/app/shared/lib/format'
import { useNow } from '@/app/shared/lib/now'

/**
 * «До звонка 42:10». Ticks on its own every second, so nothing around it re-renders.
 * Emits `due` once the collection's clock reaches the deadline.
 */
const props = defineProps<{ deadlineAt: Timestamp; clockOffset: number }>()
const emit = defineEmits<{ due: [] }>()

const now = useNow(1000)
const remaining = computed(() => props.deadlineAt - (now.value + props.clockOffset))
const urgent = computed(() => remaining.value > 0 && remaining.value <= 5 * 60_000)

watch(
  () => remaining.value <= 0,
  (isDue) => {
    if (isDue) emit('due')
  },
  { immediate: true },
)
</script>

<template>
  <span class="ui-countdown" :class="{ 'ui-countdown--urgent': urgent }" role="timer">
    <template v-if="remaining > 0">
      <span class="ui-countdown__label">{{ copy.countdown.label }}</span>
      <strong class="ui-countdown__time">{{ formatRemaining(remaining) }}</strong>
    </template>
    <strong v-else>{{ copy.countdown.over }}</strong>
  </span>
</template>

<style scoped>
.ui-countdown {
  display: inline-flex;
  align-items: baseline;
  gap: var(--space-1);
  white-space: nowrap;
}

.ui-countdown__label {
  color: var(--c-ink-soft);
}

.ui-countdown__time {
  font-variant-numeric: tabular-nums;
}

.ui-countdown--urgent .ui-countdown__time {
  padding: 0 var(--space-1);
  border-radius: var(--radius-s);
  background: var(--c-me);
}
</style>
