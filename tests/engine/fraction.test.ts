import { describe, expect, it } from 'vitest';
import { add, div, equals, formatFixed, frac, fromDecimal, mul, roundHalfUp, toNumber } from '../../src/engine/fraction';

describe('fractions', () => {
  it('reads decimals exactly as written', () => {
    expect(fromDecimal(4.3)).toEqual(frac(43n, 10n));
    expect(fromDecimal(3.75)).toEqual(frac(15n, 4n));
    expect(fromDecimal(0.3125)).toEqual(frac(5n, 16n));
    expect(fromDecimal(5)).toEqual(frac(5n));
    expect(fromDecimal(-1.5)).toEqual(frac(-3n, 2n));
  });

  it('adds, multiplies and divides exactly', () => {
    // 0.1 + 0.2 is 0.30000000000000004 in plain JavaScript, but exactly 0.3 here.
    expect(equals(add(fromDecimal(0.1), fromDecimal(0.2)), fromDecimal(0.3))).toBe(true);
    expect(mul(fromDecimal(3.75), fromDecimal(3.3))).toEqual(fromDecimal(12.375));
    expect(div(fromDecimal(152.25), fromDecimal(40))).toEqual(frac(609n, 160n)); // 3.80625
  });

  it('keeps fractions in lowest terms with a positive denominator', () => {
    expect(frac(10n, -4n)).toEqual({ n: -5n, d: 2n });
    expect(frac(0n, 7n)).toEqual({ n: 0n, d: 1n });
    expect(() => frac(1n, 0n)).toThrow();
  });
});

describe('half-up rounding', () => {
  it('rounds an exact half up, where toFixed and banker\'s rounding go wrong', () => {
    const x = frac(380625n, 100000n); // 3.80625
    expect((3.80625).toFixed(4)).toBe('3.8062'); // the trap this module exists to avoid
    expect(formatFixed(x, 4)).toBe('3.8063');
    expect(toNumber(roundHalfUp(x, 4))).toBe(3.8063);
    // 3.14625: banker's rounding would give the even 3.1462.
    expect(formatFixed(frac(314625n, 100000n), 4)).toBe('3.1463');
  });

  it('rounds below a half down and above a half up', () => {
    expect(formatFixed(frac(380624n, 100000n), 4)).toBe('3.8062');
    expect(formatFixed(frac(380626n, 100000n), 4)).toBe('3.8063');
    expect(formatFixed(frac(1n, 3n), 4)).toBe('0.3333');
    expect(formatFixed(frac(2n, 3n), 4)).toBe('0.6667');
  });

  it('pads with zeros and carries into the whole number', () => {
    expect(formatFixed(frac(4n), 4)).toBe('4.0000');
    expect(formatFixed(frac(399995n, 100000n), 4)).toBe('4.0000');
    expect(formatFixed(frac(1n, 20n), 2)).toBe('0.05');
    expect(formatFixed(frac(5n, 2n), 0)).toBe('3');
  });

  it('refuses negative numbers', () => {
    expect(() => roundHalfUp(frac(-1n, 2n), 2)).toThrow();
  });
});
