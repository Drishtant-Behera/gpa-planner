/**
 * Checks the engine against a REAL transcript, which must never be committed (this repo is public).
 *
 * The grades live in fixtures/private/real-transcript.json, which .gitignore keeps out of git.
 * Locally: create that file (format in fixtures/private/README.md). In GitHub Actions: the workflow
 * writes it from the REAL_TRANSCRIPT_FIXTURE secret. With no file, this test is skipped.
 *
 * Failure messages here never include the numbers, because Actions logs of a public repo are public.
 */
import { describe, expect, it } from 'vitest';
import { addTotals, gpaOf, totalsFromNumbers, totalsOf, type Attempt, type Totals } from '../../src/engine/gpa';
import { getSchool } from '../../src/schools';

interface Expected {
  attempted?: number;
  weightedQP?: number;
  weightedGpa?: string;
  unweightedQP?: number;
  unweightedGpa?: string;
}

interface RealFixture {
  school: string;
  years: { label: string; courses: Attempt[]; expect: Expected }[];
  /** Terms given only as totals, e.g. a current marking period. */
  extraTotals?: { label: string; attempted: number; weightedQP: number; unweightedQP: number }[];
  cumulative: Expected;
}

const files = import.meta.glob<RealFixture>('../../fixtures/private/real-transcript.json', { eager: true, import: 'default' });
const fixture = Object.values(files)[0];

/** Compares without ever printing the values. */
function check(label: string, totals: Totals, school: ReturnType<typeof getSchool>, e: Expected) {
  const r = gpaOf(school, totals);
  const results: [string, boolean][] = [];
  if (e.attempted !== undefined) results.push(['credits attempted', r.attempted === e.attempted]);
  if (e.weightedQP !== undefined) results.push(['weighted quality points', r.weighted.qualityPoints === e.weightedQP]);
  if (e.weightedGpa !== undefined) results.push(['weighted GPA', r.weighted.text === e.weightedGpa]);
  if (e.unweightedQP !== undefined) results.push(['unweighted quality points', r.unweighted.qualityPoints === e.unweightedQP]);
  if (e.unweightedGpa !== undefined) results.push(['unweighted GPA', r.unweighted.text === e.unweightedGpa]);
  expect(results.length, `${label}: the fixture expects nothing`).toBeGreaterThan(0);
  for (const [what, ok] of results) expect(ok, `${label}: ${what} does not match the transcript`).toBe(true);
}

describe.skipIf(!fixture)('real transcript (private fixture)', () => {
  it('reproduces every year and the cumulative GPA exactly', () => {
    const f = fixture as RealFixture;
    const school = getSchool(f.school);
    const all: Totals[] = [];
    for (const year of f.years) {
      const totals = totalsOf(school, year.courses);
      check(year.label, totals, school, year.expect);
      all.push(totals);
    }
    for (const extra of f.extraTotals ?? []) all.push(totalsFromNumbers(extra));
    check('cumulative', addTotals(...all), school, f.cumulative);
  });
});
