<script setup lang="ts">
import { copy } from '@/app/shared/copy'
import AppHeader from '@/app/widgets/app-header/AppHeader.vue'
</script>

<template>
  <AppHeader :title="copy.pages.newCollection.title" back="/" />
  <main class="page"></main>
</template>
