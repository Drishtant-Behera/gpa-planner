/**
 * Exact fractions, so GPA maths never suffers from floating-point error.
 *
 * Why: computers store most decimals approximately. In JavaScript, (3.80625).toFixed(4) gives
 * "3.8062", but the school rounds 3.80625 half-up to 3.8063. Here every number is a whole-number
 * numerator over a whole-number denominator (BigInt, so they can't overflow), and rounding happens
 * once, exactly, at the end.
 */

export interface Fraction {
  /** Numerator. */
  readonly n: bigint;
  /** Denominator, always > 0. The fraction is always in lowest terms. */
  readonly d: bigint;
}

function gcd(a: bigint, b: bigint): bigint {
  a = a < 0n ? -a : a;
  b = b < 0n ? -b : b;
  while (b !== 0n) [a, b] = [b, a % b];
  return a;
}

export function frac(n: bigint, d: bigint = 1n): Fraction {
  if (d === 0n) throw new Error('Fraction: division by zero');
  if (d < 0n) {
    n = -n;
    d = -d;
  }
  const g = gcd(n, d) || 1n;
  return { n: n / g, d: d / g };
}

export const ZERO: Fraction = frac(0n);

/**
 * The exact value of a decimal as it is written: 4.3 -> 43/10, 3.75 -> 15/4.
 * (The number 4.3 in memory is really 4.29999999999999982236431605997495353221893310546875; reading
 * its shortest written form gets back the 4.3 the school means.)
 */
export function fromDecimal(x: number): Fraction {
  if (!Number.isFinite(x)) throw new Error(`Fraction: ${x} is not a finite number`);
  const text = String(x);
  if (/e/i.test(text)) throw new Error(`Fraction: ${x} is too large or too small to read as a decimal`);
  const negative = text.startsWith('-');
  const [whole = '0', decimals = ''] = (negative ? text.slice(1) : text).split('.');
  const n = BigInt(whole + decimals) * (negative ? -1n : 1n);
  return frac(n, 10n ** BigInt(decimals.length));
}

export function add(a: Fraction, b: Fraction): Fraction {
  return frac(a.n * b.d + b.n * a.d, a.d * b.d);
}

export function mul(a: Fraction, b: Fraction): Fraction {
  return frac(a.n * b.n, a.d * b.d);
}

export function div(a: Fraction, b: Fraction): Fraction {
  if (b.n === 0n) throw new Error('Fraction: division by zero');
  return frac(a.n * b.d, a.d * b.n);
}

export function isZero(a: Fraction): boolean {
  return a.n === 0n;
}

export function equals(a: Fraction, b: Fraction): boolean {
  return a.n === b.n && a.d === b.d;
}

/** Nearest JavaScript number, for display and comparisons where exactness no longer matters. */
export function toNumber(a: Fraction): number {
  return Number(a.n) / Number(a.d);
}

/**
 * Rounds half-up to `decimals` places: 3.80625 -> 3.8063, 3.80624 -> 3.8062.
 * (Not "banker's rounding", which would round 3.80625 to the even 3.8062.)
 * Only for numbers >= 0, which every GPA is.
 */
export function roundHalfUp(a: Fraction, decimals: number): Fraction {
  if (a.n < 0n) throw new Error('roundHalfUp: negative numbers are not supported');
  if (!Number.isInteger(decimals) || decimals < 0) throw new Error('roundHalfUp: decimals must be a whole number >= 0');
  const scale = 10n ** BigInt(decimals);
  // floor(a * scale + 1/2), done in whole numbers: floor((2 * n * scale + d) / (2 * d)).
  const rounded = (2n * a.n * scale + a.d) / (2n * a.d);
  return frac(rounded, scale);
}

/** Exact text with exactly `decimals` places, after half-up rounding: 3.80625 -> "3.8063". */
export function formatFixed(a: Fraction, decimals: number): string {
  const r = roundHalfUp(a, decimals);
  const scale = 10n ** BigInt(decimals);
  const scaled = (r.n * scale) / r.d; // exact: r's denominator divides scale
  const whole = scaled / scale;
  if (decimals === 0) return whole.toString();
  const rest = (scaled % scale).toString().padStart(decimals, '0');
  return `${whole}.${rest}`;
}
