/**
 * GPA engine tests with a MADE-UP student. Never put a real student's grades in this repo; the real
 * transcript test lives in tests/private/ and reads a gitignored fixture.
 *
 * The expected numbers were worked out by hand (and with Python's exact fractions), not by this engine.
 */
import { describe, expect, it } from 'vitest';
import {
  addTotals,
  attemptFor,
  computeGpa,
  gpaOf,
  letterForPercent,
  pointsFor,
  totalsFromNumbers,
  totalsOf,
  unverifiedRulesUsed,
  type Attempt,
} from '../../src/engine/gpa';
import { toNumber } from '../../src/engine/fraction';
import { ebms } from '../../src/schools/ebms/config';
import type { GradeLevel } from '../../src/schools/types';

function course(name: string, grade: GradeLevel) {
  const found = ebms.courses.find((c) => c.name === name && c.grade === grade);
  if (!found) throw new Error(`No course "${name}" in grade ${grade}`);
  return found;
}

// Sample Student (made up). 9th grade, final grades.
const ninth: Attempt[] = [
  attemptFor(course('English 9 CP', 9), 'B'), //                5 x 3.25 = 16.25
  attemptFor(course('Algebra I CP', 9), 'A-'), //               5 x 3.95 = 19.75
  attemptFor(course('Biology with Lab Honors', 9), 'A+'), //    5 x 4.80 = 24
  attemptFor(course('World History', 9), 'C+'), //              5 x 2.30 = 11.5   (Standard, no bonus)
  attemptFor(course('Spanish I CP', 9), 'A'), //                5 x 4.25 = 21.25  (dual credit, no extra)
  attemptFor(course('Phys Ed 9', 9), 'B+'), //               3.75 x 3.30 = 12.375
  attemptFor(course('Health 9', 9), 'A-'), //                1.25 x 3.70 = 4.625
  attemptFor(course('Career major (Block 4)', 9), 'A'), //     10 x 4.25 = 42.5
];

// 10th grade, first marking period only: a quarter of each course's credits, but a third of PE's (it runs for 3 periods).
const tenthMp1: Attempt[] = [
  attemptFor(course('English 10 Honors', 10), 'A', 1), //               1.25 x 4.50 = 5.625
  attemptFor(course('Geometry CP', 10), 'B+', 1), //                    1.25 x 3.55 = 4.4375
  attemptFor(course('Chemistry with Lab Honors', 10), 'B', 1), //       1.25 x 3.50 = 4.375
  attemptFor(course('Spanish II CP', 10), 'A+', 1), //                  1.25 x 4.55 = 5.6875
  attemptFor(course('Physical Education 10', 10), 'A', 1), //           1.25 x 4.00 = 5
  attemptFor(course('Career major (Blocks 1 & 2A)', 10), 'A-', 1), //   3.75 x 3.95 = 14.8125
];

describe('GPA of a made-up student', () => {
  it('9th grade: 40 credits, weighted 3.8063 (an exact half, rounded up), unweighted 3.5875', () => {
    const r = computeGpa(ebms, ninth);
    expect(r.attempted).toBe(40);
    expect(r.weighted.qualityPoints).toBe(152.25);
    expect(r.weighted.text).toBe('3.8063'); // exactly 3.80625
    expect(r.weighted.gpa).toBe(3.8063);
    expect(r.unweighted.qualityPoints).toBe(143.5);
    expect(r.unweighted.text).toBe('3.5875');
  });

  it('10th grade marking period 1: each course counts for its share', () => {
    const r = computeGpa(ebms, tenthMp1);
    expect(r.attempted).toBe(10);
    expect(r.weighted.qualityPoints).toBe(39.9375);
    expect(r.weighted.text).toBe('3.9938');
    expect(r.unweighted.qualityPoints).toBe(37.125);
    expect(r.unweighted.text).toBe('3.7125');
  });

  it('cumulative GPA counts the current marking period right away', () => {
    const r = gpaOf(ebms, addTotals(totalsOf(ebms, ninth), totalsOf(ebms, tenthMp1)));
    expect(r.attempted).toBe(50);
    expect(r.weighted.text).toBe('3.8438'); // (152.25 + 39.9375) / 50 = 3.84375
    expect(r.unweighted.text).toBe('3.6125'); // (143.5 + 37.125) / 50
  });

  it('adding totals someone already summed gives the same answer', () => {
    const summed = totalsFromNumbers({ attempted: 10, weightedQP: 39.9375, unweightedQP: 37.125 });
    const a = gpaOf(ebms, addTotals(totalsOf(ebms, ninth), summed));
    const b = gpaOf(ebms, addTotals(totalsOf(ebms, ninth), totalsOf(ebms, tenthMp1)));
    expect(a).toEqual(b);
  });

  it('has no GPA before anything is graded', () => {
    const r = computeGpa(ebms, []);
    expect(r.attempted).toBe(0);
    expect(r.weighted.gpa).toBeNull();
    expect(r.unweighted.text).toBeNull();
  });
});

describe('EBMS rules', () => {
  const points = (level: string, letter: string) => {
    const p = pointsFor(ebms, level, letter);
    return [toNumber(p.weighted), toNumber(p.unweighted)];
  };

  it('A+ is 4.3, also in the unweighted GPA', () => {
    expect(points('Standard', 'A+')).toEqual([4.3, 4.3]);
  });

  it('adds AP +1.0, Honors +0.5, CP +0.25 and career major +0.25', () => {
    expect(points('AP', 'A')).toEqual([5, 4]);
    expect(points('Honors', 'A')).toEqual([4.5, 4]);
    expect(points('CP', 'A')).toEqual([4.25, 4]);
    expect(points('Career major', 'A')).toEqual([4.25, 4]);
  });

  it('gives PE and Health no bonus, but they still count', () => {
    expect(points('PE', 'A+')).toEqual([4.3, 4.3]);
    expect(points('Health', 'B+')).toEqual([3.3, 3.3]);
    const r = computeGpa(ebms, [{ credits: 3.75, level: 'PE', letter: 'A' }]);
    expect(r.attempted).toBe(3.75);
  });

  it('gives dual-credit courses no extra bonus beyond their level', () => {
    const dual = course('Spanish I CP', 9);
    expect(dual.dualCredit).toBe(true);
    expect(computeGpa(ebms, [attemptFor(dual, 'A')]).weighted.text).toBe('4.2500');
  });

  it('gives a failing grade no bonus (assumed, flagged as unverified)', () => {
    expect(points('AP', 'F')).toEqual([0, 0]);
    expect(points('Honors', 'D')).toEqual([1.5, 1]);
    expect(unverifiedRulesUsed(ebms, [{ credits: 5, level: 'AP', letter: 'F' }])).toContain(
      'Whether a failing grade keeps its level bonus is not verified yet.',
    );
  });

  it('counts marking periods as a share of the credits', () => {
    const half = computeGpa(ebms, [{ credits: 5, level: 'CP', letter: 'A', periods: 2 }]);
    expect(half.attempted).toBe(2.5);
    expect(() => computeGpa(ebms, [{ credits: 5, level: 'CP', letter: 'A', periods: 5 }])).toThrow();
    expect(() => computeGpa(ebms, [{ credits: 5, level: 'CP', letter: 'A', periods: 0 }])).toThrow();
    // Health runs for one marking period, so that one grade is the whole course.
    expect(computeGpa(ebms, [attemptFor(course('Health 9', 9), 'A', 1)]).attempted).toBe(1.25);
    expect(() => attemptFor(course('Health 9', 9), 'A', 2) && computeGpa(ebms, [attemptFor(course('Health 9', 9), 'A', 2)])).toThrow();
  });

  it('refuses unknown letters and levels, and courses with unknown credits', () => {
    expect(() => computeGpa(ebms, [{ credits: 5, level: 'CP', letter: 'E' }])).toThrow(/unknown letter/);
    expect(() => computeGpa(ebms, [{ credits: 5, level: 'IB', letter: 'A' }])).toThrow(/unknown course level/);
    expect(() => attemptFor(course('AP Music Theory', 12), 'A')).toThrow(/no known credits/);
  });

  it('turns percentages into letters on the 2025-26 profile scale', () => {
    const cases: [number, string][] = [
      [100, 'A+'], [98, 'A+'], [97.5, 'A+'], [97.49, 'A'], [92, 'A'], [89.5, 'A-'], [89.49, 'B+'], [86, 'B+'], [109, 'A+'],
      [85.49, 'B'], [82, 'B'], [80, 'B-'], [76, 'C+'], [72, 'C'], [70, 'C-'], [65, 'D'], [64.4, 'F'], [50, 'F'],
    ];
    for (const [percent, letter] of cases) expect(letterForPercent(ebms, percent), `${percent}%`).toBe(letter);
  });

  it('flags results that rely on unverified rules', () => {
    expect(unverifiedRulesUsed(ebms, [{ credits: 5, level: 'Honors', letter: 'A' }])).toEqual([]);
    expect(unverifiedRulesUsed(ebms, [{ credits: 5, level: 'Standard', letter: 'B' }])).toEqual([
      'Points for B are not verified yet.',
      'The Standard (no level listed) bonus (+0) is not verified yet.',
    ]);
  });
});
