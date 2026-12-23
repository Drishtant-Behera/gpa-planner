import { useState } from 'preact/hooks';
import { calm } from './motion';
import { saveTheme, showTheme, startingTheme } from './theme';

export function ThemeButton() {
  const [theme, setTheme] = useState(startingTheme);
  const other = theme === 'dark' ? 'light' : 'dark';
  const label = `Switch to ${other} mode`;
  const change = () => {
    saveTheme(other);
    setTheme(other);
    // Fades between the two where the browser can.
    if (calm() || !document.startViewTransition) showTheme(other);
    else document.startViewTransition(() => showTheme(other));
  };
  return (
    <button type="button" class="theme" aria-label={label} title={label} onClick={change}>
      <svg key={theme} viewBox="0 0 24 24" aria-hidden="true">
        {theme === 'dark' ? (
          <>
            <circle cx="12" cy="12" r="4.500" />
            <path d="M12 2v2.500M12 19.500V22M2 12h2.500M19.500 12H22M4.900 4.900l1.800 1.800M17.300 17.300l1.800 1.800M4.900 19.100l1.800-1.800M17.300 6.700l1.800-1.800" />
          </>
        ) : (
          <path d="M20 14.500A8.500 8.500 0 0 1 9.500 4 8.500 8.500 0 1 0 20 14.500Z" />
        )}
      </svg>
    </button>
  );
}
