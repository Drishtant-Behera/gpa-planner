/**
 * Reads text copied from Genesis: the Gradebook page, or a transcript. Pure functions; the text never
 * leaves the browser, and only course names and grades are kept from it.
 */
import { letterForPercent } from '../engine/gpa';
import { GRADE_LEVELS, type GradeLevel, type SchoolConfig } from '../schools/types';
import { matchCourse } from './match';

export interface ImportRow {
  /** The course name as Genesis shows it. */
  name: string;
  year: GradeLevel;
  /** null when the catalog has no such course; the student picks one. */
  courseId: string | null;
  majorId?: string;
  final: string | null;
  periods: (string | null)[];
}

export interface Imported {
  kind: 'gradebook' | 'transcript';
  rows: ImportRow[];
  /** Marking periods that have grades but haven't ended, so the grades can still change. */
  unfinished: { period: number; ends: string }[];
  /** A transcript's current school year: its courses are used, but not its grades, which aren't final yet. */
  currentYear: GradeLevel | null;
}

/** Reads either kind of page. `year` is the student's grade now, which the gradebook doesn't say. */
export function readGenesis(school: SchoolConfig, text: string, year: GradeLevel, today: Date): Imported | null {
  const lines = text.replace(/\r/g, '').replace(/\u00a0/g, ' ').split('\n');
  const result = lines.some((l) => COURSE_LINE.test(l)) ? readGradebook(school, lines, year, today) : readTranscript(school, lines, today);
  return result.rows.length > 0 ? result : null;
}

/** "FY | English 11, Honors" or "Q2 | Health Education 11". */
const COURSE_LINE = /^\s*(?:FY|[A-Z]{1,2}\d)\s*\|\s*(\S.*?)\s*$/;
/** One grade box, in order: "91.60 (A)", a bare "91.60", "---", or the note for a period the course skips. */
const GRADE_BOX = /(\d{1,3}\.\d{2})(?:\s*\(([A-F][+-]?)\))?|---|\[This course does not[^\]]*\]/g;

/** Days counted from July 1, so September comes before January. */
function schoolDay(month: number, day: number): number {
  return ((month + 5) % 12) * 31 + day;
}

function readGradebook(school: SchoolConfig, lines: string[], year: GradeLevel, today: Date): Imported {
  const rows: ImportRow[] = [];
  const ends = new Map<number, string>();
  const isOver = (period: number) => {
    const [m = 0, d = 0] = (ends.get(period) ?? '').split('/').map(Number);
    return m > 0 && schoolDay(today.getMonth() + 1, today.getDate()) > schoolDay(m, d);
  };

  const starts = lines.flatMap((l, i) => (COURSE_LINE.test(l) ? [i] : []));
  starts.forEach((start, n) => {
    const name = COURSE_LINE.exec(lines[start] ?? '')?.[1] ?? '';
    const block = lines.slice(start + 1, starts[n + 1]).join('\n');
    const headers = [...block.matchAll(/\bMP(\d)\b(?!\])(?:\s+\d{1,2}\/\d{1,2} to (\d{1,2}\/\d{1,2}))?/g)].filter((h) => Number(h[1]) <= school.markingPeriods);
    for (const h of headers) if (h[2]) ends.set(Number(h[1]), h[2]);

    const boxes = [...block.matchAll(GRADE_BOX)].map((b) => {
      if (!b[1]) return null;
      return school.letters.some((l) => l.letter === b[2]) ? (b[2] as string) : letterForPercent(school, Number(b[1]));
    });
    // Normally one box per marking period and then FG. Some browsers leave out the skipped periods,
    // so then the boxes belong to the periods named in the header.
    const slots = boxes.length > school.markingPeriods ? Array.from({ length: school.markingPeriods }, (_, i) => i + 1) : headers.map((h) => Number(h[1]));
    const periods = Array<string | null>(school.markingPeriods).fill(null);
    slots.forEach((p, i) => (periods[p - 1] = boxes[i] ?? null));

    // FG is a running average until the course's last marking period is over.
    const ran = headers.map((h) => Number(h[1]));
    const finished = ran.length > 0 && ran.every((p) => periods[p - 1] && isOver(p));
    const final = finished ? (boxes[slots.length] ?? null) : null;
    if (final || periods.some((l) => l)) rows.push(makeRow(school, name, year, final, periods));
  });

  const unfinished = [...ends]
    .filter(([p]) => !isOver(p) && rows.some((r) => r.periods[p - 1]))
    .map(([period, end]) => ({ period, ends: end }));
  return { kind: 'gradebook', rows, unfinished, currentYear: null };
}

function makeRow(school: SchoolConfig, name: string, year: GradeLevel, final: string | null, periods: (string | null)[]): ImportRow {
  const match = matchCourse(school, name, year);
  return { name, year, courseId: match?.courseId ?? null, ...(match?.majorId ? { majorId: match.majorId } : {}), final, periods };
}

/** "Grade 09 Year 2024-25", or just "09 2024-25" in some PDF viewers. */
const YEAR_HEADER = /(?:^|\s)(09|9|10|11|12)\s+(?:Year\s+)?\d{2}(\d{2})-(\d{2})(?!\d)/g;
const LETTER = /^[A-F][+-]?$/;

/**
 * Courses are read cell by cell: a name, then its letter, then its credits. The years can sit side by
 * side (two courses on one line) or one after the other, depending on the PDF viewer.
 */
function readTranscript(school: SchoolConfig, lines: string[], today: Date): Imported {
  const rows: ImportRow[] = [];
  let currentYear: GradeLevel | null = null;
  let years: GradeLevel[] = [];
  let last: ImportRow | null = null;
  for (const line of lines) {
    const headers = [...line.matchAll(YEAR_HEADER)].flatMap((h) => {
      const g = Number(h[1]) as GradeLevel;
      // "2026-27" runs until the end of June 2027.
      if (today < new Date(2000 + Number(h[3]), 6, 1)) currentYear = g;
      return GRADE_LEVELS.includes(g) ? [g] : [];
    });
    if (headers.length > 0) {
      years = headers;
      last = null;
      continue;
    }
    if (years.length === 0) continue;
    if (/^\s*(GPA|Cumulative|Weighted|Test Scores)\b/i.test(line)) last = null;

    // Put each letter-and-credits pair, and each wide gap, on its own; then walk through the cells.
    const cells = line
      .replace(/(?:^|\s)([A-F][+-]?)\s+(\d{1,2}\.\d{3})(?!\d)/g, '\t$1\t')
      .split(/\t|\s{3,}/)
      .map((c) => c.trim())
      .filter(Boolean);
    const isName = (c: string) => /[a-z]{3}/i.test(c);
    const names = cells.filter(isName);
    cells.forEach((cell, i) => {
      if (LETTER.test(cell)) {
        if (last && last.final === null && school.letters.some((l) => l.letter === cell)) last.final = cell;
        return;
      }
      if (!isName(cell)) return;
      const column = names.indexOf(cell);
      const listed = years.length > 1 && names.length < years.length ? years.find((y) => sameYear(school, cell, y)) : undefined;
      const year = listed ?? years[Math.min(column, years.length - 1)] ?? years[0];
      if (!year) return;
      const row = makeRow(school, cell, year, null, Array<null>(school.markingPeriods).fill(null));
      // Without a letter right after it, an unknown name is just other text on the page.
      if (row.courseId === null && !LETTER.test(cells[i + 1] ?? '')) return;
      rows.push(row);
      last = row;
    });
  }
  for (const row of rows) if (row.year === currentYear) row.final = null;
  return { kind: 'transcript', rows, unfinished: [], currentYear };
}

function sameYear(school: SchoolConfig, name: string, year: GradeLevel): boolean {
  const id = matchCourse(school, name, year)?.courseId;
  return school.courses.some((c) => c.id === id && c.grade === year);
}
