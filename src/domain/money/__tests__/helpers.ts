import type { PricedPizza } from '../pizza'

/**
 * Builds a pizza from a slice layout: 8 characters, spaces ignored, "." — free slice,
 * any other character — the id of the person who confirmed it. "AAAA BB.." = 4 slices of A, 2 of B, 2 free.
 */
export function pizza(id: string, halves: string | [string, string], layout: string): PricedPizza {
  const compact = layout.replace(/\s/g, '')
  if (compact.length !== 8) throw new Error(`Layout must have 8 slices, got "${layout}"`)
  const [first, second] = typeof halves === 'string' ? [halves, halves] : halves
  return {
    id,
    halves: [first, second],
    slices: [...compact].map((cell) => (cell === '.' ? null : cell)),
  }
}
