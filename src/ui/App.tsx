import { useLayoutEffect, useRef, useState } from 'preact/hooks';
import { createPlan, type Plan } from '../plan/plan';
import { loadPlan, savePlan } from '../plan/storage';
import type { GradeLevel, SchoolConfig } from '../schools/types';
import { leave } from './motion';
import { Planner } from './Planner';
import { Rules } from './Rules';
import { Setup } from './Setup';
import { showTheme, startingTheme } from './theme';
import { ThemeButton } from './ThemeButton';

export function App({ school }: { school: SchoolConfig }) {
  const [plan, setPlan] = useState<Plan | null>(() => loadPlan(school));
  const [editing, setEditing] = useState(false);
  const [saved, setSaved] = useState(true);

  const stage = useRef<HTMLDivElement>(null);
  const planning = plan !== null && !editing;

  // The first screen is always light; dark mode is only for the courses page.
  useLayoutEffect(() => showTheme(planning ? startingTheme() : 'light'), [planning]);

  /** Rolls this screen away, then shows the next one from the top. */
  const changeScreen = (change: () => void) =>
    leave(stage.current, () => {
      change();
      window.scrollTo(0, 0);
    });
  const update = (next: Plan | null) => {
    setPlan(next);
    setSaved(savePlan(next));
  };
  const finishSetup = (grade: GradeLevel, majorId: string, level: string) => {
    changeScreen(() => {
      update(plan ? { ...plan, grade, majorId } : createPlan(school, grade, majorId, level));
      setEditing(false);
    });
  };
  const startOver = () => {
    if (!window.confirm('Delete every course and grade you entered on this device?')) return;
    changeScreen(() => {
      update(null);
      setEditing(false);
    });
  };

  return (
    <div class="stage" ref={stage}>
      {planning && <ThemeButton />}
      {plan && planning ? (
        <Planner school={school} plan={plan} onChange={update} onEditSetup={() => changeScreen(() => setEditing(true))} />
      ) : (
        <Setup school={school} plan={plan} onDone={finishSetup} />
      )}
      <footer class="foot" key={planning ? 'planner' : 'setup'}>
        {!saved && <p role="alert">This browser isn't saving your plan, so it will be gone when you close the tab.</p>}
        <Rules school={school} />
        <p>
          Made for {school.name} students. This is not an official school website. Your courses and grades stay in this browser and are never sent anywhere.
        </p>
        {plan && (
          <button type="button" class="link" onClick={startOver}>
            Delete my courses and grades
          </button>
        )}
      </footer>
    </div>
  );
}
