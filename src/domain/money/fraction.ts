/** Exact rational number on bigint. All money math goes through it — no floats (see CLAUDE.md → Деньги). */
export interface Fraction {
  readonly n: bigint
  readonly d: bigint
}

const abs = (x: bigint): bigint => (x < 0n ? -x : x)

function gcd(a: bigint, b: bigint): bigint {
  let x = abs(a)
  let y = abs(b)
  while (y !== 0n) {
    const rest = x % y
    x = y
    y = rest
  }
  return x
}

/** Builds a normalized fraction. Throws on a non-integer number, so floats can't sneak in. */
export function frac(numerator: bigint | number, denominator: bigint | number = 1n): Fraction {
  let n = BigInt(numerator)
  let d = BigInt(denominator)
  if (d === 0n) throw new RangeError('Fraction denominator must not be zero')
  if (d < 0n) {
    n = -n
    d = -d
  }
  const g = gcd(n, d)
  return g > 1n ? { n: n / g, d: d / g } : { n, d }
}

export const ZERO: Fraction = frac(0)

export const add = (a: Fraction, b: Fraction): Fraction => frac(a.n * b.d + b.n * a.d, a.d * b.d)

export const sub = (a: Fraction, b: Fraction): Fraction => frac(a.n * b.d - b.n * a.d, a.d * b.d)

export const mul = (a: Fraction, b: Fraction): Fraction => frac(a.n * b.n, a.d * b.d)

export function div(a: Fraction, b: Fraction): Fraction {
  if (b.n === 0n) throw new RangeError('Division by zero')
  return frac(a.n * b.d, a.d * b.n)
}

export function sum(values: Iterable<Fraction>): Fraction {
  let total = ZERO
  for (const value of values) total = add(total, value)
  return total
}

export function compare(a: Fraction, b: Fraction): -1 | 0 | 1 {
  const left = a.n * b.d
  const right = b.n * a.d
  if (left < right) return -1
  return left > right ? 1 : 0
}

export const max = (a: Fraction, b: Fraction): Fraction => (compare(a, b) >= 0 ? a : b)

export const min = (a: Fraction, b: Fraction): Fraction => (compare(a, b) <= 0 ? a : b)

export const isZero = (a: Fraction): boolean => a.n === 0n

/** Largest integer ≤ value. */
export function floor(a: Fraction): bigint {
  const quotient = a.n / a.d
  return a.n < 0n && quotient * a.d !== a.n ? quotient - 1n : quotient
}

/** Smallest integer ≥ value. */
export const ceil = (a: Fraction): bigint => -floor(frac(-a.n, a.d))

/** For display only — never feed the result back into money math. */
export const toNumber = (a: Fraction): number => Number(a.n) / Number(a.d)
