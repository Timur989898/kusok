<script setup lang="ts">
import { RouterLink, type RouteLocationRaw } from 'vue-router'

import MeButton from '@/app/features/switch-person/MeButton.vue'
import { copy } from '@/app/shared/copy'

/** The page header: back, title, page-specific details below, «Я —» always on the right. */
defineProps<{ title: string; back?: RouteLocationRaw }>()
</script>

<template>
  <header class="app-header">
    <div class="app-header__row">
      <RouterLink v-if="back" :to="back" class="app-header__back" :aria-label="copy.common.back"
        >←</RouterLink
      >
      <h1 class="app-header__title">{{ title }}</h1>
      <MeButton />
    </div>
    <div v-if="$slots.default" class="app-header__details"><slot /></div>
  </header>
</template>

<style scoped>
.app-header {
  position: sticky;
  top: 0;
  z-index: var(--z-panel);
  padding: calc(var(--space-2) + env(safe-area-inset-top)) var(--space-4) var(--space-2);
  border-bottom: 2px solid var(--c-ink);
  background: var(--c-paper);
}

.app-header__row {
  display: flex;
  align-items: center;
  gap: var(--space-3);
  max-width: var(--content-max);
  margin: 0 auto;
}

.app-header__back {
  display: grid;
  flex: none;
  width: 44px;
  height: 44px;
  place-items: center;
  border-radius: 50%;
  font-size: 22px;
  font-weight: 800;
  color: var(--c-ink);
  text-decoration: none;
  transition: transform var(--dur-fast) var(--ease-out);
}

.app-header__back:active {
  transform: scale(0.9);
}

.app-header__title {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  font-size: var(--text-l);
  white-space: nowrap;
  text-overflow: ellipsis;
}

.app-header__details {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-2) var(--space-4);
  max-width: var(--content-max);
  margin: var(--space-1) auto 0;
  font-size: var(--text-s);
}

@media (hover: hover) and (pointer: fine) {
  .app-header__back:hover {
    transform: translateX(-2px);
  }
}
</style>
