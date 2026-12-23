import type { PlanSummary } from '../plan/plan';
import { Jersey } from './Jersey';

/** The GPA panel. On phones it sticks to the top, so the number is always in view while entering grades. */
export function Scoreboard({ summary }: { summary: PlanSummary }) {
  const { cumulative, years, unverified } = summary;
  const { weighted, unweighted, attempted } = cumulative;
  return (
    <section class="score" aria-label="Your GPA">
      <div class="score-top">
      <div class="score-main">
        <div class="score-big">
          <h2>Weighted GPA</h2>
          {weighted.text ? <Jersey text={weighted.text} /> : <Jersey text="0.0000" ghost />}
        </div>
        <div class="score-small">
          <h2>Unweighted</h2>
          {unweighted.text ? <Jersey text={unweighted.text} /> : <Jersey text="0.0000" ghost />}
        </div>
      </div>
      {!weighted.text && <p class="score-empty">Add your first grade to see your GPA.</p>}
      <p class="score-notice">Unofficial estimate. Confirm with your counselor.</p>
      </div>
      {weighted.text && (
        <div class="score-more">
          <table>
            <thead>
              <tr>
                <th scope="col">Year</th>
                <th scope="col">Weighted</th>
                <th scope="col">Unweighted</th>
              </tr>
            </thead>
            <tbody>
              {years.map((y) => (
                <tr key={y.grade}>
                  <th scope="row">{y.grade}th</th>
                  <td>{y.gpa.weighted.text ?? '–'}</td>
                  <td>{y.gpa.unweighted.text ?? '–'}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p>{attempted} credits counted so far.</p>
          {unverified.length > 0 && (
            <div class="score-warn">
              <strong>{unverified.length === 1 ? 'One rule here is our best guess' : `${unverified.length} rules here are our best guess`}</strong>
              <ul>
                {unverified.map((u) => (
                  <li key={u}>{u}</li>
                ))}
              </ul>
              <a href="#rules" onClick={() => document.querySelector('#rules')?.setAttribute('open', '')}>
                See how we worked out the rules
              </a>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
