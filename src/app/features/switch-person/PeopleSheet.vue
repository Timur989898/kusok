<script setup lang="ts">
import { ref, watch } from 'vue'

import type { Person } from '@/domain'
import { usePeopleStore } from '@/app/entities/person/model'
import { useSessionStore } from '@/app/entities/session/model'
import AddPersonForm from '@/app/features/add-person/AddPersonForm.vue'
import { copy } from '@/app/shared/copy'
import UiAvatar from '@/app/shared/ui/UiAvatar.vue'
import UiButton from '@/app/shared/ui/UiButton.vue'
import UiSheet from '@/app/shared/ui/UiSheet.vue'
import UiSticker from '@/app/shared/ui/UiSticker.vue'
import { useToastStore } from '@/app/shared/ui/toast/model'

/** «Я —»: switching who acts in this tab is a re-login. */
const open = defineModel<boolean>('open', { required: true })

const people = usePeopleStore()
const session = useSessionStore()
const toasts = useToastStore()
const adding = ref(false)

watch(open, (isOpen) => {
  if (!isOpen) adding.value = false
})

function become(person: Person, notice = copy.me.switched(person.name)): void {
  session.signIn(person.id)
  open.value = false
  toasts.push(notice, { emoji: person.emoji, tone: 'me' })
}

const onAdded = (person: Person) => become(person, copy.addPerson.added(person.name))
</script>

<template>
  <UiSheet v-model:open="open" :title="adding ? copy.addPerson.title : copy.me.sheetTitle">
    <AddPersonForm v-if="adding" @added="onAdded" @cancel="adding = false" />
    <template v-else>
      <ul class="people">
        <li v-for="person in people.people" :key="person.id">
          <button
            type="button"
            class="people__item"
            :class="{ 'people__item--me': person.id === session.personId }"
            :aria-current="person.id === session.personId"
            @click="become(person)"
          >
            <UiAvatar
              :emoji="person.emoji"
              :person-id="person.id"
              :label="person.name"
              :me="person.id === session.personId"
            />
            <span class="people__text">
              <span class="people__name">{{ person.name }}</span>
              <span v-if="person.note" class="people__note">{{ person.note }}</span>
            </span>
            <UiSticker v-if="person.id === session.personId" tone="me">{{ copy.me.you }}</UiSticker>
          </button>
        </li>
      </ul>
    </template>
    <template v-if="!adding" #footer>
      <UiButton variant="secondary" block @click="adding = true">{{ copy.me.addPerson }}</UiButton>
    </template>
  </UiSheet>
</template>

<style scoped>
.people {
  display: grid;
  gap: var(--space-1);
  margin: 0;
  padding: 0;
  list-style: none;
}

.people__item {
  display: flex;
  align-items: center;
  gap: var(--space-3);
  width: 100%;
  min-height: 56px;
  padding: var(--space-2) var(--space-3);
  border: 2px solid transparent;
  border-radius: var(--radius-m);
  text-align: left;
  background: transparent;
  transition: transform var(--dur-fast) var(--ease-out);
}

.people__item:active {
  transform: scale(0.98);
}

.people__item--me {
  border-color: var(--c-ink);
  background: var(--c-surface);
}

.people__text {
  display: grid;
  flex: 1;
  min-width: 0;
}

.people__name {
  font-weight: 800;
}

.people__note {
  overflow: hidden;
  font-size: var(--text-s);
  color: var(--c-ink-soft);
  white-space: nowrap;
  text-overflow: ellipsis;
}

@media (hover: hover) and (pointer: fine) {
  .people__item:hover {
    background: var(--c-surface);
  }
}
</style>
