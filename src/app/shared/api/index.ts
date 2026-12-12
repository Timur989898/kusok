import type { KusokApi } from '@/api'

let current: KusokApi | undefined

/** Called once at startup, before any store touches the API. */
export function provideApi(api: KusokApi): void {
  current = api
}

export function useApi(): KusokApi {
  if (!current) throw new Error('API is not ready: call provideApi() at startup')
  return current
}
