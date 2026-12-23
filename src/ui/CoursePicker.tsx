import { useEffect, useRef, useState } from 'preact/hooks';
import { findLevel } from '../engine/gpa';
import { CAREER_MAJOR, findCourse, findMajor, plannedCourse, type Plan } from '../plan/plan';
import type { Course, GradeLevel, SchoolConfig } from '../schools/types';
import { leave } from './motion';
import { Notebook } from './Notebook';

interface Props {
  school: SchoolConfig;
  plan: Plan;
  year: GradeLevel;
  index: number | 'new';
  onPick: (courseId: string) => void;
  onRemove: () => void;
  onClose: () => void;
}

export function CoursePicker({ school, plan, year, index, onPick, onRemove, onClose }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [search, setSearch] = useState('');
  useEffect(() => dialog.current?.showModal(), []);
  const close = () => leave(dialog.current, () => dialog.current?.close());

  const entry = index === 'new' ? undefined : plan.years[year][index];
  const current = entry && findCourse(school, entry.courseId);
  const taken = new Set(plan.years[year].map((e) => e.courseId));
  const words = search.toLowerCase().split(/\s+/).filter(Boolean);
  const matches = (c: Course) => {
    const text = [c.name, ...c.otherNames, c.subject].join(' ').toLowerCase();
    return words.every((w) => text.includes(w));
  };
  // The major's own block belongs to its year; it can be added back but not taken twice.
  const options = school.courses.filter(
    (c) => (c.id === current?.id || !taken.has(c.id)) && (c.subject !== CAREER_MAJOR || (c.grade === year && !current)) && matches(c),
  );
  const likely = (c: Course) => c.grade === year && (!current || c.subject === current.subject);
  const groups = [
    { title: current ? `${year}th grade ${current.subject}` : `${year}th grade courses`, courses: options.filter(likely) },
    { title: 'Other courses', courses: options.filter((c) => !likely(c)) },
  ].filter((g) => g.courses.length > 0);

  return (
    <dialog
      ref={dialog}
      class="picker"
      aria-labelledby="picker-title"
      onClose={onClose}
      onCancel={(e) => {
        if (e.target !== dialog.current) return; // the file chooser sends one too
        e.preventDefault();
        close();
      }}
      onClick={(e) => {
        if (e.target === dialog.current) close();
      }}
    >
      <div class="picker-body">
        <header>
          <h2 id="picker-title">{entry ? `Swap ${plannedCourse(school, plan, entry).name}` : 'Add a course'}</h2>
          <button type="button" class="link" onClick={() => close()}>
            Close
          </button>
        </header>
        <input type="search" placeholder="Search all courses" aria-label="Search all courses" value={search} onInput={(e) => setSearch(e.currentTarget.value)} />
        <div class="picker-list">
          {groups.map((g) => (
            <section key={g.title}>
              <h3>{g.title}</h3>
              {g.courses.map((c) => (
                <button key={c.id} type="button" class="option" aria-pressed={c.id === current?.id} onClick={() => (c.id === current?.id ? close() : leave(dialog.current, () => onPick(c.id)))}>
                  <Notebook name={c.subject === CAREER_MAJOR ? findMajor(school, plan.majorId).name : c.name} subject={c.subject} />
                  <span>
                    <strong>{c.name}</strong>
                    <small>
                      {c.id === current?.id ? 'Your course now' : `${likely(c) ? '' : `${c.grade}th grade, `}${c.credits === null ? 'credits unknown' : `${c.credits} credits`}`}
                    </small>
                  </span>
                  <b>+{findLevel(school, c.level).bonus}</b>
                </button>
              ))}
            </section>
          ))}
          {groups.length === 0 && <p>No course matches "{search}". Try a shorter word, like "bio".</p>}
        </div>
        <footer>
          <span>The + number is what a course adds to your weighted GPA points.</span>
          {current && (
            <button type="button" class="link" onClick={() => leave(dialog.current, onRemove)}>
              Remove this course
            </button>
          )}
        </footer>
      </div>
    </dialog>
  );
}
