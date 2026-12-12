<script setup lang="ts">
import { computed, ref } from 'vue'

import { usePeopleStore } from '@/app/entities/person/model'
import { useSessionStore } from '@/app/entities/session/model'
import { copy } from '@/app/shared/copy'
import UiAvatar from '@/app/shared/ui/UiAvatar.vue'
import PeopleSheet from './PeopleSheet.vue'

/** «Я — Аня ▾» in the header: README wants the switcher right on screen. */
const people = usePeopleStore()
const session = useSessionStore()
const me = computed(() => people.byId.get(session.personId))
const open = ref(false)
</script>

<template>
  <button
    type="button"
    class="me-button"
    :aria-label="`${copy.me.label} ${me?.name ?? ''}`"
    @click="open = true"
  >
    <span class="me-button__label">{{ copy.me.label }}</span>
    <UiAvatar v-if="me" :emoji="me.emoji" :person-id="me.id" :label="me.name" size="s" me />
    <span class="me-button__name">{{ me?.name }}</span>
    <span class="me-button__chevron" aria-hidden="true">▾</span>
  </button>
  <PeopleSheet v-model:open="open" />
</template>

<style scoped>
.me-button {
  position: relative;
  display: inline-flex;
  align-items: center;
  gap: var(--space-2);
  min-height: 44px;
  padding: 0 var(--space-3) 0 var(--space-2);
  border: 2px solid var(--c-ink);
  border-radius: var(--radius-pill);
  font-weight: 800;
  background: var(--c-surface);
  transition: transform var(--dur-fast) var(--ease-out);
}

.me-button::after {
  content: '';
  position: absolute;
  inset: -2px;
  border-radius: inherit;
  box-shadow: var(--shadow-lift);
  opacity: 0;
  transition: opacity var(--dur-base) var(--ease-out);
  pointer-events: none;
}

.me-button:active {
  transform: scale(0.97);
}

.me-button__label {
  padding-left: var(--space-1);
  color: var(--c-ink-soft);
}

.me-button__name {
  max-width: 9em;
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
}

.me-button__chevron {
  font-size: 12px;
}

@media (max-width: 420px) {
  .me-button__label {
    display: none;
  }
}

@media (hover: hover) and (pointer: fine) {
  .me-button:hover::after {
    opacity: 1;
  }
}
</style>
