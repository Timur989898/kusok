<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { RouterLink } from 'vue-router'

import { isMember } from '@/app/entities/collection/lib'
import { useCollectionsStore } from '@/app/entities/collection/model'
import CollectionCard from '@/app/entities/collection/ui/CollectionCard.vue'
import { useSessionStore } from '@/app/entities/session/model'
import { useDemo } from '@/app/features/demo/useDemo'
import { copy } from '@/app/shared/copy'
import { holdPlace } from '@/app/shared/motion'
import UiButton from '@/app/shared/ui/UiButton.vue'
import UiSegmented from '@/app/shared/ui/UiSegmented.vue'
import AppHeader from '@/app/widgets/app-header/AppHeader.vue'

const collections = useCollectionsStore()
const session = useSessionStore()
const demo = useDemo()

type Tab = 'all' | 'mine'
const tab = ref<Tab>('all')
const tabs = [
  { value: 'all' as const, label: copy.collections.tabs.all },
  { value: 'mine' as const, label: copy.collections.tabs.mine },
]

const visible = computed(() =>
  tab.value === 'mine'
    ? collections.states.filter((state) => isMember(state, session.personId))
    : collections.states,
)

onMounted(() => void collections.load())
</script>

<template>
  <AppHeader :title="copy.pages.collections.title" />
  <main class="page collections">
    <UiSegmented v-model="tab" :options="tabs" :label="copy.pages.collections.title" />

    <TransitionGroup
      v-if="visible.length > 0"
      tag="ul"
      name="collections"
      class="collections__list"
      @before-leave="holdPlace"
    >
      <li v-for="state in visible" :key="state.collection.id">
        <CollectionCard :state="state" />
      </li>
    </TransitionGroup>

    <section v-else-if="collections.loaded" class="collections__empty">
      <p class="collections__empty-title">
        {{ tab === 'mine' ? copy.collections.emptyMine : copy.collections.empty }}
      </p>
      <p class="collections__empty-hint">{{ copy.collections.emptyHint }}</p>
      <UiButton
        v-if="tab === 'all'"
        variant="secondary"
        :disabled="demo.busy.value"
        @click="demo.start()"
      >
        {{ copy.collections.demo }}
      </UiButton>
    </section>

    <RouterLink :to="{ name: 'new-collection' }" class="collections__create">
      {{ copy.collections.create }}
    </RouterLink>
  </main>
</template>

<style scoped>
/* minmax(0, …): a long title must shrink with an ellipsis, not stretch the page past the screen. */
.collections {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: var(--space-4);
  align-content: start;
  padding-bottom: calc(96px + env(safe-area-inset-bottom));
}

.collections__list {
  position: relative;
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: var(--space-3);
  margin: 0;
  padding: 0;
  list-style: none;
}

.collections__empty {
  display: grid;
  gap: var(--space-2);
  justify-items: center;
  padding: var(--space-7) var(--space-4);
  text-align: center;
}

.collections__empty-title {
  font-size: var(--text-xl);
  font-weight: 800;
}

.collections__empty-hint {
  color: var(--c-ink-soft);
}

.collections__create {
  position: fixed;
  right: var(--space-4);
  bottom: calc(var(--space-4) + env(safe-area-inset-bottom));
  z-index: var(--z-panel);
  display: inline-flex;
  align-items: center;
  min-height: 52px;
  padding: 0 var(--space-5);
  border: 2px solid var(--c-ink);
  border-radius: var(--radius-pill);
  font-weight: 800;
  color: var(--c-ink);
  text-decoration: none;
  background: var(--c-accent);
  box-shadow: var(--shadow-soft);
  transition: transform var(--dur-fast) var(--ease-out);
}

.collections__create:active {
  transform: scale(0.96);
}

.collections-enter-active,
.collections-leave-active,
.collections-move {
  transition:
    transform var(--dur-slow) var(--ease-out),
    opacity var(--dur-base) var(--ease-out);
}

.collections-enter-from,
.collections-leave-to {
  opacity: 0;
  transform: translateY(8px);
}

@media (min-width: 768px) {
  .collections__list {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (min-width: 1200px) {
  .collections__list {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
}

@media (hover: hover) and (pointer: fine) {
  .collections__create:hover {
    transform: translateY(-2px);
  }
}

@media (prefers-reduced-motion: reduce) {
  .collections-enter-from,
  .collections-leave-to {
    transform: none;
  }
}
</style>
