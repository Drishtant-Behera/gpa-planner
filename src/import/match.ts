/** Finds the catalog course for a name as Genesis writes it, e.g. "US History 1, Honors" or a cut-off "Manufacturing Engineering & Automa". */
import { CAREER_MAJOR } from '../plan/plan';
import type { GradeLevel, SchoolConfig } from '../schools/types';

const ROMAN: Record<string, string> = { i: '1', ii: '2', iii: '3', iv: '4' };
/** Genesis cuts long names off at about 34 characters. Only names this long may match by their beginning. */
const MAYBE_CUT = 30;

export function plainName(name: string): string {
  return name
    .toLowerCase()
    .replace(/\([^)]*(\)|$)/g, ' ') // (H), (DCC), and a cut-off "(DC"
    .replace(/&/g, ' and ')
    .replace(/college prep/g, 'cp')
    .replace(/pre-calculus/g, 'precalculus')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
    .split(' ')
    .map((w) => ROMAN[w] ?? w)
    .join(' ');
}

export interface Match {
  courseId: string;
  /** Set when the name is a career major. */
  majorId?: string;
}

export function matchCourse(school: SchoolConfig, name: string, year: GradeLevel): Match | null {
  const wanted = plainName(name);
  if (!wanted) return null;
  const cut = name.trim().length >= MAYBE_CUT;
  const same = (n: string) => plainName(n) === wanted;
  const starts = (n: string) => cut && plainName(n).startsWith(wanted);

  const courses = school.courses.filter((c) => c.subject !== CAREER_MAJOR);
  const inYear = courses.filter((c) => c.grade === year);
  for (const test of [same, starts]) {
    const found = [...inYear, ...courses].find((c) => [c.name, ...c.otherNames].some(test));
    if (found) return { courseId: found.id };
  }

  const block = school.courses.find((c) => c.subject === CAREER_MAJOR && c.grade === year);
  const majorName = wanted.replace(/ (9|10|11|12)$/, '');
  const major = school.careerMajors.find((m) =>
    [m.name, ...m.otherNames].some((n) => plainName(n) === majorName || (cut && plainName(n).startsWith(majorName))),
  );
  return block && major ? { courseId: block.id, majorId: major.id } : null;
}
