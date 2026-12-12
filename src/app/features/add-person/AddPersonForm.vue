<script setup lang="ts">
import { computed, ref } from 'vue'

import { EMOJI_PALETTE, freeEmoji, LIMITS, type Person } from '@/domain'
import { usePeopleStore } from '@/app/entities/person/model'
import { copy, errorText } from '@/app/shared/copy'
import UiButton from '@/app/shared/ui/UiButton.vue'
import UiTextField from '@/app/shared/ui/UiTextField.vue'

/** «+ человек»: simulates someone new opening the collection link. */
const emit = defineEmits<{ added: [person: Person]; cancel: [] }>()

const people = usePeopleStore()
const freeEmojis = computed(() => {
  const taken = new Set(people.people.map((person) => person.emoji))
  return EMOJI_PALETTE.filter((emoji) => !taken.has(emoji))
})

const name = ref('')
const note = ref('')
const emoji = ref(freeEmoji(people.people, Math.random) ?? '')
const error = ref('')
const saving = ref(false)

async function submit(): Promise<void> {
  saving.value = true
  const result = await people.create({ name: name.value, note: note.value, emoji: emoji.value })
  saving.value = false
  if (result.ok) emit('added', result.data)
  else error.value = errorText(result.error)
}
</script>

<template>
  <form class="add-person" @submit.prevent="submit">
    <UiTextField
      v-model="name"
      :label="copy.addPerson.name"
      :maxlength="LIMITS.nameLength"
      autofocus
    />
    <UiTextField
      v-model="note"
      :label="copy.addPerson.note"
      :placeholder="copy.addPerson.notePlaceholder"
      :maxlength="LIMITS.noteLength"
    />
    <fieldset class="add-person__emojis">
      <legend class="add-person__legend">{{ copy.addPerson.emoji }}</legend>
      <button
        v-for="candidate in freeEmojis"
        :key="candidate"
        type="button"
        class="add-person__emoji"
        :class="{ 'add-person__emoji--chosen': candidate === emoji }"
        :aria-pressed="candidate === emoji"
        @click="emoji = candidate"
      >
        {{ candidate }}
      </button>
    </fieldset>
    <p v-if="error" class="add-person__error" role="alert">{{ error }}</p>
    <div class="add-person__actions">
      <UiButton variant="ghost" @click="emit('cancel')">{{ copy.common.cancel }}</UiButton>
      <UiButton type="submit" :disabled="saving || !name.trim()">{{
        copy.addPerson.submit
      }}</UiButton>
    </div>
  </form>
</template>

<style scoped>
.add-person {
  display: grid;
  gap: var(--space-4);
}

.add-person__emojis {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(44px, 1fr));
  gap: var(--space-1);
  margin: 0;
  padding: 0;
  border: none;
}

.add-person__legend {
  margin-bottom: var(--space-2);
  font-size: var(--text-s);
  font-weight: 700;
  color: var(--c-ink-soft);
}

.add-person__emoji {
  display: grid;
  height: 44px;
  place-items: center;
  border: 2px solid transparent;
  border-radius: var(--radius-s);
  font-size: 22px;
  background: transparent;
  transition: transform var(--dur-fast) var(--ease-out);
}

.add-person__emoji:active {
  transform: scale(0.9);
}

.add-person__emoji--chosen {
  border-color: var(--c-ink);
  background: var(--c-me);
}

.add-person__error {
  font-weight: 700;
  color: var(--c-ink);
}

.add-person__actions {
  display: flex;
  justify-content: flex-end;
  gap: var(--space-2);
}

@media (hover: hover) and (pointer: fine) {
  .add-person__emoji:hover {
    transform: scale(1.15);
  }
}
</style>
