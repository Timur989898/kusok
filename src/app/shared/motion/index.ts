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

const transformTo = (base: DOMRect, rect: DOMRect): string =>
  `translate(${rect.left - base.left}px, ${rect.top - base.top}px) scale(${rect.width / base.width})`

/**
 * «Grows out of the card» (FLIP): a copy of `element` flies above everything from one box to
 * another, while the real elements in `hide` wait invisible. Only transform; nothing at all for
 * people who asked for less motion. Resolves when the copy is gone.
 */
export function fly(
  element: HTMLElement,
  from: DOMRect,
  to: DOMRect,
  hide: readonly HTMLElement[],
): Promise<void> {
  if (prefersReducedMotion() || typeof element.animate !== 'function') return Promise.resolve()
  const base = element.getBoundingClientRect()
  if (base.width === 0) return Promise.resolve()

  const ghost = element.cloneNode(true) as HTMLElement
  ghost.setAttribute('aria-hidden', 'true')
  ghost.removeAttribute('id')
  Object.assign(ghost.style, {
    position: 'fixed',
    left: `${base.left}px`,
    top: `${base.top}px`,
    width: `${base.width}px`,
    height: `${base.height}px`,
    margin: '0',
    zIndex: 'calc(var(--z-sheet) + 1)',
    pointerEvents: 'none',
    transformOrigin: '0 0',
    visibility: 'visible',
  })
  document.body.append(ghost)
  for (const hidden of hide) hidden.style.visibility = 'hidden'

  const animation = ghost.animate(
    [{ transform: transformTo(base, from) }, { transform: transformTo(base, to) }],
    { duration: MOTION.slow, easing: MOTION.easeOut, fill: 'forwards' },
  )
  const cleanUp = () => {
    ghost.remove()
    for (const hidden of hide) hidden.style.visibility = ''
  }
  return animation.finished.then(cleanUp, cleanUp)
}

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
