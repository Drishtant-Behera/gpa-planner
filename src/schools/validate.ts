/**
 * Checks a school config for mistakes the type system can't catch. Every school must pass this (a test
 * runs it on all of them), so a broken config can't ship.
 */
import { GRADE_LEVELS, type SchoolConfig } from './types';

/** Returns a list of problems; an empty list means the config is fine. */
export function validateSchool(school: SchoolConfig): string[] {
  const problems: string[] = [];
  const say = (msg: string) => problems.push(`${school.shortName}: ${msg}`);

  // Letters: best to worst, one failing grade at the end, sensible numbers.
  const letters = school.letters;
  if (letters.length === 0) say('has no letter grades');
  const seenLetters = new Set<string>();
  letters.forEach((l, i) => {
    if (seenLetters.has(l.letter)) say(`letter ${l.letter} appears twice`);
    seenLetters.add(l.letter);
    if (!(l.points >= 0)) say(`letter ${l.letter} has negative points`);
    const next = letters[i + 1];
    if (next && !(next.minPercent < l.minPercent)) say(`letters must go best to worst: ${next.letter} starts at or above ${l.letter}`);
    if (next && !(next.points <= l.points)) say(`${next.letter} is worth more points than ${l.letter}`);
  });
  const failing = letters.filter((l) => l.failing);
  if (failing.length !== 1) say(`needs exactly one failing letter, has ${failing.length}`);
  else if (letters[letters.length - 1] !== failing[0]) say('the failing letter must be the last one');
  if (letters.length > 0 && letters[letters.length - 1]?.minPercent !== 0) say('the last letter must start at 0%');

  // Levels.
  const levelIds = new Set<string>();
  for (const level of school.levels) {
    if (levelIds.has(level.id)) say(`level ${level.id} appears twice`);
    levelIds.add(level.id);
    if (!(level.bonus >= 0)) say(`level ${level.id} has a negative bonus`);
  }

  // Courses.
  const courseIds = new Set<string>();
  for (const c of school.courses) {
    if (courseIds.has(c.id)) say(`course id ${c.id} appears twice`);
    courseIds.add(c.id);
    if (!levelIds.has(c.level)) say(`course "${c.name}" has unknown level ${c.level}`);
    if (c.markingPeriods !== undefined && c.markingPeriods > school.markingPeriods) say(`course "${c.name}" has more marking periods than the year`);
    if (c.credits === null && c.confidence !== 'Ask counselor') {
      say(`course "${c.name}" has no credits, so its confidence must be "Ask counselor"`);
    }
  }
  if (school.starting.levels.length === 0) say('has no starting levels');
  for (const id of school.starting.levels) if (!levelIds.has(id)) say(`starting level ${id} is unknown`);
  for (const grade of GRADE_LEVELS) {
    for (const subject of school.starting.subjects[grade]) {
      if (!school.courses.some((c) => c.grade === grade && c.subject === subject)) say(`grade ${grade} has no ${subject} course to start with`);
    }
  }
  if (!levelIds.has('Career major') && school.careerMajors.length > 0) {
    say('has career majors but no "Career major" level');
  }

  if (!Number.isInteger(school.roundingDecimals) || school.roundingDecimals < 0) say('roundingDecimals must be a whole number >= 0');
  if (!Number.isInteger(school.markingPeriods) || school.markingPeriods < 1) say('markingPeriods must be a whole number >= 1');
  if (school.sources.length === 0) say('lists no sources');

  return problems;
}

