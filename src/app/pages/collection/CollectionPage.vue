<script setup lang="ts">
import { onBeforeUnmount, watch } from 'vue'

import { useCollectionStore } from '@/app/entities/collection/model'
import { copy } from '@/app/shared/copy'
import AppHeader from '@/app/widgets/app-header/AppHeader.vue'

const props = defineProps<{ id: string }>()
const collection = useCollectionStore()

watch(
  () => props.id,
  (id) => void collection.open(id),
  { immediate: true },
)
onBeforeUnmount(() => collection.leave())
</script>

<template>
  <AppHeader :title="collection.state?.collection.title || copy.pages.collection.title" back="/" />
  <main class="page"></main>
</template>
