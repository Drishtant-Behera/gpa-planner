/** A composition notebook in the subject's color. Decoration only: the subject is also in the text. */
const COLORS: Record<string, string> = {
  English: '#d6336c',
  Math: '#1c6dd0',
  Science: '#17864a',
  'Social studies': '#8a5a2b',
  'World language': '#7a3fc4',
  PE: '#c92a2a',
  Health: '#0b8494',
  'Career major': '#17191c',
  Arts: '#b5179e',
};

export function Notebook({ subject }: { subject: string }) {
  const color = COLORS[subject] ?? '#5b6470';
  return (
    <svg class="notebook" viewBox="0 0 30 38" aria-hidden="true">
      <rect x="1" y="1" width="28" height="36" rx="3" fill={color} />
      <rect x="1" y="1" width="6" height="36" rx="3" fill="#000" opacity=".3" />
      <rect x="11" y="8" width="14" height="10" rx="1" fill="#fff" />
      <path d="M13 11.5h10M13 14.5h7" stroke={color} stroke-width="1.2" />
    </svg>
  );
}
