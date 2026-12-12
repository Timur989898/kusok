import { defineStore } from 'pinia'
import { ref } from 'vue'

/** «What is this app»: shown on the first visit and again after «Сбросить всё». */
export const useIntroStore = defineStore(
  'intro',
  () => {
    const seen = ref(false)

    function done(): void {
      seen.value = true
    }

    function again(): void {
      seen.value = false
    }

    return { seen, done, again }
  },
  { persist: { storage: localStorage, pick: ['seen'] } },
)
