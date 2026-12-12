import type { Linter } from 'eslint'
import { globalIgnores } from 'eslint/config'
import { defineConfigWithVueTs, vueTsConfigs } from '@vue/eslint-config-typescript'
import pluginVue from 'eslint-plugin-vue'
import pluginVitest from '@vitest/eslint-plugin'
import pluginOxlint from 'eslint-plugin-oxlint'
import skipFormatting from 'eslint-config-prettier/flat'

// Layer boundaries (see CLAUDE.md → Архитектура): domain → nothing; server → domain;
// api contract → domain, api/local → server; app → api + pure domain. Dexie lives only in server/storage.
const forbid = (layers: string[], packages: string[] = []): Linter.RulesRecord => ({
  'no-restricted-imports': [
    'error',
    {
      paths: packages.map((name) => ({ name, message: `"${name}" is not allowed in this layer.` })),
      patterns: [
        {
          regex: `(^@/|\\.\\./)(${layers.join('|')})(/|$)`,
          message: 'Cross-layer import is not allowed here (see CLAUDE.md → Архитектура).',
        },
      ],
    },
  ],
})

const layerBoundaries: Linter.Config[] = [
  {
    name: 'layers/domain',
    files: ['src/domain/**'],
    rules: forbid(['server', 'api', 'app'], ['vue', 'vue-router', 'pinia', 'dexie']),
  },
  {
    name: 'layers/server',
    files: ['src/server/**'],
    ignores: ['src/server/storage/**'],
    rules: forbid(['api', 'app'], ['vue', 'vue-router', 'pinia', 'dexie']),
  },
  {
    name: 'layers/server-storage',
    files: ['src/server/storage/**'],
    rules: forbid(['api', 'app'], ['vue', 'vue-router', 'pinia']),
  },
  {
    name: 'layers/api-contract',
    files: ['src/api/**'],
    ignores: ['src/api/local/**'],
    rules: forbid(['server', 'app'], ['vue', 'vue-router', 'pinia', 'dexie']),
  },
  {
    name: 'layers/api-local',
    files: ['src/api/local/**'],
    rules: forbid(['app'], ['vue', 'vue-router', 'pinia', 'dexie']),
  },
  {
    name: 'layers/app',
    files: ['src/app/**'],
    rules: forbid(['server'], ['dexie']),
  },
]

// To allow more languages other than `ts` in `.vue` files, uncomment the following lines:
// import { configureVueProject } from '@vue/eslint-config-typescript'
// configureVueProject({ scriptLangs: ['ts', 'tsx'] })
// More info at https://github.com/vuejs/eslint-config-typescript/#advanced-setup

export default defineConfigWithVueTs(
  {
    name: 'app/files-to-lint',
    files: ['**/*.{vue,ts,mts,tsx}'],
  },

  globalIgnores(['**/dist/**', '**/dist-ssr/**', '**/coverage/**']),

  ...pluginVue.configs['flat/essential'],
  vueTsConfigs.recommended,

  {
    ...pluginVitest.configs.recommended,
    files: ['src/**/__tests__/*'],
  },

  ...pluginOxlint.buildFromOxlintConfigFile('.oxlintrc.json'),

  ...layerBoundaries,

  skipFormatting,
)
