/**
 * A student's plan: which courses they take each year and the grades they typed in.
 * Pure functions, no page code. Each change returns a new plan; the GPA maths is all in src/engine/.
 */
import { addTotals, computeGpa, gpaOf, totalsOf, unverifiedRulesUsed, type Attempt, type GpaResult } from '../engine/gpa';
import { CONFIDENCES, GRADE_LEVELS, type CareerMajor, type Confidence, type Course, type GradeLevel, type SchoolConfig } from '../schools/types';

export const CAREER_MAJOR = 'Career major';

/** Where a grade goes: the final grade, or a marking period (0 is the first). */
export type Slot = 'final' | number;

export interface Entry {
  courseId: string;
  /** Credits typed by the student, for courses whose credits the school hasn't confirmed. */
  credits?: number;
  final: string | null;
  /** One letter (or null) for each marking period. */
  periods: readonly (string | null)[];
}

export interface Plan {
  version: 1;
  schoolId: string;
  /** The grade the student is in now. */
  grade: GradeLevel;
  majorId: string;
  years: Readonly<Record<GradeLevel, readonly Entry[]>>;
}

/** A course as this student takes it: the career-major block gets the major's name and credits. */
export interface PlannedCourse {
  name: string;
  subject: string;
  level: string;
  credits: number | null;
  /** Marking periods the course runs for. */
  markingPeriods: number;
  dualCredit: boolean;
  confidence: Confidence;
  note?: string;
  /** True when the student should be able to correct the credits. */
  creditsEditable: boolean;
}

export function newEntry(school: SchoolConfig, courseId: string): Entry {
  return { courseId, final: null, periods: Array<null>(school.markingPeriods).fill(null) };
}

function startingYear(school: SchoolConfig, grade: GradeLevel, level: string): Entry[] {
  return school.starting.subjects[grade].map((subject) => {
    const options = school.courses.filter((c) => c.grade === grade && c.subject === subject);
    const pick = [level, ...school.starting.levels].map((id) => options.find((c) => c.level === id)).find((c) => c) ?? options[0];
    if (!pick) throw new Error(`${school.shortName}: no ${subject} course in grade ${grade}`);
    return newEntry(school, pick.id);
  });
}

export function createPlan(school: SchoolConfig, grade: GradeLevel, majorId: string, level: string): Plan {
  const year = (g: GradeLevel) => startingYear(school, g, level);
  const years = { 9: year(9), 10: year(10), 11: year(11), 12: year(12) };
  return { version: 1, schoolId: school.id, grade, majorId, years };
}

export function findCourse(school: SchoolConfig, id: string): Course {
  const found = school.courses.find((c) => c.id === id);
  if (!found) throw new Error(`${school.shortName}: unknown course "${id}"`);
  return found;
}

export function findMajor(school: SchoolConfig, id: string): CareerMajor {
  const found = school.careerMajors.find((m) => m.id === id);
  if (!found) throw new Error(`${school.shortName}: unknown career major "${id}"`);
  return found;
}

function lessSure(a: Confidence, b: Confidence): Confidence {
  return CONFIDENCES.indexOf(a) > CONFIDENCES.indexOf(b) ? a : b;
}

export function plannedCourse(school: SchoolConfig, plan: Plan, entry: Entry): PlannedCourse {
  const course = findCourse(school, entry.courseId);
  const major = course.subject === CAREER_MAJOR ? findMajor(school, plan.majorId) : undefined;
  const confidence = major ? lessSure(course.confidence, major.confidence) : course.confidence;
  const planned: PlannedCourse = {
    name: major?.name ?? course.name,
    subject: course.subject,
    level: course.level,
    credits: entry.credits ?? (major ? major.credits[course.grade] : course.credits),
    markingPeriods: course.markingPeriods ?? school.markingPeriods,
    dualCredit: course.dualCredit,
    confidence,
    creditsEditable: confidence === 'Ask counselor',
  };
  const note = major && needsChecking(major) ? major.note : course.note;
  if (note) planned.note = note;
  return planned;
}

/** True for courses the UI must flag. */
export function needsChecking(c: { confidence: Confidence }): boolean {
  return c.confidence === 'Inferred' || c.confidence === 'Ask counselor';
}

/** The years that count now: 9th up to the student's grade. */
export function activeYears(plan: Plan): GradeLevel[] {
  return GRADE_LEVELS.filter((g) => g <= plan.grade);
}

/** A final grade counts for the whole course. Without one, each marking period counts for its share. */
export function attemptsOf(school: SchoolConfig, plan: Plan, entry: Entry): Attempt[] {
  const { credits, level, markingPeriods } = plannedCourse(school, plan, entry);
  if (credits === null) return [];
  if (entry.final !== null) return [{ credits, level, letter: entry.final }];
  const letters = entry.periods.filter((l) => l !== null);
  // Never count more than the whole course, even if a grade is typed for every marking period of a shorter one.
  const outOf = Math.max(markingPeriods, letters.length);
  return letters.map((letter) => ({ credits, level, letter, periods: 1, outOf }));
}

export interface PlanSummary {
  cumulative: GpaResult;
  years: { grade: GradeLevel; gpa: GpaResult }[];
  /** Rules this GPA relies on that the school hasn't confirmed. */
  unverified: string[];
}

export function summarize(school: SchoolConfig, plan: Plan): PlanSummary {
  const perYear = activeYears(plan).map((grade) => ({ grade, attempts: plan.years[grade].flatMap((e) => attemptsOf(school, plan, e)) }));
  return {
    cumulative: gpaOf(school, addTotals(...perYear.map((y) => totalsOf(school, y.attempts)))),
    years: perYear.map((y) => ({ grade: y.grade, gpa: computeGpa(school, y.attempts) })),
    unverified: unverifiedRulesUsed(school, perYear.flatMap((y) => y.attempts)),
  };
}

export function gradeIn(entry: Entry, slot: Slot): string | null {
  return slot === 'final' ? entry.final : (entry.periods[slot] ?? null);
}

/**
 * False when a course has no class in a marking period: a short course that already has all its grades, or
 * one of a pair that splits the year (Health runs 1 marking period, PE the other 3) while the other one meets.
 */
export function meetsIn(school: SchoolConfig, plan: Plan, grade: GradeLevel, index: number, slot: Slot): boolean {
  const entries = plan.years[grade];
  const entry = entries[index];
  if (!entry || slot === 'final' || gradeIn(entry, slot) !== null) return true;
  const runs = (e: Entry) => plannedCourse(school, plan, e).markingPeriods;
  const length = runs(entry);
  if (length >= school.markingPeriods) return true;
  if (entry.periods.filter((l) => l !== null).length >= length) return false;
  return !entries.some((e, i) => i !== index && runs(e) + length === school.markingPeriods && gradeIn(e, slot) !== null);
}

function editYear(plan: Plan, grade: GradeLevel, edit: (entries: readonly Entry[]) => Entry[]): Plan {
  return { ...plan, years: { ...plan.years, [grade]: edit(plan.years[grade]) } };
}

function editEntry(plan: Plan, grade: GradeLevel, index: number, edit: (e: Entry) => Entry): Plan {
  return editYear(plan, grade, (entries) => entries.map((e, i) => (i === index ? edit(e) : e)));
}

export function setGrade(plan: Plan, grade: GradeLevel, index: number, slot: Slot, letter: string | null): Plan {
  return editEntry(plan, grade, index, (e) =>
    slot === 'final' ? { ...e, final: letter } : { ...e, periods: e.periods.map((l, i) => (i === slot ? letter : l)) },
  );
}

/** Pass null to go back to the school's own number. */
export function setCredits(plan: Plan, grade: GradeLevel, index: number, credits: number | null): Plan {
  return editEntry(plan, grade, index, ({ credits: _old, ...e }) => (credits === null ? e : { ...e, credits }));
}

/** Swaps the course but keeps the grades, so changing CP to Honors doesn't mean typing them again. */
export function swapCourse(plan: Plan, grade: GradeLevel, index: number, courseId: string): Plan {
  return editEntry(plan, grade, index, (e) => ({ courseId, final: e.final, periods: e.periods }));
}

export function addCourse(school: SchoolConfig, plan: Plan, grade: GradeLevel, courseId: string): Plan {
  return editYear(plan, grade, (entries) => [...entries, newEntry(school, courseId)]);
}

export function removeCourse(plan: Plan, grade: GradeLevel, index: number): Plan {
  return editYear(plan, grade, (entries) => entries.filter((_, i) => i !== index));
}

/** Puts a removed course back where it was, grades included. */
export function restoreCourse(plan: Plan, grade: GradeLevel, index: number, entry: Entry): Plan {
  return editYear(plan, grade, (entries) => [...entries.slice(0, index), entry, ...entries.slice(index)]);
}

/** The next course after `index` with no grade in this slot, wrapping round; null when all are filled in. */
export function nextUngraded(entries: readonly Entry[], index: number, slot: Slot, meets: (index: number) => boolean = () => true): number | null {
  for (let step = 1; step < entries.length; step++) {
    const i = (index + step) % entries.length;
    const e = entries[i];
    if (e && gradeIn(e, slot) === null && meets(i)) return i;
  }
  return null;
}

/** Reads typed credits: a number above 0 and up to 40, or null. */
export function readCredits(text: string): number | null {
  if (!/^\d{1,2}(\.\d{1,3})?$/.test(text.trim())) return null;
  const n = Number(text);
  return n > 0 && n <= 40 ? n : null;
}
