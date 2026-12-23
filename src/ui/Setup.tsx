import { useState } from 'preact/hooks';
import type { Plan } from '../plan/plan';
import { findLevel } from '../engine/gpa';
import { GRADE_LEVELS, type GradeLevel, type SchoolConfig } from '../schools/types';

interface Props {
  school: SchoolConfig;
  /** Set when the student is changing an existing plan. */
  plan: Plan | null;
  onDone: (grade: GradeLevel, majorId: string, level: string) => void;
}

export function Setup({ school, plan, onDone }: Props) {
  const [grade, setGrade] = useState<GradeLevel | null>(plan?.grade ?? null);
  const [majorId, setMajorId] = useState(plan?.majorId ?? '');
  const [level, setLevel] = useState('');
  const tracks = [...new Set(school.careerMajors.map((m) => m.track))];

  return (
    <main class="setup">
      <header class="setup-head">
        <img class="logo" src="./school-logo.png" alt="" width="96" height="96" />
        <h1>{school.shortName} GPA Calculator</h1>
        <p>Fill in your information below to see your estimated GPA, based on how {school.shortName} calculates it.</p>
      </header>
      <form
        class="setup-form"
        onSubmit={(e) => {
          e.preventDefault();
          if (grade && majorId && (plan || level)) onDone(grade, majorId, level);
        }}
      >
        <fieldset>
          <legend>What grade are you in?</legend>
          <div class="grades">
            {GRADE_LEVELS.map((g) => (
              <label key={g}>
                <input type="radio" name="grade" required checked={grade === g} onChange={() => setGrade(g)} />
                <span>{g}th</span>
              </label>
            ))}
          </div>
        </fieldset>
        <label class="field">
          <span>What's your career major?</span>
          <select required value={majorId} onChange={(e) => setMajorId(e.currentTarget.value)}>
            <option value="" disabled>
              Choose your major
            </option>
            {tracks.map((track) => (
              <optgroup key={track} label={track}>
                {school.careerMajors
                  .filter((m) => m.track === track)
                  .map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name}
                    </option>
                  ))}
              </optgroup>
            ))}
          </select>
        </label>
        {!plan && (
          <fieldset>
            <legend>What level are most of your classes?</legend>
            <div class="grades levels">
              {school.starting.levels.map((id) => (
                <label key={id}>
                  <input type="radio" name="level" required checked={level === id} onChange={() => setLevel(id)} />
                  <span>{findLevel(school, id).label}</span>
                </label>
              ))}
            </div>
            <p class="tip">You can change any class after this, including to AP.</p>
          </fieldset>
        )}
        <button type="submit" class="primary">
          {plan ? 'Save changes' : 'Show my courses'}
        </button>
        <p class="quiet">Unofficial estimate. Confirm with your counselor.</p>
      </form>
    </main>
  );
}
