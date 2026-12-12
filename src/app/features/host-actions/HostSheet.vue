<script setup lang="ts">
import { computed, ref, watch } from 'vue'

import { collectionNow, MENU, participants, TIME, type Result } from '@/domain'
import { usePeopleStore } from '@/app/entities/person/model'
import { useCollectionStore } from '@/app/entities/collection/model'
import { useApi } from '@/app/shared/api'
import { copy, errorText } from '@/app/shared/copy'
import UiAvatar from '@/app/shared/ui/UiAvatar.vue'
import UiButton from '@/app/shared/ui/UiButton.vue'
import UiSheet from '@/app/shared/ui/UiSheet.vue'
import { useToastStore } from '@/app/shared/ui/toast/model'
import { closePreview, type DroppedPizza } from './lib'

/** The host's menu: move the bell, close now, cancel, hand over the role. */
const open = defineModel<boolean>('open', { required: true })

const api = useApi()
const toasts = useToastStore()
const people = usePeopleStore()
const collection = useCollectionStore()

const state = computed(() => collection.state)
const isOpen = computed(() => state.value?.collection.status === 'open')
const confirming = ref<'close' | 'cancel' | null>(null)
watch(open, () => {
  confirming.value = null
})

const DEADLINES = [15, 30, 60, 120, 360, 720]
const preview = computed(() => (state.value ? closePreview(state.value, MENU) : undefined))
const nameOf = (personId: string): string => people.byId.get(personId)?.name ?? '?'

/** «🐱 Даша ×3, 🦘 Егор ×1» */
const ownersText = (pizza: DroppedPizza): string =>
  pizza.owners
    .map(({ personId, slices }) => {
      const emoji = people.byId.get(personId)?.emoji ?? '🙂'
      return `${emoji} ${copy.host.ownerSlices(nameOf(personId), slices)}`
    })
    .join(', ')
const candidates = computed(() => {
  const current = state.value
  if (!current) return []
  const ids =
    current.collection.status === 'open'
      ? participants(current)
      : (current.settlement?.bill.people.map((person) => person.personId) ?? [])
  return ids
    .filter((id) => id !== current.collection.hostId)
    .map((id) => people.byId.get(id))
    .filter((person) => person !== undefined)
})

/** Closing and cancelling are announced by the collection screen, in every tab — no toast here. */
async function run(action: () => Promise<Result<void>>, done?: string): Promise<void> {
  const result = await action()
  if (result.ok) {
    if (done) toasts.push(done, { emoji: '📓' })
    open.value = false
  } else toasts.push(errorText(result.error), { tone: 'danger' })
}

function moveBell(minutes: number): void {
  const current = state.value?.collection
  if (!current) return
  const deadline = collectionNow(current, Date.now()) + minutes * TIME.MINUTE
  void run(() => api.changeDeadline(current.id, deadline), copy.host.deadlineMoved)
}
</script>

<template>
  <UiSheet v-model:open="open" :title="copy.host.title">
    <div v-if="state" class="host">
      <section v-if="isOpen" class="host__section">
        <h3 class="host__heading">{{ copy.host.deadline }}</h3>
        <div class="host__row">
          <UiButton
            v-for="minutes in DEADLINES"
            :key="minutes"
            variant="secondary"
            size="s"
            @click="moveBell(minutes)"
          >
            {{ copy.host.minutes(minutes) }}
          </UiButton>
        </div>
      </section>

      <section v-if="isOpen" class="host__section">
        <UiButton v-if="confirming !== 'close'" variant="secondary" @click="confirming = 'close'">
          {{ copy.host.closeNow }}
        </UiButton>
        <div v-else-if="preview" class="host__confirm">
          <template v-if="preview.failReason">
            <p class="host__warn">{{ copy.host.willFail }}</p>
            <p class="host__soft">{{ copy.status.failReason[preview.failReason] }}</p>
          </template>
          <template v-else-if="preview.dropped.length > 0">
            <p>{{ copy.host.willDrop }}</p>
            <ul class="host__drops">
              <li v-for="pizza in preview.dropped" :key="pizza.pizzaId">
                <strong>{{ copy.board.pizza(pizza.number) }}</strong>
                <span class="host__soft"> · {{ copy.board.progress(pizza.taken) }}</span>
                <span v-if="pizza.owners.length === 0" class="host__soft">
                  — {{ copy.host.emptyPizza }}</span
                >
                <template v-else> — {{ ownersText(pizza) }}</template>
              </li>
            </ul>
            <p v-if="preview.leftWithout.length > 0">
              {{ copy.host.leftWithout(preview.leftWithout.map(nameOf).join(', ')) }}
            </p>
            <p class="host__soft">{{ copy.host.noPay }}</p>
          </template>
          <p v-else>{{ copy.host.nothingDrops }}</p>
          <div class="host__row">
            <UiButton variant="ghost" size="s" @click="confirming = null">{{
              copy.common.cancel
            }}</UiButton>
            <UiButton size="s" @click="run(() => api.closeNow(state!.collection.id))">
              {{ copy.host.closeYes }}
            </UiButton>
          </div>
        </div>
      </section>

      <section class="host__section">
        <h3 class="host__heading">{{ copy.host.transfer }}</h3>
        <p v-if="candidates.length === 0" class="host__soft">{{ copy.host.transferNobody }}</p>
        <div v-else class="host__row">
          <button
            v-for="person in candidates"
            :key="person.id"
            type="button"
            class="host__person"
            @click="
              run(
                () => api.transferHost(state!.collection.id, person.id),
                copy.host.transferred(person.name),
              )
            "
          >
            <UiAvatar :emoji="person.emoji" :person-id="person.id" :label="person.name" size="s" />
            {{ person.name }}
          </button>
        </div>
      </section>

      <section v-if="isOpen" class="host__section">
        <UiButton v-if="confirming !== 'cancel'" variant="ghost" @click="confirming = 'cancel'">
          {{ copy.host.cancel }}
        </UiButton>
        <div v-else class="host__confirm">
          <p>{{ copy.host.cancelWarn(participants(state).length) }}</p>
          <div class="host__row">
            <UiButton variant="ghost" size="s" @click="confirming = null">{{
              copy.common.cancel
            }}</UiButton>
            <UiButton
              variant="danger"
              size="s"
              @click="run(() => api.cancel(state!.collection.id))"
            >
              {{ copy.host.cancelYes }}
            </UiButton>
          </div>
        </div>
      </section>
    </div>
  </UiSheet>
</template>

<style scoped>
.host {
  display: grid;
}

.host__section {
  display: grid;
  gap: var(--space-2);
  padding: var(--space-3) 0;
}

.host__section + .host__section {
  border-top: 2px dashed var(--c-line);
}

.host__heading {
  font-size: var(--text-m);
}

.host__row {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-2);
}

.host__confirm {
  display: grid;
  gap: var(--space-2);
  font-weight: 700;
}

.host__soft {
  font-weight: 400;
  color: var(--c-ink-soft);
}

.host__warn {
  padding: var(--space-2) var(--space-3);
  border: 2px solid var(--c-ink);
  border-radius: var(--radius-s);
  background: var(--c-danger);
}

.host__drops {
  display: grid;
  gap: var(--space-1);
  margin: 0;
  padding: 0;
  font-weight: 400;
  list-style: none;
}

.host__person {
  display: inline-flex;
  align-items: center;
  gap: var(--space-2);
  min-height: 44px;
  padding: 0 var(--space-3) 0 var(--space-1);
  border: 2px solid var(--c-ink);
  border-radius: var(--radius-pill);
  font-weight: 700;
  background: var(--c-surface);
  transition: transform var(--dur-fast) var(--ease-out);
}

.host__person:active {
  transform: scale(0.96);
}
</style>
