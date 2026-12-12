<script setup lang="ts">
import { computed } from 'vue'

import { useDemo } from '@/app/features/demo/useDemo'
import { copy } from '@/app/shared/copy'
import UiButton from '@/app/shared/ui/UiButton.vue'
import UiSheet from '@/app/shared/ui/UiSheet.vue'
import { useIntroStore } from './model'

/** First visit and after «Сбросить всё»: what «Кусок» is, as stickers in the notebook. */
const intro = useIntroStore()
const demo = useDemo()

const open = computed({
  get: () => !intro.seen,
  set: (value: boolean) => {
    if (!value) intro.done()
  },
})

async function startDemo(): Promise<void> {
  intro.done()
  await demo.start()
}
</script>

<template>
  <UiSheet v-model:open="open" :title="copy.intro.title">
    <div class="intro">
      <div class="intro__hero">
        <span class="intro__badge" aria-hidden="true">🍕</span>
        <p class="intro__lead">{{ copy.intro.lead }}</p>
      </div>

      <ol class="intro__steps">
        <li
          v-for="(step, index) in copy.intro.steps"
          :key="step.title"
          class="intro__step"
          :style="{ '--i': index }"
        >
          <span class="intro__emoji" aria-hidden="true">{{ step.emoji }}</span>
          <span class="intro__text">
            <strong>{{ step.title }}</strong>
            <span>{{ step.text }}</span>
          </span>
        </li>
      </ol>

      <p class="intro__joke">{{ copy.intro.joke }}</p>
      <p class="intro__hint">{{ copy.intro.hint }}</p>
    </div>

    <template #footer>
      <div class="intro__actions">
        <UiButton block :disabled="demo.busy.value" @click="startDemo">
          {{ copy.intro.demo }}
        </UiButton>
        <UiButton block variant="ghost" @click="intro.done()">{{ copy.intro.start }}</UiButton>
      </div>
    </template>
  </UiSheet>
</template>

<style scoped>
.intro {
  display: grid;
  gap: var(--space-5);
}

.intro__hero {
  display: flex;
  align-items: center;
  gap: var(--space-4);
}

.intro__badge {
  display: grid;
  flex: none;
  width: 64px;
  height: 64px;
  place-items: center;
  border: 2px solid var(--c-ink);
  border-radius: 50%;
  font-size: 34px;
  background: var(--c-me);
  transform: rotate(-10deg);
  animation: intro-badge var(--dur-slow) var(--ease-spring) both;
}

.intro__lead {
  font-size: var(--text-m);
  font-weight: 700;
}

.intro__steps {
  display: grid;
  gap: var(--space-4);
  margin: 0;
  padding: var(--space-2) 0 0;
  list-style: none;
}

/* A sticker taped into the notebook, each a little askew. */
.intro__step {
  --tilt: -1.5deg;

  position: relative;
  display: flex;
  align-items: flex-start;
  gap: var(--space-3);
  padding: var(--space-4) var(--space-3) var(--space-3);
  border: 2px solid var(--c-ink);
  border-radius: var(--radius-m);
  background: var(--c-person-0);
  transform: rotate(var(--tilt));
  animation: intro-pop var(--dur-slow) var(--ease-spring) both;
  animation-delay: calc(var(--dur-base) + var(--i) * var(--dur-fast) / 2);
}

.intro__step:nth-child(4n + 2) {
  --tilt: 1deg;

  background: var(--c-person-1);
}

.intro__step:nth-child(4n + 3) {
  --tilt: -0.8deg;

  background: var(--c-person-2);
}

.intro__step:nth-child(4n + 4) {
  --tilt: 1.4deg;

  background: var(--c-person-3);
}

/* Tape on top of the sticker. */
.intro__step::before {
  content: '';
  position: absolute;
  top: -9px;
  left: 50%;
  width: 56px;
  height: 18px;
  border: 1px solid var(--c-line);
  background: var(--c-surface);
  opacity: 0.8;
  transform: translateX(-50%) rotate(-4deg);
}

.intro__emoji {
  display: grid;
  flex: none;
  width: 44px;
  height: 44px;
  place-items: center;
  border: 2px solid var(--c-ink);
  border-radius: 50%;
  font-size: 22px;
  background: var(--c-surface);
}

.intro__text {
  display: grid;
  gap: var(--space-1);
  font-size: var(--text-s);
}

.intro__text strong {
  font-size: var(--text-m);
}

.intro__joke {
  font-style: italic;
  color: var(--c-ink-soft);
}

.intro__hint {
  padding: var(--space-3);
  border: 2px dashed var(--c-line);
  border-radius: var(--radius-m);
  font-size: var(--text-s);
  color: var(--c-ink-soft);
}

.intro__actions {
  display: grid;
  gap: var(--space-2);
}

@keyframes intro-pop {
  from {
    opacity: 0;
    transform: translateY(12px) rotate(var(--tilt)) scale(0.96);
  }
}

@keyframes intro-badge {
  from {
    opacity: 0;
    transform: rotate(-40deg) scale(0.6);
  }
}

@keyframes intro-fade {
  from {
    opacity: 0;
  }
}

@media (min-width: 560px) {
  .intro__steps {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (prefers-reduced-motion: reduce) {
  .intro__step,
  .intro__badge {
    animation-name: intro-fade;
  }
}
</style>
