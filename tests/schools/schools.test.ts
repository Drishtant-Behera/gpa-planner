import { describe, expect, it } from 'vitest';
import { parseCsv, parseCsvRecords } from '../../src/schools/csv';
import { parseCourses } from '../../src/schools/catalog';
import { SCHOOLS, getSchool } from '../../src/schools';
import { ebms } from '../../src/schools/ebms/config';
import { GRADE_LEVELS } from '../../src/schools/types';
import { createPlan, plannedCourse } from '../../src/plan/plan';
import { validateSchool } from '../../src/schools/validate';

describe('CSV reader', () => {
  it('handles quotes, doubled quotes, commas in quotes and CRLF', () => {
    expect(parseCsv('a,b\r\n"x, y","say ""hi"""\r\n\r\n')).toEqual([
      ['a', 'b'],
      ['x, y', 'say "hi"'],
    ]);
  });

  it('keeps empty cells and reads a last line with no newline', () => {
    expect(parseCsv('a,,c\n1,2,')).toEqual([
      ['a', '', 'c'],
      ['1', '2', ''],
    ]);
  });

  it('refuses broken files', () => {
    expect(() => parseCsv('a,"b')).toThrow(/never closed/);
    expect(() => parseCsvRecords('a,b\n1', ['a'])).toThrow(/row 2 has 1 cells/);
    expect(() => parseCsvRecords('a,b\n1,2', ['c'])).toThrow(/missing column "c"/);
  });
});

describe('catalog loader', () => {
  const header = 'Grade,Course,Other names,Level,Credits,Marking periods,Subject,Dual credit,Confidence,Notes\n';
  it('names the row with the problem', () => {
    expect(() => parseCourses(header + '9,X,,IB,5,,Math,FALSE,Confirmed,\n', ['CP'])).toThrow(/row 2: level "IB"/);
    expect(() => parseCourses(header + '13,X,,CP,5,,Math,FALSE,Confirmed,\n', ['CP'])).toThrow(/grade "13"/);
    expect(() => parseCourses(header + '9,X,,CP,five,,Math,FALSE,Confirmed,\n', ['CP'])).toThrow(/credits "five"/);
    expect(() => parseCourses(header + '9,X,,CP,5,,Math,FALSE,Sure,\n', ['CP'])).toThrow(/confidence "Sure"/);
    expect(() => parseCourses(header + '9,X,,CP,5,0,Math,FALSE,Confirmed,\n', ['CP'])).toThrow(/marking periods "0"/);
  });
});

describe('every school config', () => {
  for (const school of SCHOOLS) {
    it(`${school.shortName} passes validation`, () => {
      expect(validateSchool(school)).toEqual([]);
    });
  }

  it('can be looked up by id', () => {
    expect(getSchool('ebms')).toBe(ebms);
    expect(() => getSchool('nope')).toThrow();
  });
});

describe('EBMS catalog', () => {
  it('loads every course and career major from the CSVs', () => {
    expect(ebms.courses).toHaveLength(65);
    expect(ebms.careerMajors).toHaveLength(21);
  });

  it('has the transcript-checked credits', () => {
    const credits = (name: string) => ebms.courses.find((c) => c.name === name)?.credits;
    expect(credits('English 9 Honors')).toBe(5);
    expect(credits('Phys Ed 9')).toBe(3.75);
    expect(credits('Health 9')).toBe(1.25);
    expect(credits('Career major (Block 4)')).toBe(10);
    expect(credits('AP Music Theory')).toBeNull();
  });

  it('knows old names for career majors', () => {
    const major = ebms.careerMajors.find((m) => m.otherNames.includes('Pre-Engineering'));
    expect(major?.name).toBe('Manufacturing Engineering and Automation');
    expect(major?.credits).toEqual({ 9: 10, 10: 15, 11: 15, 12: 20 });
  });

  it('adds up to 40 credits every year, which is how the 12th-grade credits were worked out', () => {
    for (const grade of GRADE_LEVELS) {
      const plan = createPlan(ebms, grade, 'culinary-arts', 'CP');
      const total = plan.years[grade].reduce((sum, e) => sum + (plannedCourse(ebms, plan, e).credits ?? 0), 0);
      // Seniors also pick one full-year elective (5 credits), or two half-year ones.
      expect(total + (grade === 12 ? 5 : 0), `grade ${grade}`).toBe(40);
    }
  });

  it('holds no notes about one particular student', () => {
    const text = [...ebms.courses, ...ebms.careerMajors].map((c) => c.note ?? '').join('\n');
    expect(text).not.toMatch(/\byou(r)?\b|\bMP1\b|in progress/i);
  });
});
