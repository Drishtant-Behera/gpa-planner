/**
 * The shape every school config must follow.
 *
 * A school is DATA: its grading rules plus its course catalog. The GPA engine (src/engine/) works the
 * same for every school and only reads this shape, so adding a school means adding a config, not
 * changing the engine.
 */

export type GradeLevel = 9 | 10 | 11 | 12;
export const GRADE_LEVELS: readonly GradeLevel[] = [9, 10, 11, 12];

/** How sure we are about a course's GPA treatment. Shown in the UI; anything below Published is flagged. */
export type Confidence = 'Confirmed' | 'Published' | 'Inferred' | 'Ask counselor';
export const CONFIDENCES: readonly Confidence[] = ['Confirmed', 'Published', 'Inferred', 'Ask counselor'];

/** One letter grade on the school's scale. */
export interface LetterGrade {
  letter: string;
  /** Unweighted quality points, written as the school writes them (e.g. 4.3). */
  points: number;
  /** True only when the points were checked against a real transcript or an official document. */
  pointsVerified: boolean;
  /** Lowest percentage that earns this letter. */
  minPercent: number;
  /** False when sources disagree about where this letter starts. */
  cutoffVerified: boolean;
  /** True for the failing grade. */
  failing?: boolean;
}

/** A course level, such as AP or Honors, and the bonus it adds to a grade's points in the weighted GPA. */
export interface Level {
  id: string;
  label: string;
  bonus: number;
  verified: boolean;
  note?: string;
}

export interface Course {
  /** Stable id, made from the grade and name. Saved plans refer to courses by this id. */
  id: string;
  name: string;
  /** Older or shorter names students may type or paste (e.g. from Genesis). */
  otherNames: readonly string[];
  /** The grade the catalog lists the course in. Students may still take it in another grade. */
  grade: GradeLevel;
  /** A Level id from SchoolConfig.levels. */
  level: string;
  subject: string;
  /** Credits for the full course; null when unknown. */
  credits: number | null;
  /** How many marking periods the course runs for, when it isn't the whole year (PE 3, Health 1). */
  markingPeriods?: number;
  dualCredit: boolean;
  confidence: Confidence;
  note?: string;
}

export interface CareerMajor {
  id: string;
  name: string;
  otherNames: readonly string[];
  /** Credits the career-major block is worth in each grade; null when unknown. */
  credits: Readonly<Record<GradeLevel, number | null>>;
  confidence: Confidence;
  admission: string;
  track: string;
  note?: string;
}

export interface Source {
  label: string;
  url?: string;
  /** What was taken from it. */
  used: string;
}

export interface SchoolConfig {
  id: string;
  name: string;
  shortName: string;
  location: string;
  catalogYear: string;
  /** Best to worst. */
  letters: readonly LetterGrade[];
  levels: readonly Level[];
  /** Whether a failing grade still earns its level's bonus. */
  failingGetsBonus: { value: boolean; verified: boolean };
  /** GPAs are rounded half-up (3.80625 -> 3.8063) to this many decimals. */
  roundingDecimals: number;
  /** Marking periods in a year. A grade counts for credits / this number, unless the course sets its own. */
  markingPeriods: number;
  /** Whether a percentage is rounded half-up to a whole number before it becomes a letter. */
  roundsPercents: boolean;
  /** Lowest percentage the school records. */
  minimumPercent: number;
  courses: readonly Course[];
  /** What a new plan is pre-filled with: one course per subject, at the level the student picks from `levels`.
   * A subject without that level uses the first of `levels` it does have. */
  starting: { levels: readonly string[]; subjects: Readonly<Record<GradeLevel, readonly string[]>> };
  careerMajors: readonly CareerMajor[];
  sources: readonly Source[];
  /** What the app assumes because no source says, shown in the UI. */
  assumptions: readonly string[];
  /** What the app leaves out, shown in the UI. */
  notIncluded: string;
}
