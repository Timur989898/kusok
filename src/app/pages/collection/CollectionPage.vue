<script setup lang="ts">
import { copy } from '@/app/shared/copy'

defineProps<{ id: string }>()
</script>

<template>
  <main class="page">
    <h1>{{ copy.pages.collection.title }}</h1>
    <p>{{ id }}</p>
  </main>
</template>
