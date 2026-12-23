import { useEffect, useRef, useState } from 'preact/hooks';
import {
  activeYears, addCourse, findMajor, gradeIn, meetsIn, nextUngraded, plannedCourse, removeCourse, restoreCourse, setCredits, setGrade, summarize, swapCourse,
  type Entry, type Plan, type Slot,
} from '../plan/plan';
import type { GradeLevel, SchoolConfig } from '../schools/types';
import { CourseRow } from './CourseRow';
import { CoursePicker } from './CoursePicker';
import { ImportDialog } from './ImportDialog';
import { calm, LEAVE_MS } from './motion';
import { Scoreboard } from './Scoreboard';

interface Props {
  school: SchoolConfig;
  plan: Plan;
  onChange: (plan: Plan) => void;
  onEditSetup: () => void;
}

/** Open on the last slot that already has a grade, so returning students land where they left off. */
function startingSlot(entries: readonly Entry[]): Slot {
  if (entries.some((e) => e.final !== null)) return 'final';
  const used = entries.flatMap((e) => e.periods.flatMap((l, i) => (l === null ? [] : [i])));
  return used.length > 0 ? Math.max(...used) : 0;
}

export function Planner({ school, plan, onChange, onEditSetup }: Props) {
  const [year, setYear] = useState<GradeLevel>(plan.grade);
  const [slot, setSlot] = useState<Slot>(() => startingSlot(plan.years[plan.grade]));
  /** The row whose letters are showing. */
  const [open, setOpen] = useState<number | null>(null);
  /** The row being swapped, or 'new' when adding a course. */
  const [picking, setPicking] = useState<number | 'new' | null>(null);
  const [importing, setImporting] = useState(false);
  /** The course just removed, so it can be put back. */
  const [removed, setRemoved] = useState<{ index: number; entry: Entry; name: string } | null>(null);
  const undo = useRef<HTMLButtonElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const moveFocus = useRef(false);

  const entries = plan.years[year];
  // Finished years normally need only a final grade; keep marking periods reachable if some were typed.
  const usesPeriods = year === plan.grade || entries.some((e) => e.periods.some((l) => l !== null));
  const activeSlot: Slot = usesPeriods ? slot : 'final';
  const meeting = entries.filter((_, i) => meetsIn(school, plan, year, i, activeSlot)).length;
  const graded = entries.filter((e) => gradeIn(e, activeSlot) !== null).length;

  // After a letter is picked, move on: to the next course's letters, or back to the grade just entered.
  useEffect(() => {
    if (!moveFocus.current) return undefined;
    moveFocus.current = false;
    const row = list.current?.querySelector<HTMLElement>('.course.is-open') ?? null;
    row?.querySelector<HTMLElement>('.letters button')?.focus({ preventScroll: true });
    if (calm()) {
      row?.scrollIntoView({ block: 'nearest' });
      return;
    }
    // Wait for the letters to finish rolling out, so the row's full height is known.
    const timer = setTimeout(() => row?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }), LEAVE_MS);
    return () => clearTimeout(timer);
  }, [open]);

  const remove = (index: number) => {
    const entry = entries[index];
    if (!entry) return;
    setRemoved({ index, entry, name: plannedCourse(school, plan, entry).name });
    onChange(removeCourse(plan, year, index));
    setOpen(null);
  };
  // The button that was pressed is gone, so keyboard users land on Undo.
  useEffect(() => undo.current?.focus({ preventScroll: true }), [removed]);

  const showYear = (g: GradeLevel) => {
    setRemoved(null);
    setYear(g);
    setSlot(g === plan.grade ? startingSlot(plan.years[g]) : 'final');
    setOpen(null);
  };

  const pickLetter = (index: number, letter: string | null) => {
    const next = setGrade(plan, year, index, activeSlot, letter);
    onChange(next);
    const to = letter === null ? null : nextUngraded(next.years[year], index, activeSlot, (i) => meetsIn(school, next, year, i, activeSlot));
    if (to === null) list.current?.querySelectorAll<HTMLElement>('.grade')[index]?.focus();
    moveFocus.current = to !== null;
    setOpen(to);
  };

  return (
    <main class="planner">
      <header class="top">
        <h1>
          <img class="logo" src="./school-logo.png" alt="" width="96" height="96" />
          {school.shortName} GPA Calculator
        </h1>
        <p>
          {plan.grade}th grade, {findMajor(school, plan.majorId).name}{' '}
          <button type="button" class="link" onClick={onEditSetup}>
            Change
          </button>
        </p>
      </header>
      <Scoreboard summary={summarize(school, plan)} />

      <div class="folder">
        <nav class="tabs" aria-label="School years">
          {activeYears(plan).map((g) => (
            <button key={g} type="button" aria-current={g === year ? 'true' : undefined} onClick={() => showYear(g)}>
              {g}th
            </button>
          ))}
        </nav>
        <section class="sheet" aria-label={`${year}th grade courses`}>
          {usesPeriods && (
            <div class="slots" role="group" aria-label="Which grades are you entering?">
              {[...Array(school.markingPeriods).keys(), 'final' as const].map((s) => (
                <button
                  key={s}
                  type="button"
                  aria-pressed={activeSlot === s}
                  onClick={() => {
                    setSlot(s);
                    setOpen(null);
                  }}
                >
                  {s === 'final' ? 'Final' : `MP${s + 1}`}
                </button>
              ))}
            </div>
          )}
          <div class="tools">
            <div class="progress">
              <p>
                {graded} of {meeting} grades added
              </p>
              <div class="bar" aria-hidden="true">
                <div style={{ transform: `scaleX(${meeting ? graded / meeting : 0})` }} />
              </div>
            </div>
            <button type="button" class="import-open" onClick={() => setImporting(true)}>
              <svg viewBox="0 0 20 20" aria-hidden="true">
                <path d="M10 13V3M6 7l4-4 4 4M3 12v5h14v-5" />
              </svg>
              Import grades from Genesis
            </button>
          </div>
          {graded === 0 && (
            <p class="hint">
              Tap a grade box to add your {activeSlot === 'final' ? 'final' : `marking period ${activeSlot + 1}`} grades. Tap a course name to swap it.
            </p>
          )}
          <ul class="courses" ref={list}>
            {entries.map((entry, i) => (
              <CourseRow
                key={`${year}-${entry.courseId}-${entries.slice(0, i).filter((e) => e.courseId === entry.courseId).length}`}
                school={school}
                course={plannedCourse(school, plan, entry)}
                letter={gradeIn(entry, activeSlot)}
                meets={meetsIn(school, plan, year, i, activeSlot)}
                overridden={activeSlot !== 'final' && entry.final !== null}
                open={open === i}
                onToggle={() => setOpen(open === i ? null : i)}
                onLetter={(l) => pickLetter(i, l)}
                onSwap={() => setPicking(i)}
                onRemove={() => remove(i)}
                onCredits={(c) => onChange(setCredits(plan, year, i, c))}
              />
            ))}
          </ul>
          {removed && (
            <p class="removed" role="status">
              <span>Removed {removed.name}.</span>
              <button
                ref={undo}
                type="button"
                class="link"
                onClick={() => {
                  onChange(restoreCourse(plan, year, removed.index, removed.entry));
                  setRemoved(null);
                }}
              >
                Undo
              </button>
            </p>
          )}
          <button type="button" class="add" onClick={() => setPicking('new')}>
            Add a course
          </button>
        </section>
      </div>

      {importing && (
        <ImportDialog
          school={school}
          plan={plan}
          onClose={() => setImporting(false)}
          onSave={(next, year) => {
            setRemoved(null);
            onChange(next);
            setImporting(false);
            setYear(year);
            setSlot(year === next.grade ? startingSlot(next.years[year]) : 'final');
            setOpen(null);
          }}
        />
      )}
      {picking !== null && (
        <CoursePicker
          school={school}
          plan={plan}
          year={year}
          index={picking}
          onClose={() => setPicking(null)}
          onPick={(id) => {
            setRemoved(null);
            onChange(picking === 'new' ? addCourse(school, plan, year, id) : swapCourse(plan, year, picking, id));
            setPicking(null);
            setOpen(null);
          }}
          onRemove={() => {
            if (picking !== 'new') remove(picking);
            setPicking(null);
            setOpen(null);
          }}
        />
      )}
    </main>
  );
}
