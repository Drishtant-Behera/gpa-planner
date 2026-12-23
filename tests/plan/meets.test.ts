import { describe, expect, it } from 'vitest';
import { createPlan, meetsIn, nextUngraded, plannedCourse, removeCourse, restoreCourse, setGrade } from '../../src/plan/plan';
import { ebms } from '../../src/schools/ebms/config';

// Made-up student.
const start = createPlan(ebms, 11, ebms.careerMajors[0]!.id, 'CP');
const at = (subject: string) => start.years[11].findIndex((e) => plannedCourse(ebms, start, e).subject === subject);
const pe = at('PE');
const health = at('Health');

describe('PE and Health split the year', () => {
  it('lets both be graded until one is', () => {
    for (const slot of [0, 1, 2, 3]) {
      expect(meetsIn(ebms, start, 11, pe, slot)).toBe(true);
      expect(meetsIn(ebms, start, 11, health, slot)).toBe(true);
    }
  });
  it('gives Health one marking period and PE the other three', () => {
    const plan = setGrade(start, 11, health, 1, 'A');
    expect([0, 1, 2, 3].map((s) => meetsIn(ebms, plan, 11, health, s))).toEqual([false, true, false, false]);
    expect([0, 1, 2, 3].map((s) => meetsIn(ebms, plan, 11, pe, s))).toEqual([true, false, true, true]);
  });
  it('never blocks full-year courses, final grades, or a grade already typed', () => {
    let plan = setGrade(start, 11, health, 1, 'A');
    plan = setGrade(plan, 11, pe, 1, 'B+');
    expect(meetsIn(ebms, plan, 11, pe, 1)).toBe(true);
    expect(meetsIn(ebms, plan, 11, 0, 1)).toBe(true);
    expect(meetsIn(ebms, plan, 11, health, 'final')).toBe(true);
  });
  it('skips the course that is off when moving to the next grade', () => {
    const plan = setGrade(start, 11, health, 1, 'A');
    expect(nextUngraded(plan.years[11], pe - 1, 1, (i) => meetsIn(ebms, plan, 11, i, 1))).not.toBe(pe);
  });
});

describe('removing a course', () => {
  it('can be undone, with its grades and place kept', () => {
    const plan = setGrade(start, 11, 2, 0, 'B+');
    const entry = plan.years[11][2]!;
    const without = removeCourse(plan, 11, 2);
    expect(without.years[11]).toHaveLength(plan.years[11].length - 1);
    expect(without.years[11]).not.toContain(entry);
    expect(restoreCourse(without, 11, 2, entry)).toEqual(plan);
  });
});
