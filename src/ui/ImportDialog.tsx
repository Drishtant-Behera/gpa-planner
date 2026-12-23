import { useEffect, useRef, useState } from 'preact/hooks';
import { applyImport, missingFrom, replacesYear } from '../import/apply';
import { pdfText } from '../import/pdf';
import { readGenesis, type Imported, type ImportRow } from '../import/genesis';
import { CAREER_MAJOR, findCourse, findMajor, plannedCourse, type Plan } from '../plan/plan';
import type { GradeLevel, SchoolConfig } from '../schools/types';
import { leave } from './motion';

interface Props {
  school: SchoolConfig;
  plan: Plan;
  onSave: (plan: Plan, year: GradeLevel) => void;
  onClose: () => void;
}

export function ImportDialog({ school, plan, onSave, onClose }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [text, setText] = useState('');
  const [problem, setProblem] = useState<string | null>(null);
  const [reading, setReading] = useState(false);
  const [found, setFound] = useState<Imported | null>(null);
  const [skip, setSkip] = useState<number[]>([]);
  useEffect(() => dialog.current?.showModal(), []);
  const close = () => leave(dialog.current, () => dialog.current?.close());

  const read = (pasted: string, ifNothing: string) => {
    const result = readGenesis(school, pasted, plan.grade, new Date());
    setProblem(result ? null : ifNothing);
    setFound(result);
    if (result) setText(''); // the pasted page can hold names and addresses, so let go of it right away
  };
  const upload = async (file: File) => {
    setReading(true);
    setProblem(null);
    try {
      read(await pdfText(file), 'No courses found in that PDF. Use the transcript PDF downloaded from Genesis. A scan or photo of a transcript will not work.');
    } catch {
      setProblem("That file couldn't be opened. Check that it's a PDF without a password, then try again.");
    }
    setReading(false);
  };
  const choose = (row: ImportRow, courseId: string) =>
    found && setFound({ ...found, rows: found.rows.map((r) => (r === row ? { ...r, courseId: courseId || null } : r)) });

  const years = found ? [...new Set(found.rows.map((r) => r.year))].sort((a, b) => a - b) : [];
  const missing = found?.kind === 'gradebook' ? missingFrom(school, plan, found.rows, plan.grade) : [];
  const noGrades = found !== null && found.rows.every((r) => r.final === null && r.periods.every((l) => l === null));

  return (
    <dialog ref={dialog} class="picker" aria-labelledby="import-title" onClose={onClose} onCancel={(e) => {
        if (e.target !== dialog.current) return; // the file chooser sends one too
        e.preventDefault();
        close();
      }}>
      <div class="picker-body">
        <header>
          <h2 id="import-title">{found ? 'Check your grades' : 'Import grades from Genesis'}</h2>
          <button type="button" class="link" onClick={() => close()}>
            Close
          </button>
        </header>

        {!found && (
          <form
            class="paste"
            onSubmit={(e) => {
              e.preventDefault();
              read(text, 'No courses found in that text. Copy the whole Gradebook page or transcript, not just part of it, and paste again.');
            }}
          >
            <h3>Past years: upload your transcript</h3>
            <p>Adds your final grades from every finished year. This year's grades aren't changed.</p>
            <label class={reading ? 'upload is-busy' : 'upload'}>
              <input
                type="file"
                accept="application/pdf,.pdf"
                disabled={reading}
                onChange={(e) => {
                  const file = e.currentTarget.files?.[0];
                  e.currentTarget.value = ''; // so the same file can be picked again
                  if (file) void upload(file);
                }}
              />
              <span>{reading ? 'Reading your transcript…' : 'Choose transcript PDF'}</span>
            </label>
            {problem && (
              <p class="problem" role="alert">
                {problem}
              </p>
            )}
            <h3>This year: paste your gradebook</h3>
            <ol>
              <li>In Genesis, open your <strong>Gradebook</strong>.</li>
              <li>Select the whole page and copy it. On a computer that's Ctrl+A, then Ctrl+C.</li>
              <li>Paste it here.</li>
            </ol>
            <textarea
              rows={5}
              required
              aria-label="Text copied from Genesis"
              placeholder="Paste here"
              value={text}
              onInput={(e) => {
                setText(e.currentTarget.value);
                setProblem(null);
              }}
            />
            <button type="submit" class="primary">
              Find my grades
            </button>
            <p class="quiet">Your transcript and grades stay in this browser. Only courses and grades are kept, not your name or address.</p>
          </form>
        )}

        {found && (
          <>
            <div class="picker-list">
              {noGrades && (
                <p class="problem" role="alert">
                  We found your courses but not their grades. Some PDF viewers copy them out of order. You can save the courses and add the grades yourself, or try copying from another viewer.
                </p>
              )}
              {years.map((year) => (
                <section key={year}>
                  <h3>
                    {year}th grade{replacesYear(found, year) && ' (replaces the courses you have there)'}
                    {found.currentYear === year && ' (courses only, your grades stay as they are)'}
                  </h3>
                  {found.rows
                    .filter((r) => r.year === year)
                    .map((row, i) => (
                      <FoundRow key={i} school={school} plan={plan} row={row} skip={skip} onChoose={(id) => choose(row, id)} />
                    ))}
                </section>
              ))}
              {found.unfinished.map(({ period, ends }) => (
                <label key={period} class="check">
                  <input
                    type="checkbox"
                    checked={!skip.includes(period)}
                    onChange={(e) => setSkip(e.currentTarget.checked ? skip.filter((p) => p !== period) : [...skip, period])}
                  />
                  <span>
                    Include MP{period}. It ends {ends}, so these grades can still change.
                  </span>
                </label>
              ))}
              {missing.length > 0 && (
                <p class="note">
                  Not on this page: {missing.map((e) => plannedCourse(school, plan, e).name).join(', ')}. If you had a grade there this year, add it yourself so your GPA is right.
                </p>
              )}
            </div>
            <div class="actions">
              <button type="button" class="add" onClick={() => setFound(null)}>
                Start again
              </button>
              <button type="button" class="primary" onClick={() => leave(dialog.current, () => onSave(applyImport(school, plan, found, skip), years[years.length - 1] ?? plan.grade))}>
                Save grades
              </button>
            </div>
          </>
        )}
      </div>
    </dialog>
  );
}

function FoundRow({ school, plan, row, skip, onChoose }: { school: SchoolConfig; plan: Plan; row: ImportRow; skip: number[]; onChoose: (id: string) => void }) {
  const course = row.courseId ? findCourse(school, row.courseId) : null;
  const majorName = findMajor(school, row.majorId ?? plan.majorId).name;
  const label = (id: string, name: string) => (findCourse(school, id).subject === CAREER_MAJOR ? majorName : name);
  const grades = [
    ...row.periods.flatMap((l, i) => (l && !skip.includes(i + 1) ? [`MP${i + 1}\u00a0${l}`] : [])),
    ...(row.final ? [row.final] : []),
  ];
  const others = school.courses.filter((c) => c.grade !== row.year && c.subject !== CAREER_MAJOR);
  return (
    <div class="found">
      <div>
        <span class="found-name">{row.name}</span>
        <select aria-label={`Course for ${row.name}`} class={course ? '' : 'unset'} value={row.courseId ?? ''} onChange={(e) => onChoose(e.currentTarget.value)}>
          <option value="">Not matched: leave out</option>
          <optgroup label={`${row.year}th grade`}>
            {school.courses.filter((c) => c.grade === row.year).map((c) => <option key={c.id} value={c.id}>{label(c.id, c.name)}</option>)}
          </optgroup>
          <optgroup label="Other courses">
            {others.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </optgroup>
        </select>
      </div>
      <b>{grades.join(', ')}</b>
    </div>
  );
}
