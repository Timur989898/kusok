<script setup lang="ts">
import { computed, useId } from 'vue'

import type { Person, PizzaWithSlices } from '@/domain'
import type { SliceLook } from '@/app/entities/pizza/lib'
import { copy } from '@/app/shared/copy'
import { personTone } from '@/app/shared/lib/format'
import { polar, slicePath } from '@/app/shared/lib/geometry'
import { shake } from '@/app/shared/motion'
import { baseOf, PIZZA, sliceToppings } from '../toppings'

/**
 * A flat pizza of 8 slices: crust, sauce or cheese, toppings of its filling. The look of a slice
 * lies on top, always a color AND a shape or pattern (CLAUDE.md): cart — lifted with a dashed
 * edge, mine — yellow with my emoji, taken — the owner's color and emoji, conflict — red stripes,
 * orphan — gray hatching.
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

const { center, outer, base, gap } = PIZZA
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

/**
 * Where slice `index` is drawn: counter-clockwise from 12 o'clock, so the first half is on the
 * left — the same order as «Маргарита / Пепперони» in the caption.
 */
const positionOf = (index: number): number => 7 - index

/** Crust, base and toppings depend only on the fillings — not on who took what. */
const drawing = computed(() =>
  props.pizza.slices.map((_, index) => {
    const filling = props.pizza.halves[index < 4 ? 0 : 1]
    const position = positionOf(index)
    return {
      crust: slicePath(position, 8, outer, 0, gap, center),
      base: slicePath(position, 8, base, 0, gap, center),
      baseFill: baseOf(filling),
      toppings: sliceToppings(filling, position, props.pizza.number),
    }
  }),
)

const wedges = computed(() =>
  drawing.value.map((slice, index) => {
    const middle = (positionOf(index) + 0.5) * 45
    const look = props.looks[index] ?? 'free'
    const owner = props.owners[index]
    const badge = polar(center, outer * 0.56, middle)
    const lift = polar(0, 6, middle)
    return {
      ...slice,
      index,
      look,
      owner,
      badgeX: badge.x,
      badgeY: badge.y,
      liftX: lift.x,
      liftY: lift.y,
      overlay: overlayOf(look, owner),
      showOwner: owner !== undefined && (look === 'mine' || look === 'taken'),
      label: copy.board.slice(index, LOOK_NAME[look], owner?.name),
      clickable: props.interactive && (look === 'free' || look === 'cart' || look === 'conflict'),
    }
  }),
)

function ownerColor(owner: Person | undefined): string {
  return owner ? `var(--c-person-${personTone(owner.id)})` : 'var(--c-surface)'
}

function overlayOf(look: SliceLook, owner: Person | undefined): string | undefined {
  switch (look) {
    case 'cart':
    case 'mine':
      return 'var(--c-me)'
    case 'taken':
      return ownerColor(owner)
    case 'conflict':
      return `url(#${uid}-conflict)`
    case 'orphan':
      return `url(#${uid}-orphan)`
    default:
      return undefined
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
      <path :d="wedge.crust" class="pizza-svg__crust" />
      <path :d="wedge.base" :style="{ fill: wedge.baseFill }" />
      <g class="pizza-svg__toppings">
        <template v-for="(topping, i) in wedge.toppings" :key="i">
          <circle
            v-if="topping.kind === 'circle'"
            :cx="topping.x"
            :cy="topping.y"
            :r="topping.r"
            :style="{ fill: topping.fill }"
          />
          <ellipse
            v-else-if="topping.kind === 'ellipse'"
            :cx="topping.x"
            :cy="topping.y"
            :rx="topping.rx"
            :ry="topping.ry"
            :transform="`rotate(${topping.rotate} ${topping.x} ${topping.y})`"
            :style="{ fill: topping.fill }"
          />
          <rect
            v-else-if="topping.kind === 'rect'"
            :x="topping.x"
            :y="topping.y"
            :width="topping.w"
            :height="topping.h"
            :rx="topping.rx"
            :transform="`rotate(${topping.rotate} ${topping.x + topping.w / 2} ${topping.y + topping.h / 2})`"
            :style="{ fill: topping.fill }"
          />
          <path
            v-else
            :d="topping.d"
            class="pizza-svg__line"
            :transform="`rotate(${topping.rotate} ${topping.x} ${topping.y})`"
            :style="{ fill: topping.fill ?? 'none', stroke: topping.stroke ?? 'none' }"
          />
        </template>
      </g>
      <path
        v-if="wedge.overlay"
        :d="wedge.crust"
        class="pizza-svg__overlay"
        :style="{ fill: wedge.overlay }"
      />
      <path :d="wedge.crust" class="pizza-svg__edge" />
      <g v-if="wedge.showOwner && wedge.owner" class="pizza-svg__badge">
        <circle
          :cx="wedge.badgeX"
          :cy="wedge.badgeY"
          r="13"
          :style="{ fill: wedge.look === 'mine' ? 'var(--c-me)' : ownerColor(wedge.owner) }"
        />
        <text
          :x="wedge.badgeX"
          :y="wedge.badgeY"
          class="pizza-svg__emoji"
          text-anchor="middle"
          dominant-baseline="central"
        >
          {{ wedge.owner.emoji }}
        </text>
      </g>
    </g>
    <line
      v-if="halvesDiffer"
      class="pizza-svg__divider"
      :x1="center"
      :y1="center - outer - 3"
      :x2="center"
      :y2="center + outer + 3"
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
  fill: var(--c-crust);
}

.pizza-svg__toppings,
.pizza-svg__badge {
  pointer-events: none;
}

.pizza-svg__line {
  stroke-width: 2.2;
  stroke-linecap: round;
}

/* Taken slices stay a pizza: a light tint of the owner's color, the emoji says whose. */
.pizza-svg__overlay {
  opacity: 0.4;
}

.pizza-svg__slice--mine .pizza-svg__overlay {
  opacity: 0.5;
}

.pizza-svg__slice--conflict .pizza-svg__overlay,
.pizza-svg__slice--orphan .pizza-svg__overlay {
  opacity: 0.85;
}

.pizza-svg__edge {
  fill: none;
  stroke: var(--c-ink);
  stroke-width: 1.5;
  stroke-linejoin: round;
}

.pizza-svg__badge circle {
  stroke: var(--c-ink);
  stroke-width: 1.5;
}

.pizza-svg__emoji {
  font-size: 16px;
  user-select: none;
}

.pizza-svg__slice {
  outline: none;
  transition: transform var(--dur-fast) var(--ease-spring);
}

.pizza-svg--interactive .pizza-svg__slice {
  cursor: pointer;
}

.pizza-svg__slice--cart,
.pizza-svg__slice--conflict {
  transform: translate(var(--lift-x), var(--lift-y));
}

.pizza-svg__slice--cart .pizza-svg__edge {
  stroke-dasharray: 5 3;
  stroke-width: 2.5;
}

.pizza-svg__slice--mine .pizza-svg__edge {
  stroke-width: 3;
}

.pizza-svg__slice:focus-visible .pizza-svg__edge {
  stroke: var(--c-focus);
  stroke-width: 4;
}

.pizza-svg__divider {
  stroke: var(--c-ink);
  stroke-width: 2.5;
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
