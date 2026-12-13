<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import { RouterLink } from 'vue-router'

import { useCollectionStore } from '@/app/entities/collection/model'
import { useSessionStore } from '@/app/entities/session/model'
import AddPizzaSheet from '@/app/features/add-pizza/AddPizzaSheet.vue'
import PizzaSheet from '@/app/features/board/PizzaSheet.vue'
import { useCartStore } from '@/app/features/cart/model'
import ConfirmSheet from '@/app/features/confirm-cart/ConfirmSheet.vue'
import HostSheet from '@/app/features/host-actions/HostSheet.vue'
import { copy } from '@/app/shared/copy'
import { formatRubles } from '@/app/shared/lib/format'
import { DESKTOP, useMediaQuery } from '@/app/shared/lib/media'
import UiSheet from '@/app/shared/ui/UiSheet.vue'
import { useToastStore } from '@/app/shared/ui/toast/model'
import AppHeader from '@/app/widgets/app-header/AppHeader.vue'
import PizzaBoard from '@/app/widgets/board/PizzaBoard.vue'
import CollectionHeaderDetails from '@/app/widgets/collection-header/CollectionHeaderDetails.vue'
import CartBar from '@/app/widgets/my-page/CartBar.vue'
import MyBottomBar from '@/app/widgets/my-page/MyBottomBar.vue'
import MyPage from '@/app/widgets/my-page/MyPage.vue'
import SettlementPanel from '@/app/widgets/settlement/SettlementPanel.vue'

const props = defineProps<{ id: string }>()

const collection = useCollectionStore()
const session = useSessionStore()
const cart = useCartStore()
const toasts = useToastStore()
const desktop = useMediaQuery(DESKTOP)

const state = computed(() => collection.state)
const isHost = computed(() => state.value?.collection.hostId === session.personId)
const closed = computed(() => state.value !== undefined && state.value.collection.status !== 'open')

const openPizzaId = ref<string | null>(null)
const addOpen = ref(false)
const confirmOpen = ref(false)
const myPageOpen = ref(false)
const hostOpen = ref(false)

watch(
  () => props.id,
  (id) => void collection.open(id),
  { immediate: true },
)
onBeforeUnmount(() => collection.leave())

// Slices of a deleted pizza or a re-filled half fall out of the cart; closing empties the carts of
// everyone on this device (DECISIONS.md). Switching person checks that person's cart too.
watch([state, () => session.personId], ([current]) => {
  if (!current) return
  const id = current.collection.id
  if (current.collection.status !== 'open') {
    cart.clearCollection(id)
    return
  }
  if (cart.prune(id, current).length > 0) {
    toasts.push(copy.board.droppedFromCart, { emoji: '🛒' })
  }
})

// Closing seen live, in any tab: the host hears what to pay (DECISIONS.md → дедлайн).
watch(
  [() => state.value?.collection.id, () => state.value?.collection.status],
  ([id, status], [previousId, previousStatus]) => {
    if (!state.value || id !== previousId || previousStatus !== 'open' || status === 'open') return
    toasts.push(closingText(state.value.settlement?.bill.orderTotalRubles), { emoji: '🔔' })
  },
)

// The role was handed to me in another tab: say so, the host's menu is mine now.
watch(
  [() => state.value?.collection.id, () => state.value?.collection.hostId],
  ([id, hostId], [previousId, previousHostId]) => {
    if (id !== previousId || previousHostId === undefined || hostId === previousHostId) return
    if (hostId === session.personId) toasts.push(copy.host.becameHost, { emoji: '📓' })
  },
)

function closingText(orderRubles: number | undefined): string {
  switch (state.value?.collection.status) {
    case 'awaiting_payment':
      return isHost.value && orderRubles !== undefined
        ? copy.settlement.closedHost(formatRubles(orderRubles))
        : copy.settlement.closed
    case 'cancelled':
      return isHost.value ? copy.host.cancelled : copy.settlement.cancelledToast
    default:
      return copy.settlement.closedFailed
  }
}

function onDue(): void {
  void collection.closeIfDue()
}

function openConfirm(): void {
  myPageOpen.value = false
  openPizzaId.value = null
  confirmOpen.value = true
}
</script>

<template>
  <AppHeader :title="state?.collection.title || copy.pages.collection.title" back="/">
    <CollectionHeaderDetails
      v-if="state"
      :state="state"
      :is-host="isHost"
      @due="onDue"
      @host="hostOpen = true"
    />
  </AppHeader>

  <main class="page collection-page" :class="{ 'collection-page--with-bar': state && !desktop }">
    <section v-if="collection.status === 'missing'" class="collection-page__missing">
      <p>{{ copy.board.missing }}</p>
      <RouterLink to="/">{{ copy.board.toList }}</RouterLink>
    </section>
    <template v-else-if="state">
      <div class="collection-page__main">
        <SettlementPanel v-if="closed" @host="hostOpen = true" />
        <h2 v-if="closed" class="collection-page__heading">{{ copy.settlement.pizzas }}</h2>
        <PizzaBoard @open-pizza="openPizzaId = $event" @add-pizza="addOpen = true" />
      </div>
      <aside v-if="desktop" class="collection-page__side">
        <MyPage @confirm="openConfirm" />
      </aside>
    </template>
  </main>

  <MyBottomBar v-if="state && !desktop" @open="myPageOpen = true" @confirm="openConfirm" />
  <UiSheet v-if="!desktop" v-model:open="myPageOpen" :title="copy.cart.myPage">
    <MyPage @confirm="openConfirm" />
  </UiSheet>
  <PizzaSheet v-model:pizza-id="openPizzaId">
    <template #footer><CartBar :opens-page="false" @confirm="openConfirm" /></template>
  </PizzaSheet>
  <AddPizzaSheet v-model:open="addOpen" @open-pizza="openPizzaId = $event" />
  <ConfirmSheet v-model:open="confirmOpen" />
  <HostSheet v-model:open="hostOpen" />
</template>

<style scoped>
.collection-page {
  display: grid;
  gap: var(--space-5);
  align-items: start;
}

.collection-page--with-bar {
  padding-bottom: calc(var(--space-7) + 76px + env(safe-area-inset-bottom));
}

.collection-page__main {
  display: grid;
  gap: var(--space-4);
  min-width: 0;
}

.collection-page__heading {
  font-size: var(--text-l);
}

/* Across both desktop columns, so the notice sits in the middle of the page. */
.collection-page__missing {
  grid-column: 1 / -1;
  display: grid;
  gap: var(--space-3);
  justify-items: center;
  padding: var(--space-7) var(--space-4);
  text-align: center;
}

@media (min-width: 1024px) {
  .collection-page {
    grid-template-columns: minmax(0, 1fr) var(--sidebar-w);
  }

  .collection-page__side {
    position: sticky;
    top: calc(var(--header-h) + var(--space-7));
  }
}
</style>
