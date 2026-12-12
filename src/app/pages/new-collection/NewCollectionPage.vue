<script setup lang="ts">
import CreateCollectionForm from '@/app/features/create-collection/CreateCollectionForm.vue'
import { copy } from '@/app/shared/copy'
import AppHeader from '@/app/widgets/app-header/AppHeader.vue'
</script>

<template>
  <AppHeader :title="copy.pages.newCollection.title" back="/" />
  <main class="page">
    <CreateCollectionForm />
  </main>
</template>
