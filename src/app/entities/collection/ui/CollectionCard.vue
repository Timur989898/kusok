<script setup lang="ts">
import { computed } from 'vue'
import { RouterLink } from 'vue-router'

import { isFilled, MENU, participants, type CollectionState } from '@/domain'
import { usePeopleStore } from '@/app/entities/person/model'
import { copy } from '@/app/shared/copy'
import UiAvatar from '@/app/shared/ui/UiAvatar.vue'
import UiCountdown from '@/app/shared/ui/UiCountdown.vue'
import UiMoney from '@/app/shared/ui/UiMoney.vue'
import UiSticker from '@/app/shared/ui/UiSticker.vue'
import { COLLECTION_TONE } from '../lib'

/** One collection in the list: what it is, whose it is and how it's going. */
const props = defineProps<{ state: CollectionState }>()

const people = usePeopleStore()
const collection = computed(() => props.state.collection)
const host = computed(() => people.byId.get(collection.value.hostId))
const filled = computed(() => props.state.pizzas.filter((pizza) => isFilled(MENU, pizza)).length)
const peopleCount = computed(() => participants(props.state).length)
</script>

<template>
  <RouterLink :to="{ name: 'collection', params: { id: collection.id } }" class="collection-card">
    <div class="collection-card__top">
      <h2 class="collection-card__title">{{ collection.title || copy.pages.collection.title }}</h2>
      <UiSticker :tone="COLLECTION_TONE[collection.status]">
        {{ copy.status.collection[collection.status] }}
      </UiSticker>
    </div>

    <p v-if="host" class="collection-card__host">
      <UiAvatar :emoji="host.emoji" :person-id="host.id" :label="host.name" size="s" />
      <span>{{ host.name }}</span>
      <span class="collection-card__soft">· {{ copy.collections.host }}</span>
    </p>

    <p class="collection-card__meta">
      <span>🍕 {{ copy.collections.pizzas(state.pizzas.length) }}</span>
      <span v-if="state.pizzas.length > 0">· {{ copy.collections.filled(filled) }}</span>
      <span>· 👥 {{ copy.collections.people(peopleCount) }}</span>
    </p>

    <p class="collection-card__bottom">
      <UiCountdown
        v-if="collection.status === 'open'"
        :deadline-at="collection.deadlineAt"
        :clock-offset="collection.clockOffset"
      />
      <span v-else-if="state.settlement" class="collection-card__total">
        <span class="collection-card__soft">{{ copy.collections.orderTotal }}</span>
        <strong><UiMoney :rubles="state.settlement.bill.orderTotalRubles" /></strong>
      </span>
      <span v-else-if="collection.failReason" class="collection-card__soft">
        {{ copy.status.failReason[collection.failReason] }}
      </span>
    </p>
  </RouterLink>
</template>

<style scoped>
.collection-card {
  position: relative;
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: var(--space-2);
  padding: var(--space-4);
  border: 2px solid var(--c-ink);
  border-radius: var(--radius-m);
  color: var(--c-ink);
  text-decoration: none;
  background: var(--c-surface);
  transition: transform var(--dur-base) var(--ease-out);
}

.collection-card::after {
  content: '';
  position: absolute;
  inset: -2px;
  border-radius: inherit;
  box-shadow: var(--shadow-lift);
  opacity: 0;
  transition: opacity var(--dur-base) var(--ease-out);
  pointer-events: none;
}

.collection-card:active {
  transform: scale(0.98);
}

.collection-card__top {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: var(--space-3);
}

.collection-card__title {
  min-width: 0;
  overflow: hidden;
  font-size: var(--text-l);
  white-space: nowrap;
  text-overflow: ellipsis;
}

.collection-card__host,
.collection-card__meta,
.collection-card__bottom {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-1) var(--space-2);
  font-size: var(--text-s);
}

.collection-card__total {
  display: inline-flex;
  gap: var(--space-1);
}

.collection-card__soft {
  color: var(--c-ink-soft);
}

@media (hover: hover) and (pointer: fine) {
  .collection-card:hover {
    transform: translateY(-2px);
  }

  .collection-card:hover::after {
    opacity: 1;
  }

  .collection-card:active {
    transform: scale(0.98);
  }
}
</style>
