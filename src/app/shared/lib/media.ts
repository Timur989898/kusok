import { onScopeDispose, ref, type Ref } from 'vue'

/** Reactive media query. From 1024 px pizzas are tapped right on the board (CLAUDE.md → раскладка). */
export function useMediaQuery(query: string): Ref<boolean> {
  const list = typeof matchMedia === 'function' ? matchMedia(query) : undefined
  const matches = ref(list?.matches ?? false)
  const update = (event: MediaQueryListEvent) => {
    matches.value = event.matches
  }
  list?.addEventListener('change', update)
  onScopeDispose(() => list?.removeEventListener('change', update))
  return matches
}

export const DESKTOP = '(min-width: 1024px)'
