const round = (value: number): number => Math.round(value * 100) / 100

/** A point at `degrees` clockwise from 12 o'clock, `radius` away from (center, center). */
export function polar(center: number, radius: number, degrees: number): { x: number; y: number } {
  const radians = ((degrees - 90) * Math.PI) / 180
  return {
    x: round(center + radius * Math.cos(radians)),
    y: round(center + radius * Math.sin(radians)),
  }
}

function point(center: number, radius: number, degrees: number): string {
  const { x, y } = polar(center, radius, degrees)
  return `${x} ${y}`
}

/**
 * SVG path of one slice in a ring of `count` slices, clockwise from 12 o'clock.
 * `inner` = 0 gives a pizza wedge; a positive one gives a ring segment. `gap` is in degrees.
 * The center defaults to (outer, outer), so the ring fits a box of 2 × outer.
 */
export function slicePath(
  index: number,
  count: number,
  outer: number,
  inner: number,
  gap = 0,
  center = outer,
): string {
  const step = 360 / count
  const start = index * step + gap / 2
  const end = (index + 1) * step - gap / 2
  const large = end - start > 180 ? 1 : 0
  const outerArc = `M ${point(center, outer, start)} A ${outer} ${outer} 0 ${large} 1 ${point(center, outer, end)}`
  if (inner <= 0) return `${outerArc} L ${center} ${center} Z`
  return `${outerArc} L ${point(center, inner, end)} A ${inner} ${inner} 0 ${large} 0 ${point(center, inner, start)} Z`
}
