/**
 * East Brunswick Magnet School (Middlesex County Magnet Schools, NJ).
 *
 * The grading rules below were worked out from a real transcript and reproduce its GPAs to the
 * decimal; the transcript itself is private and is NOT in this repo. Anything not checked that way, or
 * against an official document, is marked unverified and listed in assumptions, and the UI says so.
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
  { id: 'Standard', label: 'General (no level listed)', bonus: 0, verified: true, note: 'The School Profile calls this level General and lists no bonus for it.' },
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

  // Points: A+ through B+ are verified against a real transcript. B and below are the common scale, not
  // verified. Cutoffs: the School Profiles for 2021 and 2025-26 and Edison Academy's for 2026-27 all agree.
  letters: [
    { letter: 'A+', points: 4.3, pointsVerified: true, minPercent: 98, cutoffVerified: true },
    { letter: 'A', points: 4.0, pointsVerified: true, minPercent: 92, cutoffVerified: true },
    { letter: 'A-', points: 3.7, pointsVerified: true, minPercent: 90, cutoffVerified: true },
    { letter: 'B+', points: 3.3, pointsVerified: true, minPercent: 86, cutoffVerified: true },
    { letter: 'B', points: 3.0, pointsVerified: false, minPercent: 82, cutoffVerified: true },
    { letter: 'B-', points: 2.7, pointsVerified: false, minPercent: 80, cutoffVerified: true },
    { letter: 'C+', points: 2.3, pointsVerified: false, minPercent: 76, cutoffVerified: true },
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
      label: 'East Brunswick Vocational and Technical School profile (the school\'s former name)',
      url: 'https://files-backend.assets.thrillshare.com/documents/asset/uploaded_file/1584/Wtsd/26685512-6623-4c45-a1c7-862a14214306/2_School_Profile.pdf?disposition=inline',
      used: 'A second check of the percent-to-letter scale. It matches.',
    },
    {
      label: 'Edison Academy Magnet School profile 2026-27 (same district)',
      url: 'https://resources.finalsite.net/images/v1788968635/mcvtsnet/jnxj6ey7whsracoy539h/SchoolProfile2026-2027.pdf',
      used: 'A third check of the percent-to-letter scale. It matches.',
    },
    {
      label: 'New Jersey graduation rules, N.J.A.C. 6A:8',
      url: 'https://nj.gov/education/code/current/title6a/chap8.pdf',
      used: 'Credits follow class time across the year, so a half-year course is worth half of a full-year one. With the block schedule in the School Profile, this also gives 20 credits for the 12th-grade career major: every year adds up to 40.',
    },
  ],

  assumptions: [
    'B and lower: the school publishes the letters but not their points. We use the usual scale, which continues the pattern of the grades we did check (A 4.0, A- 3.7, B+ 3.3).',
    'A failing grade gets no level bonus.',
    'Every career major gets the same +0.25. We checked this for one major.',
  ],
  notIncluded: 'College courses taken outside school, such as at Middlesex College, are not included.',
};
