<script setup lang="ts">
import { computed } from 'vue'

import {
  menuItem,
  MENU,
  pizzaStatus,
  takenSlices,
  type Person,
  type PizzaStatus,
  type PizzaWithSlices,
} from '@/domain'
import type { SliceLook } from '@/app/entities/pizza/lib'
import PizzaSvg from '@/app/entities/pizza/ui/PizzaSvg.vue'
import { copy } from '@/app/shared/copy'
import { DESKTOP, useMediaQuery } from '@/app/shared/lib/media'
import { keepIfSame } from '@/app/shared/lib/same'
import UiSlicesRing from '@/app/shared/ui/UiSlicesRing.vue'
import UiSticker from '@/app/shared/ui/UiSticker.vue'
import type { StickerTone } from '@/app/shared/ui/tones'
import { useBoard } from './useBoard'

/**
 * A pizza on the board. On phones it opens the big pizza; from 1024 px its slices are tapped
 * right here and the details open from a button.
 */
const props = defineProps<{ pizza: PizzaWithSlices }>()
const emit = defineEmits<{ open: [pizzaId: string] }>()

const board = useBoard()
const desktop = useMediaQuery(DESKTOP)

const TONE: Record<PizzaStatus, StickerTone> = {
  empty: 'muted',
  filling: 'accent',
  filled: 'ok',
  ordered: 'ok',
  dropped: 'muted',
}

const status = computed(() =>
  board.state.value ? pizzaStatus(board.state.value, MENU, props.pizza) : 'empty',
)
const taken = computed(() => takenSlices(props.pizza))
const fillings = computed(() => {
  const [first, second] = props.pizza.halves.map((id) => menuItem(MENU, id))
  if (!first || !second) return []
  return first.id === second.id ? [first] : [first, second]
})
// A cart change elsewhere on the board leaves this pizza's looks equal: keep them, skip the re-render.
const looks = computed((previous?: readonly SliceLook[]) =>
  keepIfSame(previous, board.looksFor(props.pizza)),
)
const owners = computed((previous?: readonly (Person | undefined)[]) =>
  keepIfSame(previous, board.ownersFor(props.pizza)),
)
const missing = computed(() => Math.max(0, MENU.rules.minSlicesToOrder - taken.value))
const isOpen = computed(() => board.state.value?.collection.status === 'open')
/** After closing the status becomes a stamp on the pizza itself (CLAUDE.md → экраны). */
const stamped = computed(() => status.value === 'ordered' || status.value === 'dropped')
</script>

<template>
  <article class="pizza-card" :class="[`pizza-card--${status}`, { 'pizza-card--tap': !desktop }]">
    <header class="pizza-card__head">
      <h3 class="pizza-card__title">{{ copy.board.pizza(pizza.number) }}</h3>
      <UiSticker v-if="!stamped" :tone="TONE[status]">{{ copy.status.pizza[status] }}</UiSticker>
    </header>
    <p class="pizza-card__fillings">
      <template v-for="(item, index) in fillings" :key="item.id">
        <span v-if="index > 0" aria-hidden="true"> / </span>
        <span
          >{{ item.name
          }}<span v-if="item.vegetarian" :title="copy.board.vegetarian"> 🌿</span></span
        >
      </template>
    </p>

    <div class="pizza-card__pizza">
      <PizzaSvg
        :pizza="pizza"
        :looks="looks"
        :owners="owners"
        :interactive="desktop && isOpen"
        @toggle="(index) => board.toggle(pizza, index)"
      />
      <span v-if="stamped" class="pizza-card__stamp" :class="`pizza-card__stamp--${status}`">
        {{ copy.status.pizza[status] }}
      </span>
    </div>

    <footer class="pizza-card__foot">
      <UiSlicesRing :taken="taken" />
      <span v-if="status === 'empty' || status === 'filling'" class="pizza-card__soft">
        {{ copy.board.needMore(missing) }}
      </span>
      <button v-if="desktop" type="button" class="pizza-card__more" @click="emit('open', pizza.id)">
        ⋯
      </button>
    </footer>

    <!-- Phones: the whole card opens the big pizza — one button laid over it, not a click on the card. -->
    <button
      v-if="!desktop"
      type="button"
      class="pizza-card__open"
      :aria-label="copy.board.pizza(pizza.number)"
      @click="emit('open', pizza.id)"
    />
  </article>
</template>

<style scoped>
.pizza-card {
  position: relative;
  display: grid;
  gap: var(--space-2);
  align-content: start;
  padding: var(--space-3);
  border: 2px solid var(--c-ink);
  border-radius: var(--radius-m);
  background: var(--c-surface);
}

.pizza-card--dropped {
  border-style: dashed;
  background: var(--c-paper);
}

.pizza-card__head {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-1) var(--space-2);
}

.pizza-card__title {
  font-size: var(--text-m);
}

.pizza-card__fillings {
  min-height: 2.6em;
  font-size: var(--text-s);
  color: var(--c-ink-soft);
}

.pizza-card__pizza {
  position: relative;
  width: 100%;
  max-width: 280px;
  margin: 0 auto;
}

/* A rubber stamp across the pizza: «Едет» solid green, «Не едет» dashed gray. */
.pizza-card__stamp {
  position: absolute;
  top: 50%;
  left: 50%;
  padding: var(--space-1) var(--space-3);
  border: 3px solid var(--c-ink);
  border-radius: var(--radius-s);
  font-size: var(--text-l);
  font-weight: 900;
  letter-spacing: 0.06em;
  white-space: nowrap;
  text-transform: uppercase;
  color: var(--c-ink);
  pointer-events: none;
  transform: translate(-50%, -50%) rotate(-12deg);
  animation: pizza-stamp var(--dur-slow) var(--ease-out) both;
}

.pizza-card__stamp--ordered {
  background: var(--c-ok);
}

.pizza-card__stamp--dropped {
  border-style: dashed;
  background: var(--c-paper);
}

@keyframes pizza-stamp {
  from {
    opacity: 0;
    transform: translate(-50%, -50%) rotate(-12deg) scale(1.6);
  }
}

@keyframes pizza-stamp-fade {
  from {
    opacity: 0;
  }
}

.pizza-card__open {
  position: absolute;
  inset: 0;
  padding: 0;
  border: none;
  border-radius: inherit;
  background: transparent;
  cursor: pointer;
}

.pizza-card__open:focus-visible {
  outline: 3px solid var(--c-focus);
  outline-offset: 2px;
}

.pizza-card--tap {
  transition: transform var(--dur-fast) var(--ease-out);
}

.pizza-card--tap:active {
  transform: scale(0.98);
}

.pizza-card__foot {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  font-size: var(--text-s);
}

.pizza-card__soft {
  color: var(--c-ink-soft);
}

.pizza-card__more {
  display: grid;
  width: 44px;
  height: 44px;
  margin-left: auto;
  place-items: center;
  border: none;
  border-radius: 50%;
  font-size: 20px;
  font-weight: 800;
  background: transparent;
}

@media (hover: hover) and (pointer: fine) {
  .pizza-card__more:hover {
    background: var(--c-paper);
  }
}

@media (prefers-reduced-motion: reduce) {
  .pizza-card__stamp {
    animation-name: pizza-stamp-fade;
  }
}
</style>
