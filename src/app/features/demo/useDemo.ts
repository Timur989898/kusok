import { ref } from 'vue'
import { useRouter } from 'vue-router'

import { useCollectionsStore } from '@/app/entities/collection/model'
import { copy, errorText } from '@/app/shared/copy'
import { useToastStore } from '@/app/shared/ui/toast/model'

/** «Демо-сбор»: makes the demo collections and opens the one in progress. */
export function useDemo() {
  const collections = useCollectionsStore()
  const router = useRouter()
  const toasts = useToastStore()
  const busy = ref(false)

  async function start(): Promise<boolean> {
    if (busy.value) return false
    busy.value = true
    try {
      const result = await collections.createDemo()
      if (!result.ok) {
        toasts.push(errorText(result.error), { tone: 'danger' })
        return false
      }
      await router.push({ name: 'collection', params: { id: result.data.openId } })
      toasts.push(copy.dev.demoDone, { emoji: '🍕' })
      return true
    } finally {
      busy.value = false
    }
  }

  return { busy, start }
}
