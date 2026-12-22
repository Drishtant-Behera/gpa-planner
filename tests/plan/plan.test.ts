/** A made-up student. Expected GPAs were worked out by hand in the comments, not by the engine. */
import { describe, expect, it } from 'vitest';
import { addCourse, attemptsOf, createPlan, nextUngraded, plannedCourse, readCredits, removeCourse, setCredits, setGrade, summarize, swapCourse, type Plan } from '../../src/plan/plan';
import { parsePlan } from '../../src/plan/storage';
import { ebms } from '../../src/schools/ebms/config';
import type { GradeLevel } from '../../src/schools/types';

const at = (plan: Plan, grade: GradeLevel, subject: string) =>
  plan.years[grade].findIndex((e) => plannedCourse(ebms, plan, e).subject === subject);

function sample(): Plan {
  let p = createPlan(ebms, 10, 'culinary-arts', 'CP');
  p = setGrade(p, 9, at(p, 9, 'English'), 'final', 'A');
  p = setGrade(p, 9, at(p, 9, 'Health'), 'final', 'A+');
  p = setGrade(p, 9, at(p, 9, 'Career major'), 'final', 'B+');
  return p;
}

describe('a new plan', () => {
  it('starts with College Prep courses and the major filled in', () => {
    const p = createPlan(ebms, 9, 'culinary-arts', 'CP');
    const courses = p.years[9].map((e) => plannedCourse(ebms, p, e));
    expect(courses.map((c) => c.name)).toEqual([
      'English 9 CP', 'Algebra I CP', 'Biology with Lab CP', 'World History CP', 'Spanish I CP', 'Phys Ed 9', 'Health 9', 'Culinary Arts',
    ]);
    expect(courses.at(-1)).toMatchObject({ credits: 10, confidence: 'Published' });
    expect(summarize(ebms, p).cumulative.weighted.text).toBeNull();
  });

  it('can start at Honors, using College Prep where a subject has no Honors course', () => {
    const p = createPlan(ebms, 11, 'dance', 'Honors');
    const names = (g: GradeLevel) => p.years[g].map((e) => plannedCourse(ebms, p, e).name);
    expect(names(9).slice(0, 5)).toEqual(['English 9 Honors', 'Geometry Honors', 'Biology with Lab Honors', 'World History Honors', 'Spanish I CP']);
    expect(names(11).slice(0, 4)).toEqual(['English 11 Honors', 'Statistics Honors', 'Physics with Lab CP', 'US History I Honors']);
  });

  it('shows the less certain of the course and the major, with its reason', () => {
    const p = createPlan(ebms, 12, 'artificial-intelligence-and-robotics', 'CP');
    const major = plannedCourse(ebms, p, p.years[12][at(p, 12, 'Career major')]!);
    expect(major).toMatchObject({ credits: 20, confidence: 'Inferred' });
    expect(major.note).toMatch(/not in the 2025-26 profile/);
  });
});

describe('GPA of a plan', () => {
  it('adds up final grades', () => {
    // weighted: 5 x 4.25 + 1.25 x 4.3 + 10 x 3.55 = 62.125; / 16.25 = 3.82307...
    // unweighted: 5 x 4 + 1.25 x 4.3 + 10 x 3.3 = 58.375; / 16.25 = 3.59230...
    const { cumulative } = summarize(ebms, sample());
    expect([cumulative.attempted, cumulative.weighted.text, cumulative.unweighted.text]).toEqual([16.25, '3.8231', '3.5923']);
  });

  it('counts a marking period as a quarter of the credits', () => {
    // plus 1.25 credits of CP A-: weighted (62.125 + 1.25 x 3.95) / 17.5 = 3.83214...; unweighted (58.375 + 4.625) / 17.5 = 3.6
    let p = sample();
    p = setGrade(p, 10, at(p, 10, 'English'), 0, 'A-');
    const s = summarize(ebms, p);
    expect([s.cumulative.weighted.text, s.cumulative.unweighted.text]).toEqual(['3.8321', '3.6000']);
    expect(s.years[1]?.gpa.weighted.text).toBe('3.9500');
  });

  it('uses the final grade instead of marking periods once there is one', () => {
    let p = setGrade(createPlan(ebms, 9, 'dance', 'CP'), 9, 0, 0, 'C');
    p = setGrade(p, 9, 0, 'final', 'A');
    expect(attemptsOf(ebms, p, p.years[9][0]!)).toEqual([{ credits: 5, level: 'CP', letter: 'A' }]);
  });

  it('leaves out years after the current grade', () => {
    const p = setGrade(sample(), 11, 0, 'final', 'F');
    expect(summarize(ebms, p).cumulative.weighted.text).toBe('3.8231');
  });

  it('does not count a course until its credits are known', () => {
    let p = addCourse(ebms, createPlan(ebms, 12, 'dance', 'CP'), 12, '12-ap-music-theory');
    const i = p.years[12].length - 1;
    p = setGrade(p, 12, i, 'final', 'A');
    expect(summarize(ebms, p).cumulative.attempted).toBe(0);
    expect(summarize(ebms, setCredits(p, 12, i, 5)).cumulative.weighted.text).toBe('5.0000');
  });
});

describe('editing', () => {
  it('keeps grades when a course is swapped', () => {
    const p = swapCourse(sample(), 9, 0, '9-english-9-honors');
    // English is now Honors: (5 x 4.5 + 5.375 + 35.5) / 16.25 = 3.9
    expect(summarize(ebms, p).cumulative.weighted.text).toBe('3.9000');
  });

  it('drops typed credits when a course is swapped, and removes courses', () => {
    const p = swapCourse(setCredits(sample(), 9, 0, 2), 9, 0, '9-english-9-honors');
    expect(p.years[9][0]).not.toHaveProperty('credits');
    expect(removeCourse(p, 9, 0).years[9]).toHaveLength(7);
  });

  it('finds the next course without a grade, wrapping round', () => {
    const p = sample();
    expect(nextUngraded(p.years[9], 0, 'final')).toBe(1);
    expect(nextUngraded(p.years[9], 7, 'final')).toBe(1);
    const done = p.years[9].reduce((q, _, i) => setGrade(q, 9, i, 'final', 'A'), p);
    expect(nextUngraded(done.years[9], 7, 'final')).toBeNull();
  });

  it('reads typed credits strictly', () => {
    expect(['5', '3.75', '0', '', '-1', '1e1', '41', 'x'].map(readCredits)).toEqual([5, 3.75, null, null, null, null, null, null]);
  });
});

describe('saved plans', () => {
  it('come back the same', () => {
    const p = setCredits(sample(), 9, 0, 2.5);
    expect(parsePlan(ebms, JSON.stringify(p))).toEqual(p);
  });

  it('are ignored when damaged, and lose only the parts that make no sense', () => {
    expect(parsePlan(ebms, '{oops')).toBeNull();
    expect(parsePlan(ebms, 'null')).toBeNull();
    expect(parsePlan(ebms, JSON.stringify({ ...sample(), majorId: 'wizardry' }))).toBeNull();
    const p = sample();
    const odd = { ...p, years: { ...p.years, 9: [{ courseId: 'gone' }, { courseId: '9-health-9', final: 'Z' }] } };
    expect(parsePlan(ebms, JSON.stringify(odd))?.years[9]).toEqual([{ courseId: '9-health-9', final: null, periods: [null, null, null, null] }]);
  });
});
