/**
 * A notebook with a picture on the cover that hints at the class. Decoration only: the course name is
 * always next to it.
 */
import { MAJOR_COVER, PICTURES, type Picture, type PictureName } from './pictures';

/** The first match wins, so specific classes come before broad ones. */
const BY_NAME: [RegExp, PictureName][] = [
  // Classes
  [/chem/i, 'atom'], [/biology/i, 'dna'], [/physics/i, 'magnet'], [/environment/i, 'leaf'], [/forensic/i, 'print'], [/morality/i, 'scales'],
  [/geometry/i, 'triangle'], [/algebra/i, 'parabola'], [/statistic/i, 'bars'], [/pre-?calc/i, 'wave'], [/calculus/i, 'integral'],
  [/world history/i, 'temple'], [/us history/i, 'flag'],
  // Career majors
  [/robot/i, 'robot'], [/agri/i, 'sprout'], [/architect/i, 'house'], [/automotive/i, 'car'], [/baking|pastry/i, 'cupcake'], [/culinary/i, 'chef'],
  [/business/i, 'briefcase'], [/carpentry/i, 'hammer'], [/construction/i, 'bricks'], [/cosmetology/i, 'scissors'], [/health services/i, 'cross'],
  [/heating|hvac/i, 'snowflake'], [/machine/i, 'nut'], [/film/i, 'camera'], [/graphic/i, 'nib'], [/multimedia/i, 'screen'], [/music/i, 'music'],
  [/theat(er|re)/i, 'mask'], [/dance/i, 'dancer'], [/\barts?\b/i, 'palette'],
];
const BY_SUBJECT: Record<string, PictureName> = {
  English: 'book', Math: 'parabola', Science: 'flask', 'Social studies': 'temple', 'World language': 'speech', PE: 'ball', Health: 'heart', 'Career major': 'gear', Arts: 'palette',
};
export function pictureFor(name: string, subject: string): PictureName {
  return BY_NAME.find(([pattern]) => pattern.test(name))?.[1] ?? BY_SUBJECT[subject] ?? 'pencil';
}

/** Mixes white into a #rrggbb color: 0 leaves it alone, 1 makes it white. */
function lighten(color: string, amount: number): string {
  const parts = [1, 3, 5].map((i) => parseInt(color.slice(i, i + 2), 16));
  return `rgb(${parts.map((p) => Math.round(p + (255 - p) * amount)).join(' ')})`;
}

export function Notebook({ name, subject }: { name: string; subject: string }) {
  const picture: Picture = PICTURES[pictureFor(name, subject)];
  const cover = subject === 'Career major' ? MAJOR_COVER : picture.cover === MAJOR_COVER ? '#e62fcf' : picture.cover;
  const colors: Record<string, string> = { w: '#fff', t: lighten(cover, 0.65), a: lighten(cover, 0.5), c: cover };
  return (
    <svg class="notebook" viewBox="0 0 48 58" aria-hidden="true">
      <rect x="5" y="4" width="42" height="53" rx="4" fill="#fff" stroke="#aab3c0" />
      <rect x="1" y="1" width="44" height="54" rx="4" fill={cover} />
      <path d="M45 14V51a4 4 0 0 1-4 4H9z" fill="#000" opacity=".07" />
      <path d="M5 1h3.500v54H5a4 4 0 0 1-4-4V5a4 4 0 0 1 4-4z" fill="#000" opacity=".18" />
      <g transform="translate(11.500 12.700) scale(1.280)" stroke-linecap="round" stroke-linejoin="round">
        {picture.layers.map(([paint, path], i) => {
          const color = colors[paint.charAt(0)];
          const width = paint.slice(1);
          return width ? <path key={i} d={path} fill="none" stroke={color} stroke-width={width} /> : <path key={i} d={path} fill={color} />;
        })}
      </g>
    </svg>
  );
}
