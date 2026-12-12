<script setup lang="ts">
withDefaults(
  defineProps<{
    tone?: 'neutral' | 'accent' | 'ok' | 'danger' | 'me' | 'muted'
  }>(),
  { tone: 'neutral' },
)
</script>

<template>
  <span class="ui-sticker" :class="`ui-sticker--${tone}`"><slot /></span>
</template>

<style scoped>
/* A status label stuck into the notebook, slightly askew. */
.ui-sticker {
  display: inline-flex;
  align-items: center;
  gap: var(--space-1);
  padding: 2px var(--space-2);
  border: 2px solid var(--c-ink);
  border-radius: var(--radius-s);
  font-size: var(--text-s);
  font-weight: 800;
  line-height: 1.3;
  white-space: nowrap;
  color: var(--c-ink);
  background: var(--c-surface);
  transform: rotate(-1.5deg);
}

.ui-sticker--accent {
  background: var(--c-accent);
}

.ui-sticker--ok {
  background: var(--c-ok);
}

.ui-sticker--danger {
  background: var(--c-danger);
}

.ui-sticker--me {
  background: var(--c-me);
}

.ui-sticker--muted {
  border-style: dashed;
  color: var(--c-ink-soft);
  background: var(--c-paper);
}
</style>
