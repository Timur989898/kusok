<script setup lang="ts">
import { computed, ref, watch } from 'vue'

import { usePeopleStore } from '@/app/entities/person/model'
import { useCollectionStore } from '@/app/entities/collection/model'
import { useSessionStore } from '@/app/entities/session/model'
import { copy, errorText } from '@/app/shared/copy'
import { formatRubles } from '@/app/shared/lib/format'
import UiAvatar from '@/app/shared/ui/UiAvatar.vue'
import UiButton from '@/app/shared/ui/UiButton.vue'
import UiMoney from '@/app/shared/ui/UiMoney.vue'
import UiSticker from '@/app/shared/ui/UiSticker.vue'
import { useToastStore } from '@/app/shared/ui/toast/model'
import { settlementView } from './lib'

/**
 * «Итоги» after closing: my debt in big digits, then «кто кому сколько». The host pays the
 * pizzeria, presses «Оплатил» and may hand the role over until then (DECISIONS.md).
 */
const emit = defineEmits<{ host: [] }>()

const toasts = useToastStore()
const people = usePeopleStore()
const session = useSessionStore()
const collection = useCollectionStore()

const state = computed(() => collection.state)
const status = computed(() => state.value?.collection.status)
const view = computed(() =>
  state.value ? settlementView(state.value, session.personId) : undefined,
)
const host = computed(() => (view.value ? people.byId.get(view.value.hostId) : undefined))
const canMarkPaid = computed(
  () => view.value?.me.kind === 'host' && status.value === 'awaiting_payment',
)

const asking = ref(false)
watch(canMarkPaid, () => {
  asking.value = false
})

async function markPaid(): Promise<void> {
  const current = state.value
  if (!current) return
  const result = await collection.markPaid()
  if (result.ok) toasts.push(copy.settlement.markedPaid, { emoji: '✅' })
  else toasts.push(errorText(result.error), { tone: 'danger' })
  asking.value = false
}
</script>

<template>
  <section v-if="state" class="results" :aria-label="copy.settlement.title">
    <header class="results__head">
      <h2 class="results__title">{{ copy.settlement.title }}</h2>
      <span v-if="status === 'paid'" class="results__stamp">
        {{ copy.status.collection.paid }}
      </span>
    </header>

    <div v-if="!view" class="results__hero results__hero--off">
      <p class="results__big">{{ copy.status.collection[state.collection.status] }}</p>
      <p v-if="state.collection.failReason">
        {{ copy.status.failReason[state.collection.failReason] }}
      </p>
      <p>
        {{ status === 'cancelled' ? copy.settlement.cancelled : copy.settlement.failed }}
      </p>
    </div>

    <template v-else>
      <div class="results__hero" :class="`results__hero--${view.me.kind}`">
        <UiSticker :tone="view.me.kind === 'debtor' ? 'me' : 'neutral'">
          {{ copy.status.participant[view.me.status] }}
        </UiSticker>

        <template v-if="view.me.kind === 'debtor'">
          <p class="results__label">{{ copy.settlement.myDebt }}</p>
          <p class="results__big"><UiMoney :rubles="view.me.line.totalRubles" /></p>
          <p v-if="host" class="results__to">
            {{ copy.settlement.payTo }}
            <UiAvatar :emoji="host.emoji" :person-id="host.id" :label="host.name" size="s" />
            <strong class="results__name">{{ host.name }}</strong>
          </p>
        </template>

        <template v-else-if="view.me.kind === 'host'">
          <p class="results__label">{{ copy.settlement.owedToMe }}</p>
          <p class="results__big"><UiMoney :rubles="view.me.owedRubles" /></p>
          <p>{{ copy.settlement.hostPays(formatRubles(view.orderRubles)) }}</p>
          <p v-if="view.me.ownRubles !== undefined">
            {{ copy.settlement.hostShare(formatRubles(view.me.ownRubles)) }}
          </p>
        </template>

        <template v-else>
          <p class="results__big"><UiMoney :rubles="0" /></p>
          <p>
            {{ view.me.status === 'no_pizza' ? copy.settlement.noPizza : copy.settlement.viewer }}
          </p>
        </template>

        <p v-if="status === 'paid'" class="results__soft">{{ copy.settlement.paidNote }}</p>
      </div>

      <div v-if="canMarkPaid" class="results__actions">
        <template v-if="!asking">
          <UiButton @click="asking = true">{{ copy.settlement.markPaid }}</UiButton>
          <UiButton variant="ghost" @click="emit('host')">{{ copy.settlement.transfer }}</UiButton>
        </template>
        <div v-else class="results__ask">
          <p>{{ copy.settlement.markPaidAsk }}</p>
          <div class="results__row">
            <UiButton variant="ghost" size="s" @click="asking = false">
              {{ copy.common.cancel }}
            </UiButton>
            <UiButton size="s" @click="markPaid">{{ copy.settlement.markPaidYes }}</UiButton>
          </div>
        </div>
      </div>

      <section class="results__table-wrap">
        <h3 class="results__subtitle">{{ copy.settlement.table }}</h3>
        <table class="results__table">
          <thead>
            <tr>
              <th scope="col">{{ copy.settlement.who }}</th>
              <th scope="col">{{ copy.settlement.to }}</th>
              <th scope="col" class="results__num">{{ copy.settlement.amount }}</th>
            </tr>
          </thead>
          <tbody>
            <tr
              v-for="row in view.rows"
              :key="row.personId"
              :class="{ 'results__row--me': row.personId === session.personId }"
            >
              <td>
                <span class="results__person">
                  <UiAvatar
                    :emoji="people.byId.get(row.personId)?.emoji ?? '🙂'"
                    :person-id="row.personId"
                    :label="people.byId.get(row.personId)?.name ?? ''"
                    size="s"
                  />
                  <span class="results__name">{{ people.byId.get(row.personId)?.name }}</span>
                </span>
              </td>
              <td>
                <span v-if="row.isHost" class="results__soft">{{ copy.settlement.hostRow }}</span>
                <span v-else-if="host" class="results__person">
                  <span aria-hidden="true">→</span>
                  <UiAvatar :emoji="host.emoji" :person-id="host.id" :label="host.name" size="s" />
                  <span class="results__name">{{ host.name }}</span>
                </span>
              </td>
              <td class="results__num"><UiMoney :rubles="row.rubles" /></td>
            </tr>
          </tbody>
          <tfoot>
            <tr>
              <th scope="row" colspan="2">
                {{ copy.settlement.order }}
                <span class="results__soft"
                  >· {{ copy.settlement.orderNote(view.discountPercent) }}</span
                >
              </th>
              <td class="results__num"><UiMoney :rubles="view.orderRubles" /></td>
            </tr>
          </tfoot>
        </table>
      </section>

      <div v-if="view.noPizza.length > 0" class="results__no-pizza">
        <UiSticker tone="muted">{{ copy.status.participant.no_pizza }}</UiSticker>
        <span class="results__soft">{{ copy.settlement.noPizzaList }}</span>
        <span v-for="id in view.noPizza" :key="id" class="results__person">
          <UiAvatar
            :emoji="people.byId.get(id)?.emoji ?? '🙂'"
            :person-id="id"
            :label="people.byId.get(id)?.name ?? ''"
            size="s"
          />
          <span class="results__name">{{ people.byId.get(id)?.name }}</span>
        </span>
      </div>
    </template>
  </section>
</template>

<style scoped>
.results {
  position: relative;
  display: grid;
  gap: var(--space-4);
  padding: var(--space-4);
  border: 2px solid var(--c-ink);
  border-radius: var(--radius-m);
  background: var(--c-surface);
}

.results__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-3);
}

.results__title {
  font-size: var(--text-xl);
}

/* A rubber stamp: thumped onto the page once. */
.results__stamp {
  padding: var(--space-1) var(--space-3);
  border: 3px solid var(--c-ink);
  border-radius: var(--radius-s);
  font-size: var(--text-l);
  font-weight: 900;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  background: var(--c-ok);
  transform: rotate(-8deg);
  animation: results-stamp var(--dur-slow) var(--ease-out) both;
}

@keyframes results-stamp {
  from {
    opacity: 0;
    transform: rotate(-8deg) scale(1.6);
  }

  to {
    opacity: 1;
    transform: rotate(-8deg) scale(1);
  }
}

.results__hero {
  display: grid;
  gap: var(--space-2);
  justify-items: start;
}

.results__hero--off {
  padding: var(--space-3);
  border: 2px dashed var(--c-ink-soft);
  border-radius: var(--radius-m);
  background: var(--c-paper);
}

.results__label {
  font-weight: 700;
  color: var(--c-ink-soft);
}

.results__big {
  font-size: var(--text-xl);
  font-weight: 900;
  line-height: 1.1;
}

.results__to,
.results__person {
  display: inline-flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-2);
}

/* Names wrap anywhere: a 30-letter name must not set the table's width at 320 px. */
.results__name {
  min-width: 0;
  overflow-wrap: anywhere;
}

.results__soft {
  font-size: var(--text-s);
  color: var(--c-ink-soft);
}

.results__actions {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-2);
}

.results__ask {
  display: grid;
  gap: var(--space-2);
  font-weight: 700;
}

.results__row {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-2);
}

.results__table-wrap {
  display: grid;
  gap: var(--space-2);
}

.results__subtitle {
  font-size: var(--text-m);
}

.results__table {
  width: 100%;
  border-collapse: collapse;
  font-size: var(--text-s);
}

.results__table th,
.results__table td {
  padding: var(--space-2) var(--space-1);
  border-bottom: 1px solid var(--c-line);
  text-align: left;
  vertical-align: middle;
}

.results__table thead th {
  font-weight: 700;
  color: var(--c-ink-soft);
}

.results__table tfoot th,
.results__table tfoot td {
  border-top: 2px dashed var(--c-line);
  border-bottom: none;
  font-weight: 800;
}

.results__num {
  text-align: right;
  white-space: nowrap;
}

.results__table .results__num {
  text-align: right;
}

.results__row--me td {
  background: var(--c-me);
}

.results__no-pizza {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-2);
}

@keyframes results-fade {
  from {
    opacity: 0;
  }
}

@media (prefers-reduced-motion: reduce) {
  .results__stamp {
    animation-name: results-fade;
  }
}
</style>
