<script setup lang="ts">
import { nextTick, onBeforeUnmount, ref, useId, watch } from 'vue'

import { copy } from '@/app/shared/copy'

/**
 * A bottom sheet on phones and tablets, a centered dialog from 1024 px.
 * Esc and the backdrop close it; focus returns to whatever opened it.
 * `appear="fade"` — no slide: something else flies into it (the big pizza out of its card).
 */
withDefaults(defineProps<{ title: string; appear?: 'slide' | 'fade' }>(), { appear: 'slide' })
const open = defineModel<boolean>('open', { required: true })

const titleId = useId()
const panel = ref<HTMLElement>()
let opener: HTMLElement | null = null

const lockPage = (locked: boolean) =>
  document.documentElement.classList.toggle('is-sheet-open', locked)

watch(open, async (isOpen) => {
  if (isOpen) {
    opener = document.activeElement instanceof HTMLElement ? document.activeElement : null
    lockPage(true)
    await nextTick()
    panel.value?.focus()
  } else {
    lockPage(false)
    opener?.focus()
  }
})

onBeforeUnmount(() => lockPage(false))

function onKeydown(event: KeyboardEvent): void {
  if (event.key === 'Escape') open.value = false
}
</script>

<template>
  <Teleport to="body">
    <Transition name="ui-sheet" :duration="320">
      <div
        v-if="open"
        class="ui-sheet"
        :class="{ 'ui-sheet--fade': appear === 'fade' }"
        @keydown="onKeydown"
      >
        <div class="ui-sheet__backdrop" @click="open = false" />
        <section
          ref="panel"
          class="ui-sheet__panel"
          role="dialog"
          aria-modal="true"
          :aria-labelledby="titleId"
          tabindex="-1"
        >
          <header class="ui-sheet__header">
            <h2 :id="titleId" class="ui-sheet__title">{{ title }}</h2>
            <button
              class="ui-sheet__close"
              type="button"
              :aria-label="copy.common.close"
              @click="open = false"
            >
              ✕
            </button>
          </header>
          <div class="ui-sheet__body"><slot /></div>
          <footer v-if="$slots.footer" class="ui-sheet__footer"><slot name="footer" /></footer>
        </section>
      </div>
    </Transition>
  </Teleport>
</template>

<style scoped>
.ui-sheet {
  position: fixed;
  inset: 0;
  z-index: var(--z-sheet);
  display: flex;
  align-items: flex-end;
  justify-content: center;
}

.ui-sheet__backdrop {
  position: absolute;
  inset: 0;
  background: var(--c-overlay);
}

.ui-sheet__panel {
  position: relative;
  display: flex;
  flex-direction: column;
  width: 100%;
  max-height: 90vh;
  max-height: 90dvh;
  padding-bottom: env(safe-area-inset-bottom);
  border-radius: var(--radius-l) var(--radius-l) 0 0;
  background: var(--c-paper);
  box-shadow: var(--shadow-sheet);
  outline: none;
}

.ui-sheet__header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-3);
  padding: var(--space-4) var(--space-4) var(--space-3);
}

.ui-sheet__title {
  font-size: var(--text-l);
}

.ui-sheet__close {
  display: grid;
  flex: none;
  width: 44px;
  height: 44px;
  place-items: center;
  border: none;
  border-radius: 50%;
  font-size: 18px;
  background: transparent;
  transition: transform var(--dur-fast) var(--ease-out);
}

.ui-sheet__close:active {
  transform: scale(0.92);
}

.ui-sheet__body {
  overflow-y: auto;
  overscroll-behavior: contain;
  padding: 0 var(--space-4) var(--space-4);
}

.ui-sheet__footer {
  padding: var(--space-3) var(--space-4) var(--space-4);
  border-top: 2px dashed var(--c-line);
}

.ui-sheet-enter-active .ui-sheet__backdrop,
.ui-sheet-leave-active .ui-sheet__backdrop {
  transition: opacity var(--dur-slow) var(--ease-out);
}

.ui-sheet-enter-from .ui-sheet__backdrop,
.ui-sheet-leave-to .ui-sheet__backdrop {
  opacity: 0;
}

.ui-sheet-enter-active .ui-sheet__panel,
.ui-sheet-leave-active .ui-sheet__panel {
  transition:
    transform var(--dur-slow) var(--ease-out),
    opacity var(--dur-slow) var(--ease-out);
}

.ui-sheet-enter-from .ui-sheet__panel,
.ui-sheet-leave-to .ui-sheet__panel {
  transform: translateY(100%);
}

.ui-sheet--fade.ui-sheet-enter-from .ui-sheet__panel,
.ui-sheet--fade.ui-sheet-leave-to .ui-sheet__panel {
  transform: none;
  opacity: 0;
}

@media (min-width: 1024px) {
  .ui-sheet {
    align-items: center;
    padding: var(--space-6);
  }

  .ui-sheet__panel {
    width: min(560px, 100%);
    max-height: 85vh;
    border-radius: var(--radius-l);
  }

  .ui-sheet-enter-from .ui-sheet__panel,
  .ui-sheet-leave-to .ui-sheet__panel {
    transform: translateY(16px) scale(0.98);
    opacity: 0;
  }

  .ui-sheet--fade.ui-sheet-enter-from .ui-sheet__panel,
  .ui-sheet--fade.ui-sheet-leave-to .ui-sheet__panel {
    transform: none;
  }
}

@media (hover: hover) and (pointer: fine) {
  .ui-sheet__close:hover {
    transform: rotate(90deg);
  }
}

@media (prefers-reduced-motion: reduce) {
  .ui-sheet-enter-from .ui-sheet__panel,
  .ui-sheet-leave-to .ui-sheet__panel {
    transform: none;
    opacity: 0;
  }
}
</style>
