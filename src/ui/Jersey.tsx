/** GPA digits drawn like the block numbers on a team jersey, so the look needs no downloaded font. */
const SHAPES: Record<string, string> = {
  '0': 'M21 9H39L51 21V79L39 91H21L9 79V21Z',
  '1': 'M13 23L31 11V91M12 91H50',
  '2': 'M9 31V21L21 9H39L51 21V40L10 80V91H52',
  '3': 'M9 26V21L21 9H39L51 21V38L40 49L51 60V79L39 91H21L9 79V74M24 49H41',
  '4': 'M41 92V11L9 58V69H56',
  '5': 'M51 9H11V43H39L51 55V79L39 91H21L9 79V74',
  '6': 'M51 26V21L39 9H21L9 21V79L21 91H39L51 79V58L39 46H10',
  '7': 'M8 9H51V24L27 92',
  '8': 'M21 9H39L51 21V38L40 49L51 60V79L39 91H21L9 79V60L20 49L9 38V21ZM20 49H40',
  '9': 'M9 74V79L21 91H39L51 79V21L39 9H21L9 21V42L21 54H50',
  '.': 'M4 91H20',
};

export function Jersey({ text }: { text: string }) {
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
    <svg class="jersey" viewBox={`-8 -8 ${x - 7} 116`} role="img" aria-label={text}>
      {layer('jersey-edge')}
      {layer('jersey-fill')}
    </svg>
  );
}
