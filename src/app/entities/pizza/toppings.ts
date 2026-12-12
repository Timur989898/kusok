import { polar } from '@/app/shared/lib/geometry'

/** A topping shape in the pizza's own coordinates (viewBox 0 0 200 200), flat colors only. */
export type Topping =
  | {
      readonly kind: 'circle'
      readonly x: number
      readonly y: number
      readonly r: number
      readonly fill: string
    }
  | {
      readonly kind: 'ellipse'
      readonly x: number
      readonly y: number
      readonly rx: number
      readonly ry: number
      readonly rotate: number
      readonly fill: string
    }
  | {
      readonly kind: 'rect'
      readonly x: number
      readonly y: number
      readonly w: number
      readonly h: number
      readonly rx: number
      readonly rotate: number
      readonly fill: string
    }
  | {
      readonly kind: 'path'
      readonly d: string
      readonly x: number
      readonly y: number
      readonly rotate: number
      readonly fill?: string
      readonly stroke?: string
    }

export const PIZZA = {
  center: 100,
  /** Crust edge. */
  outer: 94,
  /** Where sauce and cheese end and the crust starts. */
  base: 79,
  /** Gap between slices, in degrees: the cut. */
  gap: 1.5,
} as const

const SLICE_DEGREES = 45

/** Where toppings sit inside a slice: [share of the base radius, share of the slice angle]. */
const SPOTS: readonly (readonly [number, number])[] = [
  [0.3, 0.5],
  [0.54, 0.26],
  [0.56, 0.74],
  [0.8, 0.34],
  [0.8, 0.68],
]

type Shape = (x: number, y: number, rotate: number) => Topping[]

const c = (token: string): string => `var(--c-${token})`

const SHAPES = {
  mozzarella: (x, y) => [{ kind: 'circle', x, y, r: 7.5, fill: c('mozzarella') }],
  basil: (x, y, rotate) => [{ kind: 'ellipse', x, y, rx: 5.5, ry: 2.8, rotate, fill: c('basil') }],
  pepperoni: (x, y) => [{ kind: 'circle', x, y, r: 7, fill: c('pepperoni') }],
  mushroom: (x, y, rotate) => [
    {
      kind: 'path',
      d: `M ${x - 2} ${y} h 4 v 5 h -4 Z`,
      x,
      y,
      rotate,
      fill: c('mushroom-stem'),
    },
    {
      kind: 'path',
      d: `M ${x - 6.5} ${y + 1} Q ${x} ${y - 9} ${x + 6.5} ${y + 1} Z`,
      x,
      y,
      rotate,
      fill: c('mushroom'),
    },
  ],
  herb: (x, y) => [{ kind: 'circle', x, y, r: 1.8, fill: c('basil') }],
  chicken: (x, y, rotate) => [
    { kind: 'rect', x: x - 5, y: y - 3.5, w: 10, h: 7, rx: 3, rotate, fill: c('chicken') },
  ],
  onion: (x, y, rotate) => [
    {
      kind: 'path',
      d: `M ${x - 5} ${y} A 5 5 0 0 1 ${x + 5} ${y}`,
      x,
      y,
      rotate,
      stroke: c('onion'),
    },
  ],
  cheddar: (x, y) => [{ kind: 'circle', x, y, r: 7, fill: c('cheddar') }],
  blueCheese: (x, y) => [{ kind: 'circle', x, y, r: 6.5, fill: c('blue-cheese') }],
  pineapple: (x, y, rotate) => [
    { kind: 'rect', x: x - 3.5, y: y - 3, w: 7, h: 6, rx: 1, rotate, fill: c('pineapple') },
  ],
  ham: (x, y, rotate) => [
    { kind: 'rect', x: x - 4, y: y - 3.5, w: 8, h: 7, rx: 1.5, rotate, fill: c('ham') },
  ],
} satisfies Record<string, Shape>

type ShapeName = keyof typeof SHAPES

interface Recipe {
  /** Sauce or cheese under the toppings. */
  readonly base: string
  /** One shape per spot, in SPOTS order; null leaves the spot empty. */
  readonly spots: readonly (ShapeName | null)[]
}

const RECIPES: Readonly<Record<string, Recipe>> = {
  margherita: {
    base: c('sauce'),
    spots: ['mozzarella', 'basil', 'mozzarella', 'mozzarella', 'basil'],
  },
  pepperoni: {
    base: c('cheese'),
    spots: [null, 'pepperoni', 'pepperoni', 'pepperoni', 'pepperoni'],
  },
  mushroom: { base: c('cheese'), spots: ['mushroom', 'herb', 'mushroom', 'mushroom', 'herb'] },
  bbq_chicken: { base: c('bbq'), spots: ['chicken', 'onion', 'chicken', 'chicken', 'onion'] },
  four_cheese: {
    base: c('cheese-pale'),
    spots: ['mozzarella', 'cheddar', 'blueCheese', 'mozzarella', 'blueCheese'],
  },
  hawaiian: { base: c('cheese'), spots: ['pineapple', 'ham', 'pineapple', 'ham', 'pineapple'] },
}

const FALLBACK: Recipe = { base: c('cheese'), spots: [] }

/** Sauce or cheese color of a filling. */
export const baseOf = (filling: string): string => (RECIPES[filling] ?? FALLBACK).base

/** A repeatable 0..1 number: the same pizza always looks the same, in every tab. */
function noise(seed: number): number {
  const value = Math.sin(seed * 12.9898) * 43758.5453
  return value - Math.floor(value)
}

/**
 * Toppings of the slice drawn at `position` (0–7, clockwise from 12 o'clock). Spots get a small
 * repeatable jitter by position and pizza number, so slices don't look stamped from one template.
 */
export function sliceToppings(filling: string, position: number, pizzaNumber: number): Topping[] {
  const recipe = RECIPES[filling] ?? FALLBACK
  const result: Topping[] = []
  recipe.spots.forEach((name, spot) => {
    const place = SPOTS[spot]
    if (!name || !place) return
    const seed = pizzaNumber * 97 + position * 13 + spot * 7
    const radius = (place[0] + (noise(seed) - 0.5) * 0.06) * PIZZA.base
    const share = place[1] + (noise(seed + 1) - 0.5) * 0.1
    const { x, y } = polar(PIZZA.center, radius, (position + share) * SLICE_DEGREES)
    result.push(...SHAPES[name](x, y, Math.round(noise(seed + 2) * 360)))
  })
  return result
}
