import { createApp } from 'vue'
import { createPinia } from 'pinia'
import piniaPluginPersistedstate from 'pinia-plugin-persistedstate'

import '@fontsource-variable/nunito'
import './shared/styles/tokens.css'
import './shared/styles/base.css'

import { createLocalApi } from '@/api/local'
import App from './App.vue'
import { router } from './router'
import { provideApi } from './shared/api'
import { usePeopleStore } from './entities/person/model'
import { useSessionStore } from './entities/session/model'
import { keepSessionValid, startLiveSync } from './sync'

async function bootstrap(): Promise<void> {
  // Ask for the font now, not when the first text appears after the database opens: on a reload it
  // comes from the cache before the first frame, so the fallback font doesn't flash. Nothing waits.
  void document.fonts?.load('1em "Nunito Variable"', 'Кусок 0 ₽').catch(() => undefined)

  const pinia = createPinia()
  pinia.use(piniaPluginPersistedstate)
  const app = createApp(App).use(pinia)

  // The API asks the session who acts, like a backend reads the auth token.
  const session = useSessionStore(pinia)
  provideApi(await createLocalApi({ actorId: () => session.personId }))

  await usePeopleStore(pinia).load()
  keepSessionValid()
  startLiveSync()

  app.use(router).mount('#app')
}

void bootstrap()
