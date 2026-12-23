/** Helpers for things that animate away. The animations themselves are at the end of style.css. */

/** How long things take to roll away. Keep in step with --leave in style.css. */
export const LEAVE_MS = 260;

export const calm = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Plays an element's leaving animation, then runs `done`. Does nothing if it is already leaving. */
export function leave(el: HTMLElement | null, done: () => void) {
  if (!el || calm()) return done();
  if (el.classList.contains('is-leaving')) return;
  el.classList.add('is-leaving');
  window.setTimeout(() => {
    done();
    el.classList.remove('is-leaving');
  }, LEAVE_MS);
}
