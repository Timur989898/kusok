<script setup lang="ts">
import { computed } from 'vue'

import { personTone } from '@/app/shared/lib/format'

const props = withDefaults(
  defineProps<{
    emoji: string
    personId: string
    /** Name for screen readers. */
    label: string
    size?: 's' | 'm' | 'l'
    /** Marks «это я». */
    me?: boolean
  }>(),
  { size: 'm', me: false },
)

const background = computed(() => `var(--c-person-${personTone(props.personId)})`)
</script>

<template>
  <span
    class="ui-avatar"
    :class="[`ui-avatar--${size}`, { 'ui-avatar--me': me }]"
    :style="{ background }"
    role="img"
    :aria-label="label"
    >{{ emoji }}</span
  >
</template>

<style scoped>
.ui-avatar {
  display: inline-grid;
  flex: none;
  place-items: center;
  border: 2px solid var(--c-ink);
  border-radius: 50%;
  line-height: 1;
}

.ui-avatar--s {
  width: 28px;
  height: 28px;
  font-size: 15px;
}

.ui-avatar--m {
  width: 40px;
  height: 40px;
  font-size: 22px;
}

.ui-avatar--l {
  width: 56px;
  height: 56px;
  font-size: 30px;
}

.ui-avatar--me {
  outline: 3px solid var(--c-me);
  outline-offset: 1px;
}
</style>
