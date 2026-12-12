const round = (value: number): number => Math.round(value * 100) / 100

function point(center: number, radius: number, degrees: number): string {
  const radians = ((degrees - 90) * Math.PI) / 180
  return `${round(center + radius * Math.cos(radians))} ${round(center + radius * Math.sin(radians))}`
}

/**
 * SVG path of one slice in a ring of `count` slices, clockwise from 12 o'clock.
 * `inner` = 0 gives a pizza wedge; a positive one gives a ring segment. `gap` is in degrees.
 */
export function slicePath(
  index: number,
  count: number,
  outer: number,
  inner: number,
  gap = 0,
): string {
  const center = outer
  const step = 360 / count
  const start = index * step + gap / 2
  const end = (index + 1) * step - gap / 2
  const large = end - start > 180 ? 1 : 0
  const outerArc = `M ${point(center, outer, start)} A ${outer} ${outer} 0 ${large} 1 ${point(center, outer, end)}`
  if (inner <= 0) return `${outerArc} L ${center} ${center} Z`
  return `${outerArc} L ${point(center, inner, end)} A ${inner} ${inner} 0 ${large} 0 ${point(center, inner, start)} Z`
}
