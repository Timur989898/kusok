import { mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { nextTick } from 'vue'

import UiButton from '../UiButton.vue'
import UiCountdown from '../UiCountdown.vue'
import UiSheet from '../UiSheet.vue'
import UiSlicesRing from '../UiSlicesRing.vue'
import { useToastStore } from '../toast/model'

describe('UiButton', () => {
  it('clicks unless disabled', async () => {
    const enabled = mount(UiButton, { slots: { default: 'Подтвердить' } })
    await enabled.trigger('click')
    expect(enabled.emitted('click')).toHaveLength(1)

    const disabled = mount(UiButton, { props: { disabled: true } })
    expect(disabled.attributes('disabled')).toBeDefined()
  })
})

describe('UiSlicesRing', () => {
  it('fades in one segment per taken slice and turns green at the minimum', () => {
    const filling = mount(UiSlicesRing, { props: { taken: 4 } })
    expect(filling.findAll('.ui-slices-ring__fill--on')).toHaveLength(4)
    expect(filling.classes()).not.toContain('ui-slices-ring--filled')

    const filled = mount(UiSlicesRing, { props: { taken: 6 } })
    expect(filled.classes()).toContain('ui-slices-ring--filled')
    expect(filled.attributes('aria-label')).toBe('6 из 8')
  })
})

describe('UiSheet', () => {
  it('shows its content when open and closes on Escape', async () => {
    const wrapper = mount(UiSheet, {
      props: { title: 'Пицца №2', open: true },
      slots: { default: '<p>куски</p>' },
      global: { stubs: { teleport: true } },
    })
    await nextTick()

    expect(wrapper.text()).toContain('Пицца №2')
    expect(wrapper.text()).toContain('куски')

    await wrapper.find('.ui-sheet').trigger('keydown', { key: 'Escape' })
    expect(wrapper.emitted('update:open')).toEqual([[false]])
  })
})

describe('UiCountdown', () => {
  beforeEach(() => vi.useFakeTimers({ now: 0 }))
  afterEach(() => vi.useRealTimers())

  it('counts down on the collection clock and says when the bell rings', async () => {
    const wrapper = mount(UiCountdown, { props: { deadlineAt: 70_000, clockOffset: 10_000 } })
    expect(wrapper.text()).toContain('1:00')
    expect(wrapper.emitted('due')).toBeUndefined()

    vi.advanceTimersByTime(60_000)
    await nextTick()

    expect(wrapper.text()).toContain('Звонок!')
    expect(wrapper.emitted('due')).toHaveLength(1)
  })
})

describe('toasts', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.useFakeTimers()
  })
  afterEach(() => vi.useRealTimers())

  it('shows at most three and hides each after a while', () => {
    const store = useToastStore()
    for (const text of ['раз', 'два', 'три', 'четыре']) store.push(text)

    expect(store.toasts.map((toast) => toast.text)).toEqual(['два', 'три', 'четыре'])

    vi.advanceTimersByTime(4_000)
    expect(store.toasts).toEqual([])
  })

  it('keeps a sticky toast until it is dismissed', () => {
    const store = useToastStore()
    const id = store.push('держусь', { timeoutMs: 0 })

    vi.advanceTimersByTime(60_000)
    expect(store.toasts).toHaveLength(1)

    store.dismiss(id)
    expect(store.toasts).toEqual([])
  })
})
