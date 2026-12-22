import { useState } from 'preact/hooks';
import { createPlan, type Plan } from '../plan/plan';
import { loadPlan, savePlan } from '../plan/storage';
import type { GradeLevel, SchoolConfig } from '../schools/types';
import { Planner } from './Planner';
import { Rules } from './Rules';
import { Setup } from './Setup';

export function App({ school }: { school: SchoolConfig }) {
  const [plan, setPlan] = useState<Plan | null>(() => loadPlan(school));
  const [editing, setEditing] = useState(false);
  const [saved, setSaved] = useState(true);

  const update = (next: Plan | null) => {
    setPlan(next);
    setSaved(savePlan(next));
  };
  const finishSetup = (grade: GradeLevel, majorId: string, level: string) => {
    update(plan ? { ...plan, grade, majorId } : createPlan(school, grade, majorId, level));
    setEditing(false);
    window.scrollTo(0, 0);
  };
  const startOver = () => {
    if (!window.confirm('Delete every course and grade you entered on this device?')) return;
    update(null);
    setEditing(false);
    window.scrollTo(0, 0);
  };

  return (
    <>
      {plan && !editing ? (
        <Planner school={school} plan={plan} onChange={update} onEditSetup={() => setEditing(true)} />
      ) : (
        <Setup school={school} plan={plan} onDone={finishSetup} />
      )}
      <footer class="foot">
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
    </>
  );
}
