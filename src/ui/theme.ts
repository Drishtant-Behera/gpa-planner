/** Light or dark mode: the student's choice if they made one, otherwise whatever their device uses. */
export type Theme = 'light' | 'dark';
const KEY = 'gpa-planner:theme';

export function startingTheme(): Theme {
  try {
    const saved = localStorage.getItem(KEY);
    if (saved === 'light' || saved === 'dark') return saved;
  } catch {
    // Storage can be blocked; the device setting still works.
  }
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

export function showTheme(theme: Theme) {
  document.documentElement.dataset['theme'] = theme;
}

export function saveTheme(theme: Theme) {
  try {
    localStorage.setItem(KEY, theme);
  } catch {
    // Not saved; it still applies until the tab closes.
  }
}
