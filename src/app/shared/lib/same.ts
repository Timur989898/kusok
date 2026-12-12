/**
 * For `computed((previous) => …)`: hands back the previous array when nothing in it changed,
 * so a component that gets it as a prop doesn't re-render.
 */
export function keepIfSame<T>(
  previous: readonly T[] | undefined,
  next: readonly T[],
): readonly T[] {
  return previous &&
    previous.length === next.length &&
    previous.every((item, index) => item === next[index])
    ? previous
    : next
}
