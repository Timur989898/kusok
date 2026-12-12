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
import { useApi } from '@/app/shared/api'
import { copy } from '@/app/shared/copy'
import { DESKTOP, useMediaQuery } from '@/app/shared/lib/media'
import UiSheet from '@/app/shared/ui/UiSheet.vue'
import { useToastStore } from '@/app/shared/ui/toast/model'
import AppHeader from '@/app/widgets/app-header/AppHeader.vue'
import PizzaBoard from '@/app/widgets/board/PizzaBoard.vue'
import CollectionHeaderDetails from '@/app/widgets/collection-header/CollectionHeaderDetails.vue'
import MyBottomBar from '@/app/widgets/my-page/MyBottomBar.vue'
import MyPage from '@/app/widgets/my-page/MyPage.vue'

const props = defineProps<{ id: string }>()

const api = useApi()
const collection = useCollectionStore()
const session = useSessionStore()
const cart = useCartStore()
const toasts = useToastStore()
const desktop = useMediaQuery(DESKTOP)

const state = computed(() => collection.state)
const isHost = computed(() => state.value?.collection.hostId === session.personId)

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

// Slices of a deleted pizza or a re-filled half fall out of my cart (DECISIONS.md).
watch(state, (current) => {
  if (!current || current.collection.status !== 'open') return
  if (cart.prune(current.collection.id, current).length > 0) {
    toasts.push(copy.board.droppedFromCart, { emoji: '🛒' })
  }
})

function onDue(): void {
  void api.closeIfDue(props.id)
}

function openConfirm(): void {
  myPageOpen.value = false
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
      <PizzaBoard @open-pizza="openPizzaId = $event" @add-pizza="addOpen = true" />
      <aside v-if="desktop" class="collection-page__side">
        <MyPage @confirm="openConfirm" />
      </aside>
    </template>
  </main>

  <MyBottomBar v-if="state && !desktop" @open="myPageOpen = true" @confirm="openConfirm" />
  <UiSheet v-if="!desktop" v-model:open="myPageOpen" :title="copy.cart.myPage">
    <MyPage @confirm="openConfirm" />
  </UiSheet>
  <PizzaSheet v-model:pizza-id="openPizzaId" />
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

.collection-page__missing {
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
