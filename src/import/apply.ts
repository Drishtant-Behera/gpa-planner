/** Puts imported courses and grades into a student's plan. */
import { findCourse, newEntry, type Entry, type Plan } from '../plan/plan';
import type { GradeLevel, SchoolConfig } from '../schools/types';
import type { Imported, ImportRow } from './genesis';

/** A year whose transcript grades are all final is complete, so it replaces what was there. */
export function replacesYear(imported: Imported, year: GradeLevel): boolean {
  const rows = imported.rows.filter((r) => r.year === year);
  return imported.kind === 'transcript' && rows.length > 0 && rows.every((r) => r.final !== null);
}

export function applyImport(school: SchoolConfig, plan: Plan, imported: Imported, skipPeriods: readonly number[] = []): Plan {
  const years = { ...plan.years };
  let { grade, majorId } = plan;
  for (const year of new Set(imported.rows.map((r) => r.year))) {
    const rows = imported.rows.filter((r) => r.year === year && r.courseId !== null);
    const entries: Entry[] = replacesYear(imported, year) ? [] : [...years[year]];
    const claimed = new Set<number>();
    for (const row of rows) {
      const courseId = row.courseId as string;
      const subject = findCourse(school, courseId).subject;
      // Fill in the same course if it's there; otherwise swap the course in that subject; otherwise add it.
      let at = entries.findIndex((e, i) => !claimed.has(i) && e.courseId === courseId);
      if (at < 0) {
        at = entries.findIndex(
          (e, i) => !claimed.has(i) && findCourse(school, e.courseId).subject === subject && !rows.some((r) => r.courseId === e.courseId),
        );
      }
      if (at < 0) at = entries.length;
      claimed.add(at);
      const old = entries[at];
      const base = old?.courseId === courseId ? old : { ...newEntry(school, courseId), final: old?.final ?? null, periods: old?.periods ?? newEntry(school, courseId).periods };
      entries[at] = {
        ...base,
        final: row.final ?? base.final,
        periods: base.periods.map((l, i) => (skipPeriods.includes(i + 1) ? l : (row.periods[i] ?? l))),
      };
      if (row.majorId) majorId = row.majorId;
      if (year > grade) grade = year;
    }
    years[year] = entries;
  }
  return { ...plan, grade, majorId, years };
}

/** Subjects in the plan that the pasted gradebook didn't include, such as PE while Health is running. */
export function missingFrom(school: SchoolConfig, plan: Plan, rows: readonly ImportRow[], year: GradeLevel): Entry[] {
  const found = new Set(rows.flatMap((r) => (r.courseId ? [findCourse(school, r.courseId).subject] : [])));
  return plan.years[year].filter((e) => !found.has(findCourse(school, e.courseId).subject));
}
