import { onScopeDispose, ref, type Ref } from 'vue'

/** Real time that ticks on its own — keep it inside the component that shows it. */
export function useNow(intervalMs = 1000): Ref<number> {
  const now = ref(Date.now())
  const timer = setInterval(() => {
    now.value = Date.now()
  }, intervalMs)
  onScopeDispose(() => clearInterval(timer))
  return now
}
