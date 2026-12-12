<script setup lang="ts">
withDefaults(
  defineProps<{
    variant?: 'primary' | 'secondary' | 'ghost' | 'danger'
    size?: 'm' | 's'
    block?: boolean
    type?: 'button' | 'submit'
    disabled?: boolean
  }>(),
  { variant: 'primary', size: 'm', block: false, type: 'button', disabled: false },
)
</script>

<template>
  <button
    :type="type"
    class="ui-button"
    :class="[`ui-button--${variant}`, `ui-button--${size}`, { 'ui-button--block': block }]"
    :disabled="disabled"
  >
    <slot />
  </button>
</template>

<style scoped>
.ui-button {
  position: relative;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: var(--space-2);
  min-height: 44px;
  padding: 0 var(--space-5);
  border: 2px solid var(--c-ink);
  border-radius: var(--radius-pill);
  font-weight: 800;
  color: var(--c-ink);
  background: var(--c-surface);
  transition: transform var(--dur-fast) var(--ease-out);
  user-select: none;
  touch-action: manipulation;
}

/* The hover shadow is pre-rendered and only fades in: no box-shadow animation. */
.ui-button::after {
  content: '';
  position: absolute;
  inset: -2px;
  border-radius: inherit;
  box-shadow: var(--shadow-lift);
  opacity: 0;
  transition: opacity var(--dur-base) var(--ease-out);
  pointer-events: none;
}

.ui-button--primary {
  background: var(--c-accent);
}

.ui-button--ghost {
  border-color: transparent;
  background: transparent;
}

.ui-button--danger {
  background: var(--c-danger);
}

.ui-button--s {
  min-height: 36px;
  padding: 0 var(--space-4);
  font-size: var(--text-s);
}

/* A small button still has a 44 px hit area. */
.ui-button--s::before {
  content: '';
  position: absolute;
  inset: -6px -2px;
}

.ui-button--block {
  width: 100%;
}

.ui-button:active:not(:disabled) {
  transform: scale(0.97);
}

.ui-button:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}

@media (hover: hover) and (pointer: fine) {
  .ui-button:hover:not(:disabled) {
    transform: translateY(-1px);
  }

  .ui-button:hover:not(:disabled)::after {
    opacity: 1;
  }

  .ui-button:active:not(:disabled) {
    transform: scale(0.97);
  }
}
</style>
