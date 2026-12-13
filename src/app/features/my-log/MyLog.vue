<script setup lang="ts">
import { computed } from 'vue'

import { useCollectionStore } from '@/app/entities/collection/model'
import { usePeopleStore } from '@/app/entities/person/model'
import { useSessionStore } from '@/app/entities/session/model'
import { copy } from '@/app/shared/copy'
import { personalLog } from './lib'

/** «Мой лог»: only events that touched me, with the reason of every change of my money. */
const collection = useCollectionStore()
const people = usePeopleStore()
const session = useSessionStore()

const entries = computed(() =>
  personalLog(
    collection.events,
    session.personId,
    people.byId,
    new Map((collection.state?.pizzas ?? []).map((pizza) => [pizza.id, pizza.number])),
    new Set(
      (collection.state?.pizzas ?? [])
        .filter((pizza) => pizza.slices.includes(session.personId))
        .map((pizza) => pizza.id),
    ),
  ),
)
</script>

<template>
  <section class="my-log">
    <h3 class="my-log__title">{{ copy.log.title }}</h3>
    <p v-if="entries.length === 0" class="my-log__empty">{{ copy.log.empty }}</p>
    <TransitionGroup v-else tag="ol" name="my-log" class="my-log__list">
      <li v-for="entry in entries" :key="entry.seq" class="my-log__entry">
        <span class="my-log__emoji" aria-hidden="true">{{ entry.emoji }}</span>
        <span class="my-log__text">
          <span class="my-log__head">{{ entry.title }}</span>
          <span v-for="line in entry.lines" :key="line" class="my-log__line">{{ line }}</span>
        </span>
      </li>
    </TransitionGroup>
  </section>
</template>

<style scoped>
.my-log {
  display: grid;
  gap: var(--space-2);
}

.my-log__title {
  font-size: var(--text-m);
}

.my-log__empty {
  color: var(--c-ink-soft);
}

.my-log__list {
  display: grid;
  gap: var(--space-2);
  margin: 0;
  padding: 0;
  list-style: none;
}

.my-log__entry {
  display: flex;
  gap: var(--space-2);
  font-size: var(--text-s);
}

.my-log__text {
  display: grid;
  min-width: 0;
}

.my-log__head {
  font-weight: 700;
}

.my-log__line {
  color: var(--c-ink-soft);
}

.my-log-enter-active {
  transition:
    transform var(--dur-slow) var(--ease-spring),
    opacity var(--dur-base) var(--ease-out);
}

.my-log-enter-from {
  opacity: 0;
  transform: translateY(-6px);
}

@media (prefers-reduced-motion: reduce) {
  .my-log-enter-from {
    transform: none;
  }
}
</style>
