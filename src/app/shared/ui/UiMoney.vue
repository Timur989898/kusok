<script setup lang="ts">
import { computed, ref, watch } from 'vue'

import type { Fraction } from '@/domain'
import { formatKopecks, formatRubles } from '@/app/shared/lib/format'
import { bump } from '@/app/shared/motion'

/** A sum: exact with kopecks for breakdown lines, whole rubles for totals. Bumps when it changes. */
const props = defineProps<{ rubles?: number; exact?: Fraction }>()

const text = computed(() =>
  props.exact ? formatKopecks(props.exact) : formatRubles(props.rubles ?? 0),
)
const element = ref<HTMLElement>()

watch(text, () => {
  if (element.value) bump(element.value)
})
</script>

<template>
  <span ref="element" class="ui-money">{{ text }}</span>
</template>

<style scoped>
.ui-money {
  display: inline-block;
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}
</style>
