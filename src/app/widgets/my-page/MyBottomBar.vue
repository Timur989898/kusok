<script setup lang="ts">
import { onBeforeUnmount, onMounted } from 'vue'

import CartBar from './CartBar.vue'

/** Phones and tablets: my cart and my cap always at hand; the rest opens as a sheet. */
const emit = defineEmits<{ open: []; confirm: [] }>()

// The testing panel button sits above the bar.
const BAR_HEIGHT = '76px'
onMounted(() => document.documentElement.style.setProperty('--bottom-bar-h', BAR_HEIGHT))
onBeforeUnmount(() => document.documentElement.style.removeProperty('--bottom-bar-h'))
</script>

<template>
  <div class="bottom-bar">
    <CartBar @open="emit('open')" @confirm="emit('confirm')" />
  </div>
</template>

<style scoped>
.bottom-bar {
  position: fixed;
  right: 0;
  bottom: 0;
  left: 0;
  z-index: var(--z-panel);
  padding: var(--space-3) var(--space-4) calc(var(--space-3) + env(safe-area-inset-bottom));
  border-top: 2px solid var(--c-ink);
  background: var(--c-paper);
}
</style>
