/** Made-up students, in the layout Genesis uses. */
import { describe, expect, it } from 'vitest';
import { applyImport, missingFrom } from '../../src/import/apply';
import { readGenesis } from '../../src/import/genesis';
import { pageLines } from '../../src/import/pdfLines';
import { matchCourse } from '../../src/import/match';
import { attemptsOf, createPlan, findCourse, summarize } from '../../src/plan/plan';
import { ebms } from '../../src/schools/ebms/config';

const head = 'MP1\n9/03 to 11/13\n\t\nMP2\n11/14 to 1/29\n\t\nMP3\n1/30 to 4/13\n\t\nMP4\n4/14 to 6/22\n\t\nFG\n';
const img = 'Image for 1AB2C3D4E5F60718  ';
const no = (n: number) => `[This course does not receive a grade for MP${n}]`;
const gradebook = `Genesis
someone@example.com
14
Student, Sample
FY | English 10, College Prep
   Teacher, Some
${head}91.60 (A) \t79.40 (C+) \t--- \t--- \t${img}86.00 (B+)
Q2 | Health Education 10
   Teacher, Other
\t
MP2
11/14 to 1/29
\t\t\t
FG
${no(1)} \t88.00 (B+) \t${no(3)} \t${no(4)} \t${img}88.00 (B+)
FY | Underwater Basket Weaving
${head}98.00 (A+) \t--- \t--- \t--- \t${img}98.00 (A+)
FY | Culinary Arts 10
${head}104.50 (A+) \t95.00 \t--- \t--- \t${img}100.00 (A+)
©Copyright Genesis Educational Services,Inc.`;
const december = new Date(2025, 11, 22);
const june = new Date(2026, 5, 30);

describe('gradebook', () => {
  const found = readGenesis(ebms, gradebook, 10, december)!;

  it('reads each marking period, and leaves the running average out', () => {
    expect(found.kind).toBe('gradebook');
    expect(found.rows.map((r) => [r.courseId, r.final, r.periods])).toEqual([
      ['10-english-10-cp', null, ['A', 'C+', null, null]],
      ['10-health-10-drivers-ed', null, [null, 'B+', null, null]],
      [null, null, ['A+', null, null, null]],
      ['10-career-major-blocks-1-and-2a', null, ['A+', 'A', null, null]], // 95.00 had no letter
    ]);
    expect(found.rows[3]?.majorId).toBe('culinary-arts');
  });

  it('says which marking period can still change', () => {
    expect(found.unfinished).toEqual([{ period: 2, ends: '1/29' }]);
    expect(readGenesis(ebms, gradebook, 10, new Date(2026, 0, 30))!.unfinished).toEqual([]);
  });

  it('reads pages where the browser leaves out the skipped marking periods', () => {
    const short = `Q2 | Health Education 10\nMP2\n11/14 to 1/29\nFG\n88.00 (B+) \t89.00 (B+)`;
    expect(readGenesis(ebms, short, 10, december)!.rows[0]?.periods).toEqual([null, 'B+', null, null]);
  });

  it('uses the final grade once every marking period is over', () => {
    const full = `FY | English 10, College Prep\n${head}91.60 (A) \t79.40 (C+) \t90.00 (A-) \t90.00 (A-) \t88.00 (B+)`;
    expect(readGenesis(ebms, full, 10, june)!.rows[0]?.final).toBe('B+');
    expect(readGenesis(ebms, full, 10, new Date(2026, 5, 1))!.rows[0]?.final).toBeNull();
  });

  it('goes into the plan: swaps courses, skips what was unticked, reports what is missing', () => {
    const plan = createPlan(ebms, 10, 'dance', 'Honors');
    const next = applyImport(ebms, plan, found, [2]);
    expect(next.majorId).toBe('culinary-arts');
    expect(next.years[10]).toHaveLength(plan.years[10].length);
    const english = next.years[10].find((e) => e.courseId === '10-english-10-cp');
    expect(english?.periods).toEqual(['A', null, null, null]);
    // English CP 1.25 x 4.25 + major 3.75 x 4.55 = 22.375; / 5 credits = 4.475
    expect(summarize(ebms, next).cumulative.weighted.text).toBe('4.4750');
    expect(missingFrom(ebms, plan, found.rows, 10).map((e) => findCourse(ebms, e.courseId).subject)).toContain('PE');
    // Health runs for one marking period, so MP2 is the whole 1.25 credits.
    const all = applyImport(ebms, plan, found);
    const health = all.years[10].find((e) => e.courseId === '10-health-10-drivers-ed')!;
    expect(attemptsOf(ebms, all, health)).toEqual([{ credits: 1.25, level: 'Health', letter: 'B+', periods: 1, outOf: 1 }]);
  });
});

describe('transcript', () => {
  const oneAfterAnother = `Sample Student
1 Main Street, Apt. 9A
Student Academic History
99.999 99.999 999.9999 9.9999 9 / 999
09 2024-25
10.000 4.0000
English 9, Honors (H) B 5.000
Spanish I, College Prep (DCC) A- 5.000
World History and Cultures, Honors C+ 5.000
Pottery D 5.000
Manufacturing Engineering & Automa A 10.000
10 2025-26
0.000 0.0000
English 10, Honors (H) (DCC)
Chemistry with Lab, Honors (H) (DC
Manufacturing Engineering & Automa`;
  const sideBySide = `Grade 09 Year        2023-24                  Grade      Cred its Grade 10 Year 2024-25                                Grade       Cred its
   English 9, Honors (H)                        B           5.000            English 10, Honors (H)                      A              5.000
   Health 9                                     A           1.250            Health 10 Drivers Education                 A-             1.250
   Phys Ed 9                                    A+          3.750
GPA      4.0000                            Earned          10.000       GPA         4.0000                            Earned           6.250`;

  it('reads years that follow each other, and ignores the address and totals', () => {
    const found = readGenesis(ebms, oneAfterAnother, 10, december)!;
    expect(found.kind).toBe('transcript');
    expect(found.rows.map((r) => [r.year, r.courseId, r.final])).toEqual([
      [9, '9-english-9-honors', 'B'],
      [9, '9-spanish-i-cp', 'A-'],
      [9, '9-world-history-honors', 'C+'],
      [9, null, 'D'],
      [9, '9-career-major-block-4', 'A'],
      [10, '10-english-10-honors', null],
      [10, '10-chemistry-with-lab-honors', null],
      [10, '10-career-major-blocks-1-and-2a', null],
    ]);
  });

  it('reads years printed side by side', () => {
    const found = readGenesis(ebms, sideBySide, 10, december)!;
    expect(found.rows.map((r) => [r.year, r.courseId, r.final])).toEqual([
      [9, '9-english-9-honors', 'B'],
      [10, '10-english-10-honors', 'A'],
      [9, '9-health-9', 'A'],
      [10, '10-health-10-drivers-ed', 'A-'],
      [9, '9-phys-ed-9', 'A+'],
    ]);
  });

  it('reads a letter on the line after its course', () => {
    const found = readGenesis(ebms, '09 2024-25\nEnglish 9, Honors (H)\nB 5.000\nHealth 9\nA+\n1.250', 10, december)!;
    expect(found.rows.map((r) => r.final)).toEqual(['B', 'A+']);
  });

  it("leaves out this year's grades until the school year is over", () => {
    const text = '09 2024-25\nHealth 9 A 1.250\n10 2025-26\nSpanish II, College Prep B 5.000';
    const now = readGenesis(ebms, text, 10, december)!;
    expect([now.currentYear, ...now.rows.map((r) => r.final)]).toEqual([10, 'A', null]);
    const later = readGenesis(ebms, text, 10, new Date(2026, 6, 1))!;
    expect([later.currentYear, ...later.rows.map((r) => r.final)]).toEqual([null, 'A', 'B']);
  });

  it('puts the two halves of a PDF page back in order', () => {
    const at = (text: string, x: number, y: number) => ({ text, x, y, width: text.length * 5, height: 10 });
    const page = [
      at('Grade 10 Year', 320, 700), at('2024-25', 400, 700), at('Grade 09 Year', 20, 700), at('2023-24', 100, 700),
      at('A', 250, 680.5), at('Health', 20, 680), at('9', 52, 680), at('B+', 550, 680), at('Spanish II, College Prep', 320, 680),
    ];
    const lines = pageLines(page, 612);
    // The right column doesn't have to start at the middle of the page.
    expect(pageLines(page, 700)).toEqual(lines);
    expect(lines).toEqual(['Grade 09 Year\t2023-24', 'Health 9\tA', 'Grade 10 Year\t2024-25', 'Spanish II, College Prep\tB+']);
    expect(readGenesis(ebms, lines.join('\n'), 10, december)!.rows.map((r) => [r.year, r.final])).toEqual([[9, 'A'], [10, 'B+']]);
  });

  it('replaces finished years, but keeps grades already typed for this year', () => {
    const plan = applyImport(ebms, createPlan(ebms, 10, 'dance', 'CP'), readGenesis(ebms, gradebook, 10, december)!);
    const next = applyImport(ebms, plan, readGenesis(ebms, oneAfterAnother, 10, december)!);
    expect(next.years[9].map((e) => e.final)).toEqual(['B', 'A-', 'C+', 'A']);
    expect(next.years[10].find((e) => e.courseId === '10-english-10-honors')?.periods).toEqual(['A', 'C+', null, null]);
    expect(next.majorId).toBe('manufacturing-engineering-and-automation');
  });
});

describe('names', () => {
  it.each([
    ['US History 1, Honors', 11, '11-us-history-i-honors'],
    ['AP Pre-Calculus (AP) (DCC)', 11, '11-ap-pre-calculus'],
    ['Physics, College Prep', 11, '11-physics-with-lab-cp'],
    ['Health Education 11', 11, '11-health-11'],
    ['Geometry, College Prep', 9, '10-geometry-cp'],
    ['Algebra I', 9, '9-algebra-i'],
  ] as const)('%s', (name, year, id) => expect(matchCourse(ebms, name, year)?.courseId).toBe(id));

  it('does not guess from a short beginning', () => {
    expect(matchCourse(ebms, 'English', 9)).toBeNull();
  });

  it('gives up quietly on other text', () => {
    for (const t of ['', 'hello', 'Grade me\nA 5.000', '| | |']) expect(readGenesis(ebms, t, 10, december)).toBeNull();
  });
});
