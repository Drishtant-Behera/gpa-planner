/**
 * The GPA engine: pure functions, no page code, the same for every school.
 *
 *   quality points = credits x (letter points + level bonus)    (weighted)
 *   quality points = credits x  letter points                    (unweighted)
 *   GPA            = total quality points / total credits attempted, rounded half-up
 *
 * A marking-period grade counts right away, for credits x (periods / school.markingPeriods).
 */
import { add, div, formatFixed, fromDecimal, frac, isZero, mul, roundHalfUp, toNumber, ZERO, type Fraction } from './fraction';
import type { Course, LetterGrade, Level, SchoolConfig } from '../schools/types';

/** One graded piece of a course: a final grade, or the grade for some of its marking periods. */
export interface Attempt {
  /** The course's full credits. */
  credits: number;
  /** A Level id from the school config. */
  level: string;
  letter: string;
  /**
   * How many marking periods this grade covers. Leave it out for a final grade (the whole course).
   * A grade for 1 of 4 marking periods counts for a quarter of the credits.
   */
  periods?: number;
  /** Marking periods the course runs for, when it isn't the whole year. PE runs for 3, so each counts for a third. */
  outOf?: number;
}

/** Running totals, kept exact. Add totals from several years to get a cumulative GPA. */
export interface Totals {
  attempted: Fraction;
  weightedQP: Fraction;
  unweightedQP: Fraction;
}

export interface GpaValue {
  /** Total quality points, unrounded. */
  qualityPoints: number;
  /** Rounded half-up to the school's decimals; null when nothing has been attempted. */
  gpa: number | null;
  /** The GPA as exact text with the school's decimals, e.g. "3.8063"; null when nothing has been attempted. */
  text: string | null;
}

export interface GpaResult {
  attempted: number;
  weighted: GpaValue;
  unweighted: GpaValue;
}

export const EMPTY_TOTALS: Totals = { attempted: ZERO, weightedQP: ZERO, unweightedQP: ZERO };

export function findLetter(school: SchoolConfig, letter: string): LetterGrade {
  const found = school.letters.find((l) => l.letter === letter);
  if (!found) throw new Error(`${school.shortName}: unknown letter grade "${letter}"`);
  return found;
}

export function findLevel(school: SchoolConfig, levelId: string): Level {
  const found = school.levels.find((l) => l.id === levelId);
  if (!found) throw new Error(`${school.shortName}: unknown course level "${levelId}"`);
  return found;
}

/** The credits an attempt counts for: all of them for a final grade, a share for marking periods. */
export function attemptedCredits(school: SchoolConfig, attempt: Attempt): Fraction {
  if (!(attempt.credits > 0)) throw new Error(`Credits must be positive, got ${attempt.credits}`);
  const credits = fromDecimal(attempt.credits);
  if (attempt.periods === undefined) return credits;
  const { periods } = attempt;
  const outOf = attempt.outOf ?? school.markingPeriods;
  if (!Number.isInteger(periods) || periods < 1 || periods > outOf) {
    throw new Error(`periods must be a whole number from 1 to ${outOf}, got ${periods}`);
  }
  return mul(credits, frac(BigInt(periods), BigInt(outOf)));
}

/** Weighted and unweighted points per credit for one letter at one level. */
export function pointsFor(school: SchoolConfig, levelId: string, letter: string): { weighted: Fraction; unweighted: Fraction } {
  const grade = findLetter(school, letter);
  const level = findLevel(school, levelId);
  const unweighted = fromDecimal(grade.points);
  const getsBonus = !grade.failing || school.failingGetsBonus.value;
  const weighted = getsBonus ? add(unweighted, fromDecimal(level.bonus)) : unweighted;
  return { weighted, unweighted };
}

export function addTotals(...all: Totals[]): Totals {
  return all.reduce(
    (sum, t) => ({
      attempted: add(sum.attempted, t.attempted),
      weightedQP: add(sum.weightedQP, t.weightedQP),
      unweightedQP: add(sum.unweightedQP, t.unweightedQP),
    }),
    EMPTY_TOTALS,
  );
}

export function totalsOf(school: SchoolConfig, attempts: readonly Attempt[]): Totals {
  return addTotals(
    ...attempts.map((a) => {
      const credits = attemptedCredits(school, a);
      const points = pointsFor(school, a.level, a.letter);
      return {
        attempted: credits,
        weightedQP: mul(credits, points.weighted),
        unweightedQP: mul(credits, points.unweighted),
      };
    }),
  );
}

/** Totals someone already added up, such as the term totals printed on a transcript. */
export function totalsFromNumbers(t: { attempted: number; weightedQP: number; unweightedQP: number }): Totals {
  return {
    attempted: fromDecimal(t.attempted),
    weightedQP: fromDecimal(t.weightedQP),
    unweightedQP: fromDecimal(t.unweightedQP),
  };
}

function gpaValue(qp: Fraction, attempted: Fraction, decimals: number): GpaValue {
  if (isZero(attempted)) return { qualityPoints: toNumber(qp), gpa: null, text: null };
  const exact = div(qp, attempted);
  return {
    qualityPoints: toNumber(qp),
    gpa: toNumber(roundHalfUp(exact, decimals)),
    text: formatFixed(exact, decimals),
  };
}

export function gpaOf(school: SchoolConfig, totals: Totals): GpaResult {
  return {
    attempted: toNumber(totals.attempted),
    weighted: gpaValue(totals.weightedQP, totals.attempted, school.roundingDecimals),
    unweighted: gpaValue(totals.unweightedQP, totals.attempted, school.roundingDecimals),
  };
}

/** Shortcut: the GPA of a list of attempts. */
export function computeGpa(school: SchoolConfig, attempts: readonly Attempt[]): GpaResult {
  return gpaOf(school, totalsOf(school, attempts));
}

/** An attempt for a catalog course. Throws if the catalog doesn't know the course's credits. */
export function attemptFor(course: Course, letter: string, periods?: number): Attempt {
  if (course.credits === null) {
    throw new Error(`"${course.name}" has no known credits (${course.confidence}); enter them by hand`);
  }
  const attempt: Attempt = { credits: course.credits, level: course.level, letter };
  if (periods !== undefined) attempt.periods = periods;
  if (course.markingPeriods !== undefined) attempt.outOf = course.markingPeriods;
  return attempt;
}

/** The letter a percentage earns on the school's scale (rounded to a whole number first if the school does that). */
export function letterForPercent(school: SchoolConfig, percent: number): string {
  if (!Number.isFinite(percent) || percent < 0) throw new Error(`Not a percentage: ${percent}`);
  const p = school.roundsPercents ? toNumber(roundHalfUp(fromDecimal(percent), 0)) : percent;
  const found = school.letters.find((l) => p >= l.minPercent);
  if (!found) throw new Error(`${school.shortName}: no letter for ${percent}%`);
  return found.letter;
}

/** Plain-language reasons a result depends on rules that are not verified yet, for the UI to show. */
export function unverifiedRulesUsed(school: SchoolConfig, attempts: readonly Attempt[]): string[] {
  const reasons = new Set<string>();
  for (const a of attempts) {
    const grade = findLetter(school, a.letter);
    const level = findLevel(school, a.level);
    if (!grade.pointsVerified) reasons.add(`Points for ${grade.letter} are not verified yet.`);
    if (!level.verified) reasons.add(`The ${level.label} bonus (+${level.bonus}) is not verified yet.`);
    if (grade.failing && !school.failingGetsBonus.verified) {
      reasons.add(`Whether a failing grade keeps its level bonus is not verified yet.`);
    }
  }
  return [...reasons];
}
