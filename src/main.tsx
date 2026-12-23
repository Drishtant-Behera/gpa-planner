/** Starts the app. Nothing here talks to a server: no fetch, no analytics, no outside fonts or scripts. */
import { render } from 'preact';
import './style.css';
import { ebms } from './schools/ebms/config';
import { App } from './ui/App';
import { showTheme, startingTheme } from './ui/theme';

const root = document.querySelector<HTMLElement>('#app');
if (root) {
  root.textContent = '';
  showTheme(startingTheme());
render(<App school={ebms} />, root);
}
