import { formatFixed, fromDecimal } from '../engine/fraction';
import type { SchoolConfig } from '../schools/types';

/** Shows the school's rules, so anyone (including guidance) can check how the numbers are made. */
export function Rules({ school }: { school: SchoolConfig }) {
  return (
    <section class="rules" id="rules">
      <h2>How {school.shortName} GPA is worked out</h2>
      <p>
        Each letter is worth points. Weighted GPA adds a bonus for the course's level. Bigger courses count more: points are multiplied by credits, added up, and divided by total credits. Marking period grades count right away, each for its share of the course. Most classes run all {school.markingPeriods} marking periods. PE runs for 3 and Health for 1.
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
                  <td>{l.failing ? `Below ${above?.minPercent}` : `${l.minPercent}–${above ? above.minPercent - 1 : 100}`}</td>
                  <td>{formatFixed(fromDecimal(l.points), 1)}</td>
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
              <tr key={l.id}><th scope="row">{l.label}</th><td>+{l.bonus}</td></tr>
            ))}
          </tbody>
        </table>
      </div>
      <h3>Where these rules come from</h3>
      <ul>
        {school.sources.map((s) => (
          <li key={s.label}>{s.url ? <a href={s.url} rel="noreferrer">{s.label}</a> : s.label}: {s.used}</li>
        ))}
      </ul>
      <p>{school.notIncluded}</p>
    </section>
  );
}
