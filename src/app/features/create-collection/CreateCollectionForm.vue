<script setup lang="ts">
import { computed, ref } from 'vue'
import { useRouter } from 'vue-router'

import { LIMITS } from '@/domain'
import { usePeopleStore } from '@/app/entities/person/model'
import { useSessionStore } from '@/app/entities/session/model'
import { useCollectionsStore } from '@/app/entities/collection/model'
import { copy, errorText } from '@/app/shared/copy'
import UiButton from '@/app/shared/ui/UiButton.vue'
import UiSegmented from '@/app/shared/ui/UiSegmented.vue'
import UiTextField from '@/app/shared/ui/UiTextField.vue'
import { useToastStore } from '@/app/shared/ui/toast/model'
import { defaultTitle, DURATION_CHOICES } from './lib'

/** A new collection: a title (or today's date) and how long to collect. Whoever creates it hosts it. */
const collections = useCollectionsStore()
const router = useRouter()
const people = usePeopleStore()
const session = useSessionStore()
const toasts = useToastStore()

const fallbackTitle = defaultTitle(new Date())
const title = ref('')
const hours = ref<number>(DURATION_CHOICES[0])
const saving = ref(false)
const hourOptions = DURATION_CHOICES.map((value) => ({
  value,
  label: copy.createCollection.hours(value),
}))
const me = computed(() => people.byId.get(session.personId))

async function submit(): Promise<void> {
  saving.value = true
  const result = await collections.create({
    title: title.value.trim() || fallbackTitle,
    durationHours: hours.value,
  })
  saving.value = false
  if (!result.ok) {
    toasts.push(errorText(result.error), { tone: 'danger' })
    return
  }
  toasts.push(copy.createCollection.created, { emoji: '🍕' })
  await router.push({ name: 'collection', params: { id: result.data.id } })
}
</script>

<template>
  <form class="create-collection" @submit.prevent="submit">
    <UiTextField
      v-model="title"
      :label="copy.createCollection.title"
      :placeholder="copy.createCollection.titlePlaceholder(fallbackTitle)"
      :maxlength="LIMITS.titleLength"
    />
    <div class="create-collection__field">
      <span class="create-collection__label">{{ copy.createCollection.duration }}</span>
      <UiSegmented v-model="hours" :options="hourOptions" :label="copy.createCollection.duration" />
    </div>
    <p v-if="me" class="create-collection__host">
      <span aria-hidden="true">{{ me.emoji }}</span> {{ copy.createCollection.host(me.name) }}
    </p>
    <UiButton type="submit" block :disabled="saving">{{ copy.createCollection.submit }}</UiButton>
  </form>
</template>

<style scoped>
.create-collection {
  display: grid;
  gap: var(--space-5);
  max-width: 480px;
}

.create-collection__field {
  display: grid;
  gap: var(--space-2);
  justify-items: start;
}

.create-collection__label {
  font-size: var(--text-s);
  font-weight: 700;
  color: var(--c-ink-soft);
}

.create-collection__host {
  color: var(--c-ink-soft);
}
</style>
