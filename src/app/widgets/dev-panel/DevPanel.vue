<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useRouter } from 'vue-router'

import { collectionNow, TIME, type Result } from '@/domain'
import { useCollectionStore } from '@/app/entities/collection/model'
import { useDemo } from '@/app/features/demo/useDemo'
import { useIntroStore } from '@/app/features/intro/model'
import { useApi } from '@/app/shared/api'
import { copy, errorText } from '@/app/shared/copy'
import UiButton from '@/app/shared/ui/UiButton.vue'
import UiSheet from '@/app/shared/ui/UiSheet.vue'
import { useToastStore } from '@/app/shared/ui/toast/model'

/**
 * «Панель проверки»: time travel for the open collection, the demo and a clean slate.
 * Not a product feature.
 */
const api = useApi()
const router = useRouter()
const collection = useCollectionStore()
const toasts = useToastStore()
const demo = useDemo()
const intro = useIntroStore()

const open = ref(false)
const confirmingReset = ref(false)
watch(open, (isOpen) => {
  if (!isOpen) confirmingReset.value = false
})

const state = computed(() => collection.state)
const canMoveTime = computed(() => state.value?.collection.status === 'open')

function msToDeadline(): number {
  const current = state.value?.collection
  return current ? current.deadlineAt - collectionNow(current, Date.now()) : 0
}

async function advance(ms: number): Promise<void> {
  const current = state.value?.collection
  if (!current || ms <= 0) return
  const result: Result<void> = await api.dev.advanceClock(current.id, ms)
  if (result.ok) toasts.push(copy.dev.advanced, { emoji: '⏩' })
  else toasts.push(errorText(result.error), { tone: 'danger' })
}

const moves = computed(() => [
  { label: copy.dev.plus10, ms: () => 10 * TIME.MINUTE },
  { label: copy.dev.plus60, ms: () => TIME.HOUR },
  { label: copy.dev.minuteLeft, ms: () => msToDeadline() - TIME.MINUTE },
  { label: copy.dev.toBell, ms: () => msToDeadline() },
])

async function runDemo(): Promise<void> {
  if (await demo.start()) open.value = false
}

async function reset(): Promise<void> {
  await api.dev.resetAll()
  open.value = false
  await router.push('/')
  toasts.push(copy.dev.resetDone, { emoji: '🧽' })
  intro.again()
}
</script>

<template>
  <button type="button" class="dev-panel__open" :aria-label="copy.dev.open" @click="open = true">
    🛠
  </button>
  <UiSheet v-model:open="open" :title="copy.dev.title">
    <section class="dev-panel__section">
      <h3 class="dev-panel__heading">{{ copy.dev.time }}</h3>
      <p v-if="!state" class="dev-panel__hint">{{ copy.dev.noCollection }}</p>
      <p v-else-if="!canMoveTime" class="dev-panel__hint">{{ copy.dev.notOpen }}</p>
      <div v-else class="dev-panel__moves">
        <UiButton
          v-for="move in moves"
          :key="move.label"
          variant="secondary"
          size="s"
          :disabled="move.ms() <= 0"
          @click="advance(move.ms())"
        >
          {{ move.label }}
        </UiButton>
      </div>
    </section>
    <section class="dev-panel__section">
      <h3 class="dev-panel__heading">{{ copy.dev.demo }}</h3>
      <p class="dev-panel__hint">{{ copy.dev.demoHint }}</p>
      <UiButton variant="secondary" :disabled="demo.busy.value" @click="runDemo">
        {{ copy.dev.demo }}
      </UiButton>
    </section>
    <section class="dev-panel__section">
      <UiButton v-if="!confirmingReset" variant="ghost" @click="confirmingReset = true">
        {{ copy.dev.reset }}
      </UiButton>
      <div v-else class="dev-panel__confirm">
        <p>{{ copy.dev.resetConfirm }}</p>
        <div class="dev-panel__moves">
          <UiButton variant="ghost" size="s" @click="confirmingReset = false">{{
            copy.common.cancel
          }}</UiButton>
          <UiButton variant="danger" size="s" @click="reset">{{ copy.dev.resetYes }}</UiButton>
        </div>
      </div>
    </section>
  </UiSheet>
</template>

<style scoped>
.dev-panel__open {
  position: fixed;
  bottom: calc(var(--space-4) + var(--bottom-bar-h, 0px) + env(safe-area-inset-bottom));
  left: var(--space-4);
  z-index: var(--z-panel);
  display: grid;
  width: 48px;
  height: 48px;
  place-items: center;
  border: 2px solid var(--c-ink);
  border-radius: 50%;
  font-size: 22px;
  background: var(--c-surface);
  box-shadow: var(--shadow-soft);
  transition: transform var(--dur-fast) var(--ease-out);
}

.dev-panel__open:active {
  transform: scale(0.92);
}

.dev-panel__section {
  display: grid;
  gap: var(--space-3);
  padding: var(--space-3) 0;
}

.dev-panel__section + .dev-panel__section {
  border-top: 2px dashed var(--c-line);
}

.dev-panel__heading {
  font-size: var(--text-m);
}

.dev-panel__hint {
  color: var(--c-ink-soft);
}

.dev-panel__moves {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-2);
}

.dev-panel__confirm {
  display: grid;
  gap: var(--space-2);
  font-weight: 700;
}

@media (hover: hover) and (pointer: fine) {
  .dev-panel__open:hover {
    transform: rotate(-15deg);
  }
}
</style>
