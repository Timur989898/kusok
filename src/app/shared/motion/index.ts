/** Mirrors the motion tokens in tokens.css for animations started from code. */
export const MOTION = {
  fast: 120,
  base: 200,
  slow: 320,
  easeOut: 'cubic-bezier(0.22, 1, 0.36, 1)',
  spring: 'cubic-bezier(0.34, 1.56, 0.64, 1)',
} as const

export const prefersReducedMotion = (): boolean =>
  typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches

/** Only transform/opacity, and nothing at all for people who asked for less motion. */
function play(element: Element, keyframes: Keyframe[], options: KeyframeAnimationOptions): void {
  if (prefersReducedMotion() || typeof element.animate !== 'function') return
  element.animate(keyframes, options)
}

/** «No» — a slice that someone else took first. */
export const shake = (element: Element): void =>
  play(
    element,
    [
      { transform: 'translateX(0)' },
      { transform: 'translateX(-6px)' },
      { transform: 'translateX(6px)' },
      { transform: 'translateX(-3px)' },
      { transform: 'translateX(0)' },
    ],
    { duration: MOTION.slow, easing: MOTION.easeOut },
  )

/** «Changed» — a sum that just moved. */
export const bump = (element: Element): void =>
  play(
    element,
    [{ transform: 'scale(1)' }, { transform: 'scale(1.08)' }, { transform: 'scale(1)' }],
    {
      duration: MOTION.base,
      easing: MOTION.spring,
    },
  )

/**
 * TransitionGroup `@before-leave`: a leaving item keeps its box but leaves the flow, so the rest
 * move to their new places smoothly instead of jumping when it is finally removed.
 * The list needs `position: relative`.
 */
export function holdPlace(element: Element): void {
  if (!(element instanceof HTMLElement)) return
  const { offsetLeft, offsetTop, offsetWidth, offsetHeight } = element
  Object.assign(element.style, {
    position: 'absolute',
    left: `${offsetLeft}px`,
    top: `${offsetTop}px`,
    width: `${offsetWidth}px`,
    height: `${offsetHeight}px`,
  })
}
