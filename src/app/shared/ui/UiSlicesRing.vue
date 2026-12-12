<script setup lang="ts">
import { slicePath } from '@/app/shared/lib/geometry'

/**
 * «4/8» as eight slice segments. The minimum (6) is marked; filling only fades segments in,
 * so it stays on transform/opacity.
 */
const props = withDefaults(defineProps<{ taken: number; total?: number; min?: number }>(), {
  total: 8,
  min: 6,
})

const OUTER = 20
const INNER = 13
const segments = Array.from({ length: props.total }, (_, index) =>
  slicePath(index, props.total, OUTER, INNER, 8),
)
</script>

<template>
  <span
    class="ui-slices-ring"
    :class="{ 'ui-slices-ring--filled': taken >= min }"
    role="img"
    :aria-label="`${taken} из ${total}`"
  >
    <svg :viewBox="`0 0 ${OUTER * 2} ${OUTER * 2}`" aria-hidden="true">
      <path
        v-for="(d, index) in segments"
        :key="`base-${index}`"
        :d="d"
        class="ui-slices-ring__base"
        :class="{ 'ui-slices-ring__base--needed': index < min }"
      />
      <path
        v-for="(d, index) in segments"
        :key="`fill-${index}`"
        :d="d"
        class="ui-slices-ring__fill"
        :class="{ 'ui-slices-ring__fill--on': index < taken }"
      />
    </svg>
    <span class="ui-slices-ring__count">{{ taken }}</span>
  </span>
</template>

<style scoped>
.ui-slices-ring {
  position: relative;
  display: inline-grid;
  width: 40px;
  height: 40px;
  place-items: center;
}

.ui-slices-ring svg {
  position: absolute;
  inset: 0;
}

.ui-slices-ring__base {
  fill: var(--c-surface);
  stroke: var(--c-line);
  stroke-width: 1;
}

/* The first six segments are the minimum to order. */
.ui-slices-ring__base--needed {
  stroke: var(--c-ink-soft);
}

.ui-slices-ring__fill {
  fill: var(--c-accent);
  opacity: 0;
  transition: opacity var(--dur-base) var(--ease-out);
}

.ui-slices-ring__fill--on {
  opacity: 1;
}

.ui-slices-ring--filled .ui-slices-ring__fill {
  fill: var(--c-ok);
}

.ui-slices-ring__count {
  font-size: var(--text-s);
  font-weight: 800;
  font-variant-numeric: tabular-nums;
}
</style>
