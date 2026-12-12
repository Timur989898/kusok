<script setup lang="ts">
import { onMounted, ref, useId } from 'vue'

const props = defineProps<{
  label: string
  placeholder?: string
  maxlength?: number
  /** The HTML attribute works only on page load; fields inside sheets appear later. */
  autofocus?: boolean
}>()
const value = defineModel<string>({ required: true })
const id = useId()
const input = ref<HTMLInputElement>()

onMounted(() => {
  if (props.autofocus) input.value?.focus()
})
</script>

<template>
  <label class="ui-text-field" :for="id">
    <span class="ui-text-field__label">{{ label }}</span>
    <input
      :id="id"
      ref="input"
      v-model="value"
      class="ui-text-field__input"
      type="text"
      :placeholder="placeholder"
      :maxlength="maxlength"
      autocomplete="off"
    />
  </label>
</template>

<style scoped>
.ui-text-field {
  display: grid;
  gap: var(--space-1);
}

.ui-text-field__label {
  font-size: var(--text-s);
  font-weight: 700;
  color: var(--c-ink-soft);
}

.ui-text-field__input {
  min-height: 44px;
  padding: 0 var(--space-3);
  border: 2px solid var(--c-ink);
  border-radius: var(--radius-s);
  /* 16px keeps iOS from zooming into the field. */
  font-size: 16px;
  background: var(--c-surface);
}

.ui-text-field__input::placeholder {
  color: var(--c-ink-soft);
}
</style>
