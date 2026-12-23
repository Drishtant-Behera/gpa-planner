import { useEffect, useId, useRef, useState } from 'preact/hooks';
import { findLevel } from '../engine/gpa';
import { readCredits, type PlannedCourse } from '../plan/plan';
import type { SchoolConfig } from '../schools/types';
import { leave, LEAVE_MS } from './motion';
import { Notebook } from './Notebook';

interface Props {
  school: SchoolConfig;
  course: PlannedCourse;
  letter: string | null;
  /** False when the course has no class in this marking period. */
  meets: boolean;
  /** True when a final grade is set, so this marking period no longer counts. */
  overridden: boolean;
  open: boolean;
  onToggle: () => void;
  onLetter: (letter: string | null) => void;
  onSwap: () => void;
  onRemove: () => void;
  onCredits: (credits: number | null) => void;
}

export function CourseRow({ school, course, letter, meets, overridden, open, onToggle, onLetter, onSwap, onRemove, onCredits }: Props) {
  const lettersId = useId();
  const row = useRef<HTMLLIElement>(null);
  // Keep the letters on the page while they roll shut.
  const [closing, setClosing] = useState(false);
  useEffect(() => {
    if (!open) return;
    setClosing(false);
    return () => setClosing(true);
  }, [open]);
  useEffect(() => {
    if (!closing) return;
    const timer = setTimeout(() => setClosing(false), LEAVE_MS);
    return () => clearTimeout(timer);
  }, [closing]);
  const [typed, setTyped] = useState(course.credits === null ? '' : String(course.credits));
  const badCredits = typed !== '' && readCredits(typed) === null;
  const level = findLevel(school, course.level);
  // For PE, Health and the major, the level only repeats the subject.
  const facts = [
    course.level === course.subject || course.level === 'Standard' ? course.subject : level.label,
    ...(course.creditsEditable || course.credits === null ? [] : [`${course.credits} credits`]),
    ...(course.markingPeriods < school.markingPeriods ? [`${course.markingPeriods} marking period${course.markingPeriods === 1 ? '' : 's'}`] : []),
    ...(course.dualCredit ? ['dual credit'] : []),
  ].join(', ');

  return (
    <li ref={row} class={open ? 'course is-open' : 'course'}>
      <div class="course-line">
        <button type="button" class="course-name" onClick={onSwap} aria-label={`${course.name}. Swap this course`}>
          <Notebook name={course.name} subject={course.subject} />
          <span>
            <strong>{course.name}</strong>
            <small>{facts}</small>
          </span>
        </button>
        <button
          type="button"
          class={letter ? 'grade has-letter' : meets ? 'grade' : 'grade is-off'}
          disabled={!meets}
          aria-expanded={open}
          aria-controls={lettersId}
          aria-label={`${course.name}: ${letter ? `grade ${letter}` : meets ? 'no grade yet' : 'no class this marking period'}`}
          onClick={onToggle}
        >
          {letter ?? (meets ? 'Grade' : 'No class')}
        </button>
        <button type="button" class="remove" aria-label={`Remove ${course.name}`} title="Remove this course" onClick={() => leave(row.current, onRemove)}>
          <svg viewBox="0 0 16 16" aria-hidden="true">
            <path d="M3.500 3.500l9 9M12.500 3.500l-9 9" />
          </svg>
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
          <span>{badCredits ? 'Enter a number from 0.5 to 40.' : course.credits === null ? 'Needed before this course can count.' : 'Change this if your transcript shows a different number.'}</span>
        </label>
      )}
      {course.confidence === 'Ask counselor' && (
        <p class="flag">
          <strong>Ask your counselor.</strong> {course.note}
        </p>
      )}

      <div id={lettersId} class={open ? 'roll' : 'roll is-closing'} hidden={!open && !closing} inert={!open}>
        {(open || closing) && (
          <div>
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
          </div>
        )}
      </div>
    </li>
  );
}
