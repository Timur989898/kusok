import { defineStore } from 'pinia'
import { computed, shallowRef } from 'vue'

import type { Person, PersonDraft, PersonId, Result } from '@/domain'
import { useApi } from '@/app/shared/api'

export const usePeopleStore = defineStore('people', () => {
  const api = useApi()
  const people = shallowRef<Person[]>([])
  const byId = computed(() => new Map<PersonId, Person>(people.value.map((p) => [p.id, p])))

  async function load(): Promise<void> {
    people.value = await api.listPeople()
  }

  async function create(draft: PersonDraft): Promise<Result<Person>> {
    const result = await api.createPerson(draft)
    if (result.ok) await load()
    return result
  }

  return { people, byId, load, create }
})
