import { fileURLToPath, URL } from 'node:url'

import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import vueDevTools from 'vite-plugin-vue-devtools'

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    vue(),
    vueDevTools(),
  ],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  build: {
    // Browser floor from CLAUDE.md (BroadcastChannel, crypto.randomUUID). Vite's default is Safari 16.4 / Chrome 111.
    target: ['chrome100', 'edge100', 'firefox100', 'safari15.4', 'ios15.4'],
  },
})
