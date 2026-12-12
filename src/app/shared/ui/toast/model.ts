import { defineStore } from 'pinia'
import { shallowRef } from 'vue'

export type ToastTone = 'neutral' | 'ok' | 'danger' | 'me'

export interface Toast {
  readonly id: number
  readonly text: string
  readonly tone: ToastTone
  readonly emoji?: string
}

export interface ToastOptions {
  readonly tone?: ToastTone
  readonly emoji?: string
  /** 0 — stays until dismissed. */
  readonly timeoutMs?: number
}

const DEFAULT_TIMEOUT_MS = 4_000
const MAX_VISIBLE = 3

/** Short notices: what just happened to me, or why a tap did nothing. */
export const useToastStore = defineStore('toasts', () => {
  const toasts = shallowRef<Toast[]>([])
  let nextId = 1

  function dismiss(id: number): void {
    toasts.value = toasts.value.filter((toast) => toast.id !== id)
  }

  function push(text: string, options: ToastOptions = {}): number {
    const toast: Toast = {
      id: nextId++,
      text,
      tone: options.tone ?? 'neutral',
      emoji: options.emoji,
    }
    toasts.value = [...toasts.value, toast].slice(-MAX_VISIBLE)
    const timeout = options.timeoutMs ?? DEFAULT_TIMEOUT_MS
    if (timeout > 0) setTimeout(() => dismiss(toast.id), timeout)
    return toast.id
  }

  return { toasts, push, dismiss }
})
