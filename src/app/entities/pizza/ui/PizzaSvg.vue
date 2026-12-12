<script setup lang="ts">
import { computed, useId } from 'vue'

import type { Person, PizzaWithSlices } from '@/domain'
import type { SliceLook } from '@/app/entities/pizza/lib'
import { copy } from '@/app/shared/copy'
import { personTone } from '@/app/shared/lib/format'
import { slicePath } from '@/app/shared/lib/geometry'
import { shake } from '@/app/shared/motion'

/**
 * A pizza of 8 wedges drawn in SVG. Each look has a color AND a shape or pattern (CLAUDE.md):
 * cart — dashed and lifted, mine — solid with my emoji, taken — the owner's emoji,
 * conflict — red stripes, orphan — gray hatching.
 */
const props = withDefaults(
  defineProps<{
    pizza: PizzaWithSlices
    looks: readonly SliceLook[]
    owners: readonly (Person | undefined)[]
    interactive?: boolean
  }>(),
  { interactive: false },
)
const emit = defineEmits<{ toggle: [index: number] }>()

const R = 94
const C = 100
const uid = useId()
const LOOK_NAME: Record<SliceLook, string> = {
  free: copy.status.slice.free,
  cart: copy.cart.title,
  mine: copy.status.slice.taken,
  taken: copy.status.slice.taken,
  conflict: copy.cart.conflict,
  orphan: copy.status.slice.orphan,
  dropped: copy.status.slice.dropped,
}

const wedges = computed(() =>
  props.pizza.slices.map((_, index) => {
    const middle = ((index + 0.5) * 45 * Math.PI) / 180
    const look = props.looks[index] ?? 'free'
    const owner = props.owners[index]
    const half = index < 4 ? 0 : 1
    return {
      index,
      look,
      owner,
      d: slicePath(index, 8, R, 0, 1.5),
      emojiX: C + R * 0.6 * Math.sin(middle),
      emojiY: C - R * 0.6 * Math.cos(middle),
      liftX: 6 * Math.sin(middle),
      liftY: -6 * Math.cos(middle),
      fill: fillOf(look, owner, props.pizza.halves[half]),
      label: copy.board.slice(index, LOOK_NAME[look], owner?.name),
      clickable: props.interactive && (look === 'free' || look === 'cart' || look === 'conflict'),
    }
  }),
)

function fillOf(look: SliceLook, owner: Person | undefined, filling: string): string {
  switch (look) {
    case 'cart':
    case 'mine':
      return 'var(--c-me)'
    case 'taken':
      return owner ? `var(--c-person-${personTone(owner.id)})` : 'var(--c-surface)'
    case 'conflict':
      return `url(#${uid}-conflict)`
    case 'orphan':
      return `url(#${uid}-orphan)`
    default:
      return `var(--c-filling-${filling})`
  }
}

const halvesDiffer = computed(() => props.pizza.halves[0] !== props.pizza.halves[1])
const dropped = computed(
  () => props.looks.length > 0 && props.looks.every((look) => look === 'dropped'),
)

function onActivate(event: Event, index: number, clickable: boolean): void {
  if (!props.interactive) return
  if (!clickable && event.currentTarget instanceof Element) shake(event.currentTarget)
  emit('toggle', index)
}
</script>

<template>
  <svg
    class="pizza-svg"
    :class="{ 'pizza-svg--dropped': dropped, 'pizza-svg--interactive': interactive }"
    viewBox="0 0 200 200"
    :role="interactive ? 'group' : 'img'"
    :aria-label="copy.board.pizza(pizza.number)"
  >
    <defs>
      <pattern
        :id="`${uid}-conflict`"
        width="10"
        height="10"
        patternUnits="userSpaceOnUse"
        patternTransform="rotate(45)"
      >
        <rect width="10" height="10" fill="var(--c-danger)" />
        <rect width="4" height="10" fill="var(--c-surface)" opacity="0.55" />
      </pattern>
      <pattern
        :id="`${uid}-orphan`"
        width="8"
        height="8"
        patternUnits="userSpaceOnUse"
        patternTransform="rotate(-45)"
      >
        <rect width="8" height="8" fill="var(--c-orphan)" />
        <rect width="3" height="8" fill="var(--c-surface)" opacity="0.6" />
      </pattern>
    </defs>
    <circle class="pizza-svg__crust" :cx="C" :cy="C" :r="R + 4" />
    <g
      v-for="wedge in wedges"
      :key="wedge.index"
      class="pizza-svg__slice"
      :class="[
        `pizza-svg__slice--${wedge.look}`,
        { 'pizza-svg__slice--clickable': wedge.clickable },
      ]"
      :style="{ '--lift-x': `${wedge.liftX}px`, '--lift-y': `${wedge.liftY}px` }"
      :role="interactive ? 'button' : undefined"
      :tabindex="interactive ? 0 : undefined"
      :aria-label="wedge.label"
      :aria-pressed="interactive ? wedge.look === 'cart' : undefined"
      @click="onActivate($event, wedge.index, wedge.clickable)"
      @keydown.enter.prevent="onActivate($event, wedge.index, wedge.clickable)"
      @keydown.space.prevent="onActivate($event, wedge.index, wedge.clickable)"
    >
      <title>{{ wedge.label }}</title>
      <path :d="wedge.d" class="pizza-svg__wedge" :style="{ fill: wedge.fill }" />
      <text
        v-if="wedge.owner && (wedge.look === 'mine' || wedge.look === 'taken')"
        :x="wedge.emojiX"
        :y="wedge.emojiY"
        class="pizza-svg__emoji"
        text-anchor="middle"
        dominant-baseline="central"
      >
        {{ wedge.owner.emoji }}
      </text>
    </g>
    <line
      v-if="halvesDiffer"
      class="pizza-svg__divider"
      :x1="C"
      :y1="C - R - 4"
      :x2="C"
      :y2="C + R + 4"
    />
  </svg>
</template>

<style scoped>
.pizza-svg {
  display: block;
  width: 100%;
  height: auto;
  overflow: visible;
  transition: opacity var(--dur-base) var(--ease-out);
}

.pizza-svg--dropped {
  opacity: 0.4;
}

.pizza-svg__crust {
  fill: #f2c48d;
  stroke: var(--c-ink);
  stroke-width: 2;
}

.pizza-svg__wedge {
  stroke: var(--c-ink);
  stroke-width: 1.5;
}

.pizza-svg__slice {
  outline: none;
  transition: transform var(--dur-fast) var(--ease-spring);
}

.pizza-svg--interactive .pizza-svg__slice {
  cursor: pointer;
}

.pizza-svg__slice--cart {
  transform: translate(var(--lift-x), var(--lift-y));
}

.pizza-svg__slice--cart .pizza-svg__wedge {
  stroke-dasharray: 5 3;
  stroke-width: 2.5;
}

.pizza-svg__slice--mine .pizza-svg__wedge {
  stroke-width: 3;
}

.pizza-svg__slice--conflict {
  transform: translate(var(--lift-x), var(--lift-y));
}

.pizza-svg__slice:focus-visible .pizza-svg__wedge {
  stroke: var(--c-focus);
  stroke-width: 4;
}

.pizza-svg__emoji {
  font-size: 26px;
  pointer-events: none;
  user-select: none;
}

.pizza-svg__divider {
  stroke: var(--c-ink);
  stroke-width: 3;
  stroke-dasharray: 6 4;
  pointer-events: none;
}

@media (hover: hover) and (pointer: fine) {
  .pizza-svg__slice--clickable:hover {
    transform: translate(calc(var(--lift-x) * 0.5), calc(var(--lift-y) * 0.5));
  }

  .pizza-svg__slice--cart.pizza-svg__slice--clickable:hover,
  .pizza-svg__slice--conflict.pizza-svg__slice--clickable:hover {
    transform: translate(var(--lift-x), var(--lift-y));
  }
}

@media (prefers-reduced-motion: reduce) {
  .pizza-svg__slice--cart,
  .pizza-svg__slice--conflict {
    transform: none;
  }
}
</style>
