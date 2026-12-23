/** GPA digits drawn like the block numbers on a team jersey, so the look needs no downloaded font. */
const SHAPES: Record<string, string> = {
  '0': 'M21 9H39L51 21V79L39 91H21L9 79V21Z',
  '1': 'M20 18L31 11V91M20 91H42',
  '2': 'M9 23V21L21 9H39L51 21V40L10 80V91H43',
  '3': 'M9 22V21L21 9H39L51 21V38L40 49L51 60V79L39 91H21L9 79V78M33 49H40',
  '4': 'M41 83V11L9 58V69H47',
  '5': 'M43 9H11V43H39L51 55V79L39 91H21L9 79V78',
  '6': 'M51 22V21L39 9H21L9 21V79L21 91H39L51 79V58L39 46H18',
  '7': 'M17 9H51V24L30 84',
  '8': 'M21 9H39L51 21V38L40 49L51 60V79L39 91H21L9 79V60L20 49L9 38V21ZM20 49H40',
  '9': 'M9 78V79L21 91H39L51 79V21L39 9H21L9 21V42L21 54H42',
  '.': 'M12 91H12.1',
};

/** `ghost` draws only faint outlines, for before there is a GPA. */
export function Jersey({ text, ghost = false }: { text: string; ghost?: boolean }) {
  let x = 0;
  const digits = [...text].map((ch) => {
    const at = x;
    x += ch === '.' ? 45 : 83;
    return { ch, at };
  });
  const layer = (name: string) => (
    <g class={name}>
      {digits.map(({ ch, at }, i) => (
        <path key={i} d={SHAPES[ch] ?? ''} transform={`translate(${at} 0)`} />
      ))}
    </g>
  );
  return (
    <svg key={text} class={ghost ? 'jersey is-ghost' : 'jersey'} viewBox={`-8 -8 ${x - 7} 116`} {...(ghost ? { 'aria-hidden': 'true' } : { role: 'img', 'aria-label': text })}>
      {layer('jersey-edge')}
      {layer('jersey-fill')}
    </svg>
  );
}
