<script setup lang="ts">
import { RouterView } from 'vue-router'

import IntroSheet from '@/app/features/intro/IntroSheet.vue'
import UiToastHost from '@/app/shared/ui/toast/UiToastHost.vue'
import DevPanel from '@/app/widgets/dev-panel/DevPanel.vue'
</script>

<template>
  <RouterView />
  <DevPanel />
  <IntroSheet />
  <UiToastHost />
</template>
