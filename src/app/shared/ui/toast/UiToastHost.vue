<script setup lang="ts">
import { copy } from '@/app/shared/copy'
import { useToastStore } from './model'

const store = useToastStore()
</script>

<template>
  <div class="ui-toasts" aria-live="polite">
    <TransitionGroup name="ui-toast">
      <div
        v-for="toast in store.toasts"
        :key="toast.id"
        class="ui-toast"
        :class="`ui-toast--${toast.tone}`"
      >
        <span v-if="toast.emoji" class="ui-toast__emoji" aria-hidden="true">{{ toast.emoji }}</span>
        <span class="ui-toast__text">{{ toast.text }}</span>
        <button
          class="ui-toast__close"
          type="button"
          :aria-label="copy.common.close"
          @click="store.dismiss(toast.id)"
        >
          ✕
        </button>
      </div>
    </TransitionGroup>
  </div>
</template>

<style scoped>
.ui-toasts {
  position: fixed;
  top: calc(var(--header-h) + var(--space-2) + env(safe-area-inset-top));
  right: var(--space-3);
  left: var(--space-3);
  z-index: var(--z-toast);
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--space-2);
  pointer-events: none;
}

.ui-toast {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  width: min(420px, 100%);
  padding: var(--space-2) var(--space-2) var(--space-2) var(--space-4);
  border: 2px solid var(--c-ink);
  border-radius: var(--radius-m);
  background: var(--c-surface);
  box-shadow: var(--shadow-lift);
  pointer-events: auto;
}

.ui-toast--ok {
  background: var(--c-ok);
}

.ui-toast--danger {
  background: var(--c-danger);
}

.ui-toast--me {
  background: var(--c-me);
}

.ui-toast__emoji {
  font-size: 22px;
}

.ui-toast__text {
  flex: 1;
  min-width: 0;
  font-weight: 700;
}

.ui-toast__close {
  display: grid;
  flex: none;
  width: 44px;
  height: 44px;
  place-items: center;
  border: none;
  background: transparent;
}

.ui-toast-enter-active,
.ui-toast-leave-active,
.ui-toast-move {
  transition:
    transform var(--dur-slow) var(--ease-spring),
    opacity var(--dur-base) var(--ease-out);
}

.ui-toast-enter-from {
  opacity: 0;
  transform: translateY(-12px) scale(0.96);
}

.ui-toast-leave-to {
  opacity: 0;
  transform: scale(0.96);
}

@media (min-width: 1024px) {
  .ui-toasts {
    left: auto;
    align-items: flex-end;
  }
}

@media (prefers-reduced-motion: reduce) {
  .ui-toast-enter-from,
  .ui-toast-leave-to {
    transform: none;
  }
}
</style>
