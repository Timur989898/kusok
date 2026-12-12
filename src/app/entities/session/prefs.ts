import { defineStore } from 'pinia'
import { computed, ref } from 'vue'

import { useSessionStore } from './model'

/** Small personal settings kept for each person: for now, «только вегетарианские». */
export const usePrefsStore = defineStore(
  'prefs',
  () => {
    const session = useSessionStore()
    const vegOnlyBy = ref<Record<string, boolean>>({})

    const vegOnly = computed({
      get: () => vegOnlyBy.value[session.personId] ?? false,
      set: (value: boolean) => {
        vegOnlyBy.value = { ...vegOnlyBy.value, [session.personId]: value }
      },
    })

    return { vegOnlyBy, vegOnly }
  },
  { persist: { storage: localStorage, pick: ['vegOnlyBy'] } },
)
