const dayFormat = new Intl.DateTimeFormat('ru-RU', {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
})

/** «Пятница, 12 декабря» — the title when the host leaves it empty. */
export function defaultTitle(date: Date): string {
  const text = dayFormat.format(date)
  return text.charAt(0).toUpperCase() + text.slice(1)
}

/** The duration buttons from DECISIONS.md; the host can fine-tune the deadline later. */
export const DURATION_CHOICES = [1, 2, 3, 6, 12] as const
