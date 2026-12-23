import { DIGITS, DIGIT_WIDTH, DOT_WIDTH } from './digits';

/** The GPA in heavy, outlined varsity-style digits. `ghost` draws only faint outlines, for before there is a GPA. */
export function Jersey({ text, ghost = false }: { text: string; ghost?: boolean }) {
  let x = 0;
  const digits = [...text].map((ch) => {
    const at = x;
    x += ch === '.' ? DOT_WIDTH : DIGIT_WIDTH;
    return { ch, at };
  });
  const layer = (name: string) => (
    <g class={name}>
      {digits.map(({ ch, at }, i) => (
        <path key={i} d={DIGITS[ch] ?? ''} transform={`translate(${at} 0)`} />
      ))}
    </g>
  );
  return (
    <svg key={text} class={ghost ? 'jersey is-ghost' : 'jersey'} viewBox={`-6 -8 ${x + 12} 116`} {...(ghost ? { 'aria-hidden': 'true' } : { role: 'img', 'aria-label': text })}>
      {layer('jersey-edge')}
      {layer('jersey-fill')}
    </svg>
  );
}
