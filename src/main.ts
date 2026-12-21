/**
 * Milestone 1 placeholder: shows the grading rules the engine uses. The calculator UI is Milestone 2.
 * Nothing here talks to a server: no fetch, no analytics, no outside fonts or scripts.
 */
import './style.css';
import { ebms } from './schools/ebms/config';

const school = ebms;
const app = document.querySelector<HTMLElement>('#app');

function el<K extends keyof HTMLElementTagNameMap>(tag: K, text?: string, className?: string): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  if (text !== undefined) node.textContent = text;
  if (className) node.className = className;
  return node;
}

if (app) {
  app.append(
    el('p', `A GPA calculator and four-year planner for ${school.name}, following the school's own grading rules. The calculator is being built; below are the rules it uses.`),
    el('p', 'Everything runs in your browser. Nothing you enter is sent anywhere.', 'muted'),
  );

  app.append(el('h2', 'Letter grades'));
  const letters = el('table');
  letters.append(rowOf('th', ['Letter', 'Percent', 'Points']));
  school.letters.forEach((l, i) => {
    const above = school.letters[i - 1];
    const range = above ? `${l.minPercent}–${above.minPercent - 1}` : `${l.minPercent}–100`;
    const tr = rowOf('td', [l.letter, range + (l.cutoffVerified ? '' : ' *'), l.points.toFixed(1) + (l.pointsVerified ? '' : ' *')]);
    letters.append(tr);
  });
  app.append(letters, el('p', '* Not verified yet.', 'muted'));

  app.append(el('h2', 'Level bonuses (weighted GPA)'));
  const levels = el('table');
  levels.append(rowOf('th', ['Level', 'Bonus']));
  for (const lv of school.levels) levels.append(rowOf('td', [lv.label, `+${lv.bonus}` + (lv.verified ? '' : ' *')]));
  app.append(levels);

  app.append(el('h2', 'Still to confirm'));
  const list = el('ul');
  for (const q of school.openQuestions) list.append(el('li', q));
  app.append(list);
}

function rowOf(cell: 'th' | 'td', values: string[]): HTMLTableRowElement {
  const tr = el('tr');
  for (const v of values) tr.append(el(cell, v));
  return tr;
}
