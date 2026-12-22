/**
 * Saves the plan in this browser (localStorage) and nowhere else. Saved text could be old or damaged,
 * so everything is checked on the way in. A plan that can't be read is ignored, never a crash.
 */
import { GRADE_LEVELS, type GradeLevel, type SchoolConfig } from '../schools/types';
import { readCredits, type Entry, type Plan } from './plan';

const KEY = 'gpa-planner:plan';

function isObject(x: unknown): x is Record<string, unknown> {
  return typeof x === 'object' && x !== null && !Array.isArray(x);
}

export function parsePlan(school: SchoolConfig, text: string): Plan | null {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    return null;
  }
  if (!isObject(raw) || raw['version'] !== 1 || raw['schoolId'] !== school.id || !isObject(raw['years'])) return null;
  const grade = raw['grade'] as GradeLevel;
  const majorId = raw['majorId'];
  if (!GRADE_LEVELS.includes(grade) || !school.careerMajors.some((m) => m.id === majorId)) return null;

  const letter = (x: unknown): string | null => (school.letters.some((l) => l.letter === x) ? (x as string) : null);
  const readYear = (list: unknown): Entry[] =>
    (Array.isArray(list) ? list : []).flatMap((e: unknown) => {
      // A course that has left the catalog is dropped; the rest of the plan still loads.
      if (!isObject(e) || !school.courses.some((c) => c.id === e['courseId'])) return [];
      const saved = Array.isArray(e['periods']) ? e['periods'] : [];
      const entry: Entry = {
        courseId: e['courseId'] as string,
        final: letter(e['final']),
        periods: Array.from({ length: school.markingPeriods }, (_, i) => letter(saved[i])),
      };
      const credits = readCredits(String(e['credits'] ?? ''));
      return [credits === null ? entry : { ...entry, credits }];
    });
  const y = raw['years'];
  return {
    version: 1,
    schoolId: school.id,
    grade,
    majorId: majorId as string,
    years: { 9: readYear(y['9']), 10: readYear(y['10']), 11: readYear(y['11']), 12: readYear(y['12']) },
  };
}

export function loadPlan(school: SchoolConfig): Plan | null {
  try {
    const text = localStorage.getItem(KEY);
    return text === null ? null : parsePlan(school, text);
  } catch {
    return null; // storage is blocked
  }
}

/** Returns false when the browser won't save (storage blocked or full), so the page can say so. */
export function savePlan(plan: Plan | null): boolean {
  try {
    if (plan) localStorage.setItem(KEY, JSON.stringify(plan));
    else localStorage.removeItem(KEY);
    return true;
  } catch {
    return false;
  }
}
