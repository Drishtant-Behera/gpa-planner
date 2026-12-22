/**
 * East Brunswick Magnet School (Middlesex County Magnet Schools, NJ).
 *
 * The grading rules below were worked out from a real transcript and reproduce its GPAs to the
 * decimal; the transcript itself is private and is NOT in this repo. Anything not checked that way, or
 * against an official document, is marked unverified and listed in openQuestions, and the UI says so.
 *
 * The course catalog lives in data/ebms/*.csv (edit those, not this file).
 */
import coursesCsv from '../../../data/ebms/courses.csv?raw';
import careerMajorsCsv from '../../../data/ebms/career-majors.csv?raw';
import { parseCareerMajors, parseCourses } from '../catalog';
import type { Level, SchoolConfig } from '../types';

const levels: Level[] = [
  { id: 'AP', label: 'AP', bonus: 1.0, verified: true },
  { id: 'Honors', label: 'Honors', bonus: 0.5, verified: true },
  { id: 'CP', label: 'College Prep', bonus: 0.25, verified: true },
  { id: 'Standard', label: 'Standard (no level listed)', bonus: 0, verified: false, note: 'No level is listed for these courses; assumed no bonus.' },
  { id: 'PE', label: 'Physical Education', bonus: 0, verified: true, note: 'Counts in GPA, with no bonus.' },
  { id: 'Health', label: 'Health', bonus: 0, verified: true, note: 'Counts in GPA, with no bonus.' },
  {
    id: 'Career major',
    label: 'Career major',
    bonus: 0.25,
    verified: true,
    note: 'Counted like College Prep. Checked for Manufacturing Engineering and Automation; assumed the same for other majors.',
  },
];

export const ebms: SchoolConfig = {
  id: 'ebms',
  name: 'East Brunswick Magnet School',
  shortName: 'EBMS',
  location: 'East Brunswick, NJ',
  catalogYear: '2025-26',

  // Points: A+ through B+ are verified against a real transcript. B and below are the common scale,
  // not verified yet. Cutoffs: the 2025-26 School Profile; a 2023 syllabus puts B+ at 87
  // and C+ at 77. The Genesis gradebook confirms B+ at 86; C+ is still open.
  letters: [
    { letter: 'A+', points: 4.3, pointsVerified: true, minPercent: 98, cutoffVerified: true },
    { letter: 'A', points: 4.0, pointsVerified: true, minPercent: 92, cutoffVerified: true },
    { letter: 'A-', points: 3.7, pointsVerified: true, minPercent: 90, cutoffVerified: true },
    { letter: 'B+', points: 3.3, pointsVerified: true, minPercent: 86, cutoffVerified: true },
    { letter: 'B', points: 3.0, pointsVerified: false, minPercent: 82, cutoffVerified: true },
    { letter: 'B-', points: 2.7, pointsVerified: false, minPercent: 80, cutoffVerified: true },
    { letter: 'C+', points: 2.3, pointsVerified: false, minPercent: 76, cutoffVerified: false },
    { letter: 'C', points: 2.0, pointsVerified: false, minPercent: 72, cutoffVerified: true },
    { letter: 'C-', points: 1.7, pointsVerified: false, minPercent: 70, cutoffVerified: true },
    { letter: 'D', points: 1.0, pointsVerified: false, minPercent: 65, cutoffVerified: true },
    { letter: 'F', points: 0, pointsVerified: false, minPercent: 0, cutoffVerified: true, failing: true },
  ],
  levels,
  failingGetsBonus: { value: false, verified: false },
  roundingDecimals: 4,
  markingPeriods: 4,
  roundsPercents: true, // seen in the Genesis gradebook
  minimumPercent: 50,

  courses: parseCourses(coursesCsv, levels.map((l) => l.id), 'data/ebms/courses.csv'),
  // The usual subjects each year. Students pick a starting level, then swap single courses.
  // Seniors choose their own electives, so 12th grade starts with just the required courses.
  starting: {
    levels: ['CP', 'Honors'],
    subjects: {
      9: ['English', 'Math', 'Science', 'Social studies', 'World language', 'PE', 'Health', 'Career major'],
      10: ['English', 'Math', 'Science', 'World language', 'PE', 'Health', 'Career major'],
      11: ['English', 'Math', 'Science', 'Social studies', 'PE', 'Health', 'Career major'],
      12: ['English', 'Social studies', 'PE', 'Health', 'Career major'],
    },
  },
  careerMajors: parseCareerMajors(careerMajorsCsv, 'data/ebms/career-majors.csv'),

  sources: [
    {
      label: 'East Brunswick Magnet School, School Profile 2025-26',
      url: 'https://resources.finalsite.net/images/v1767884777/mcvtsnet/phktq4unfwkk4ta4te3c/25-26SchoolProfile1.pdf',
      used: 'Course list by grade and level, the percent-to-letter scale, the minimum grade of 50, and that grades are weighted (+0.25 CP, +0.5 Honors, +1.0 AP).',
    },
    {
      label: 'A real EBMS transcript (private, not published)',
      used: 'Letter points A+ to B+, bonuses, credits (core 5, PE 3.75, Health 1.25, career major 10 and 15), marking-period credit, and 4-decimal half-up rounding. The GPAs it shows are reproduced exactly.',
    },
    {
      label: 'The Genesis gradebook (private, not published)',
      used: 'That percentages are rounded before they become letters, that 86 is a B+, and that Health runs for one marking period.',
    },
    {
      label: 'An EBMS Algebra I syllabus (2023)',
      used: 'Only to note that it puts the B+ and C+ cutoffs at 87 and 77.',
    },
  ],

  openQuestions: [
    'What are B and lower grades worth? B = 3.0, B- = 2.7, C+ = 2.3, C = 2.0, C- = 1.7, D = 1.0 are assumed.',
    'Is 76 a C+ or a C? The 2025-26 profile and a 2023 syllabus disagree.',
    'Do courses with no level listed (e.g. English 9) get any bonus? Assumed none.',
    'Does a failing grade keep its level bonus? Assumed not.',
    'Do all career majors, including School of the Arts, get the +0.25? Checked for one major only.',
    'How many credits is the 12th-grade career major (Blocks 3 & 4)? 20 is a guess.',
    'How many credits are Visual Arts, AP Music Theory, AP Art & Design and the half-year electives?',
    'How do marking-period grades combine into the final grade? Do midterms or finals count?',
    'Do Middlesex College courses taken outside school count toward GPA?',
  ],
};
