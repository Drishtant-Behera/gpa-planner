import { formatFixed, fromDecimal } from '../engine/fraction';
import type { SchoolConfig } from '../schools/types';

/** Shows the school's rules, so anyone (including guidance) can check how the numbers are made. */
export function Rules({ school }: { school: SchoolConfig }) {
  return (
    <details class="rules">
      <summary>How {school.shortName} GPA is worked out</summary>
      <p>
        Each letter is worth points. Weighted GPA adds a bonus for the course's level. Bigger courses count more: points are multiplied by credits, added up, and divided by total credits. A marking period counts for its share of the course: 1/{school.markingPeriods} for a full-year class, 1/3 for PE, all of it for Health.
      </p>
      <div class="rules-tables">
        <table>
          <thead>
            <tr><th scope="col">Letter</th><th scope="col">Percent</th><th scope="col">Points</th></tr>
          </thead>
          <tbody>
            {school.letters.map((l, i) => {
              const above = school.letters[i - 1];
              return (
                <tr key={l.letter}>
                  <th scope="row">{l.letter}</th>
                  <td>{l.failing ? `Below ${above?.minPercent}` : `${l.minPercent}–${above ? above.minPercent - 1 : 100}`}{l.cutoffVerified ? '' : ' *'}</td>
                  <td>{formatFixed(fromDecimal(l.points), 1)}{l.pointsVerified ? '' : ' *'}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
        <table>
          <thead>
            <tr><th scope="col">Level</th><th scope="col">Bonus</th></tr>
          </thead>
          <tbody>
            {school.levels.map((l) => (
              <tr key={l.id}><th scope="row">{l.label}</th><td>+{l.bonus}{l.verified ? '' : ' *'}</td></tr>
            ))}
          </tbody>
        </table>
      </div>
      <p>* Not confirmed yet.</p>
      <h3>Still to confirm with the school</h3>
      <ul>{school.openQuestions.map((q) => <li key={q}>{q}</li>)}</ul>
      <h3>Where these rules come from</h3>
      <ul>
        {school.sources.map((s) => (
          <li key={s.label}>{s.url ? <a href={s.url} rel="noreferrer">{s.label}</a> : s.label}: {s.used}</li>
        ))}
      </ul>
    </details>
  );
}
