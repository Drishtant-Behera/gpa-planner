import { useId, useState } from 'preact/hooks';
import { findLevel } from '../engine/gpa';
import { needsChecking, readCredits, type PlannedCourse } from '../plan/plan';
import type { SchoolConfig } from '../schools/types';
import { Notebook } from './Notebook';

interface Props {
  school: SchoolConfig;
  course: PlannedCourse;
  letter: string | null;
  /** True when a final grade is set, so this marking period no longer counts. */
  overridden: boolean;
  open: boolean;
  onToggle: () => void;
  onLetter: (letter: string | null) => void;
  onSwap: () => void;
  onCredits: (credits: number | null) => void;
}

export function CourseRow({ school, course, letter, overridden, open, onToggle, onLetter, onSwap, onCredits }: Props) {
  const lettersId = useId();
  const [typed, setTyped] = useState(course.credits === null ? '' : String(course.credits));
  const badCredits = typed !== '' && readCredits(typed) === null;
  const level = findLevel(school, course.level);
  // For PE, Health and the major, the level only repeats the subject.
  const facts = [
    course.level === course.subject || course.level === 'Standard' ? course.subject : level.label,
    ...(course.creditsEditable || course.credits === null ? [] : [`${course.credits} credits`]),
    ...(course.dualCredit ? ['dual credit'] : []),
  ].join(', ');

  return (
    <li class={open ? 'course is-open' : 'course'}>
      <div class="course-line">
        <button type="button" class="course-name" onClick={onSwap} aria-label={`${course.name}. Swap or remove this course`}>
          <Notebook name={course.name} subject={course.subject} />
          <span>
            <strong>{course.name}</strong>
            <small>{facts}</small>
          </span>
        </button>
        <button
          type="button"
          class={letter ? 'grade has-letter' : 'grade'}
          aria-expanded={open}
          aria-controls={lettersId}
          aria-label={`${course.name}: ${letter ? `grade ${letter}` : 'no grade yet'}`}
          onClick={onToggle}
        >
          {letter ?? 'Grade'}
        </button>
      </div>

      {course.creditsEditable && (
        <label class="credits">
          Credits
          <input
            type="text"
            inputMode="decimal"
            value={typed}
            aria-invalid={badCredits}
            onInput={(e) => {
              setTyped(e.currentTarget.value);
              onCredits(readCredits(e.currentTarget.value));
            }}
          />
          <span>{badCredits ? 'Enter a number from 0.5 to 40.' : course.credits === null ? 'Needed before this course can count.' : 'A guess. Fix it if you know the real number.'}</span>
        </label>
      )}
      {needsChecking(course) && (
        <p class="flag">
          <strong>{course.confidence === 'Inferred' ? 'Our best guess.' : 'Ask your counselor.'}</strong> {course.note}
        </p>
      )}

      <div id={lettersId} hidden={!open}>
        {open && (
          <>
            <div class="letters" role="group" aria-label={`Grade for ${course.name}`}>
              {school.letters.map((l) => (
                <button key={l.letter} type="button" aria-pressed={l.letter === letter} onClick={() => onLetter(l.letter)}>
                  {l.letter}
                </button>
              ))}
              {letter && (
                <button type="button" class="clear" onClick={() => onLetter(null)}>
                  Clear
                </button>
              )}
            </div>
            {overridden && <p class="flag">This course has a final grade, so its marking periods aren't counted.</p>}
          </>
        )}
      </div>
    </li>
  );
}
