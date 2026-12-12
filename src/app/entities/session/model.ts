import { defineStore } from 'pinia'
import { ref } from 'vue'

import type { PersonId } from '@/domain'

/** README: «Аня — хост по умолчанию». */
export const DEFAULT_PERSON: PersonId = 'anya'

/**
 * «Я —»: who acts in this tab. Pinia keeps it while the tab lives; sessionStorage keeps it through
 * a reload. Each tab has its own, so Аня and Боря can sit in two tabs side by side.
 */
export const useSessionStore = defineStore(
  'session',
  () => {
    const personId = ref<PersonId>(DEFAULT_PERSON)

    function signIn(id: PersonId): void {
      personId.value = id
    }

    return { personId, signIn }
  },
  { persist: { storage: sessionStorage, pick: ['personId'] } },
)
