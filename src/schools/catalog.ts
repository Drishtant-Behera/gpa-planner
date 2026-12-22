/**
 * Turns a school's catalog CSVs (data/<school>/courses.csv and career-majors.csv) into typed courses.
 * Every school's CSVs use the same columns, so this code is shared. A bad row stops the load with a
 * message naming the row, so a typo in a CSV fails the tests instead of shipping.
 */
import { parseCsvRecords } from './csv';
import { CONFIDENCES, GRADE_LEVELS, type CareerMajor, type Confidence, type Course, type GradeLevel } from './types';

const COURSE_COLUMNS = ['Grade', 'Course', 'Other names', 'Level', 'Credits', 'Marking periods', 'Subject', 'Dual credit', 'Confidence', 'Notes'];
const MAJOR_COLUMNS = ['Major', 'Other names', 'Credits 9', 'Credits 10', 'Credits 11', 'Credits 12', 'Confidence', 'Admission', 'Track', 'Notes'];

/** "Biology with Lab Honors" -> "biology-with-lab-honors". */
export function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

function fail(file: string, row: number, message: string): never {
  throw new Error(`${file}, row ${row}: ${message}`);
}

function readGrade(value: string, file: string, row: number): GradeLevel {
  const n = Number(value);
  if (!GRADE_LEVELS.includes(n as GradeLevel)) fail(file, row, `grade "${value}" is not 9-12`);
  return n as GradeLevel;
}

/** Blank -> null; otherwise a positive number. */
function readCredits(value: string, file: string, row: number): number | null {
  if (value === '') return null;
  const n = Number(value);
  if (!Number.isFinite(n) || n <= 0) fail(file, row, `credits "${value}" is not a positive number`);
  return n;
}

function readPeriods(value: string, file: string, row: number): number {
  if (!/^[1-9]$/.test(value)) fail(file, row, `marking periods "${value}" is not a whole number from 1 to 9`);
  return Number(value);
}

function readConfidence(value: string, file: string, row: number): Confidence {
  if (!CONFIDENCES.includes(value as Confidence)) fail(file, row, `confidence "${value}" is not one of ${CONFIDENCES.join(', ')}`);
  return value as Confidence;
}

function readBool(value: string, file: string, row: number): boolean {
  const v = value.toUpperCase();
  if (v === 'TRUE') return true;
  if (v === 'FALSE' || v === '') return false;
  return fail(file, row, `"${value}" is not TRUE or FALSE`);
}

/** "A; B" -> ["A", "B"]. */
function readList(value: string): string[] {
  return value
    .split(';')
    .map((s) => s.trim())
    .filter((s) => s !== '');
}

export function parseCourses(csv: string, levelIds: readonly string[], file = 'courses.csv'): Course[] {
  const seen = new Set<string>();
  return parseCsvRecords(csv, COURSE_COLUMNS).map((r, i) => {
    const row = i + 2; // +1 for the header, +1 because spreadsheets count from 1
    const name = r['Course'] ?? '';
    if (!name) fail(file, row, 'course name is blank');
    const level = r['Level'] ?? '';
    if (!levelIds.includes(level)) fail(file, row, `level "${level}" is not one of ${levelIds.join(', ')}`);
    const grade = readGrade(r['Grade'] ?? '', file, row);
    const id = `${grade}-${slugify(name)}`;
    if (seen.has(id)) fail(file, row, `"${name}" appears twice in grade ${grade}`);
    seen.add(id);
    const course: Course = {
      id,
      name,
      otherNames: readList(r['Other names'] ?? ''),
      grade,
      level,
      subject: r['Subject'] ?? '',
      credits: readCredits(r['Credits'] ?? '', file, row),
      ...(r['Marking periods'] ? { markingPeriods: readPeriods(r['Marking periods'], file, row) } : {}),
      dualCredit: readBool(r['Dual credit'] ?? '', file, row),
      confidence: readConfidence(r['Confidence'] ?? '', file, row),
    };
    if (r['Notes']) course.note = r['Notes'];
    return course;
  });
}

export function parseCareerMajors(csv: string, file = 'career-majors.csv'): CareerMajor[] {
  const seen = new Set<string>();
  return parseCsvRecords(csv, MAJOR_COLUMNS).map((r, i) => {
    const row = i + 2;
    const name = r['Major'] ?? '';
    if (!name) fail(file, row, 'major name is blank');
    const id = slugify(name);
    if (seen.has(id)) fail(file, row, `"${name}" appears twice`);
    seen.add(id);
    const major: CareerMajor = {
      id,
      name,
      otherNames: readList(r['Other names'] ?? ''),
      credits: {
        9: readCredits(r['Credits 9'] ?? '', file, row),
        10: readCredits(r['Credits 10'] ?? '', file, row),
        11: readCredits(r['Credits 11'] ?? '', file, row),
        12: readCredits(r['Credits 12'] ?? '', file, row),
      },
      confidence: readConfidence(r['Confidence'] ?? '', file, row),
      admission: r['Admission'] ?? '',
      track: r['Track'] ?? '',
    };
    if (r['Notes']) major.note = r['Notes'];
    return major;
  });
}
