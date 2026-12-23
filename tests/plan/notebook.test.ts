import { describe, expect, it } from 'vitest';
import { ebms } from '../../src/schools/ebms/config';
import { pictureFor } from '../../src/ui/Notebook';

describe('notebook pictures', () => {
  it('match the class', () => {
    const of = (name: string) => pictureFor(name, ebms.courses.find((c) => c.name === name)!.subject);
    expect(['Chemistry with Lab CP', 'AP Pre-Calculus', 'AP Calculus AB', 'AP Environmental Science', 'Spanish I CP', 'English 9', 'Health 9', 'Integrated Science', 'AP Music Theory'].map(of)).toEqual([
      'atom', 'wave', 'integral', 'leaf', 'speech', 'book', 'heart', 'flask', 'music',
    ]);
  });

  it('are different for every career major', () => {
    expect(new Set(ebms.careerMajors.map((m) => pictureFor(m.name, 'Career major'))).size).toBe(ebms.careerMajors.length);
  });
});
