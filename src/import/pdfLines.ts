/** Rebuilds readable lines from the scattered pieces of text in a PDF page. Pure, so it can be tested. */
export interface Piece {
  text: string;
  /** Left edge and baseline. PDF pages count y upwards from the bottom. */
  x: number;
  y: number;
  width: number;
  height: number;
}

/**
 * A Genesis transcript prints two school years side by side. Reading the left half and then the right
 * half keeps each year's courses together under its own heading.
 */
export function pageLines(pieces: readonly Piece[], pageWidth: number): string[] {
  const middle = rightColumn(pieces) ?? pageWidth / 2;
  return [...halfLines(pieces.filter((p) => p.x < middle)), ...halfLines(pieces.filter((p) => p.x >= middle))];
}

/**
 * Where the right-hand year starts: at the "Grade" that begins the second heading on a line like
 * "Grade 09 Year 2024-25 ... Grade 10 Year 2025-26". null when no line has two years.
 */
function rightColumn(pieces: readonly Piece[]): number | null {
  const years = pieces.filter((p) => /\d{4}-\d{2}\s*$/.test(p.text));
  for (const left of years) {
    const right = years.find((p) => Math.abs(p.y - left.y) <= 2 && p.x > left.x);
    if (!right) continue;
    const starts = pieces.filter((p) => Math.abs(p.y - left.y) <= 2 && /^\s*Grade\b/.test(p.text) && p.x > left.x && p.x <= right.x);
    if (starts.length > 0) return Math.max(...starts.map((p) => p.x)) - 2;
  }
  return null;
}

function halfLines(pieces: readonly Piece[]): string[] {
  const rows: Piece[][] = [];
  for (const p of pieces.filter((q) => q.text.trim() !== '').sort((a, b) => b.y - a.y)) {
    const row = rows[rows.length - 1];
    const first = row?.[0];
    if (row && first && Math.abs(first.y - p.y) <= Math.max(2, first.height * 0.4)) row.push(p);
    else rows.push([p]);
  }
  return rows.map((row) => {
    let line = '';
    let end: number | null = null;
    for (const p of row.sort((a, b) => a.x - b.x)) {
      const gap = end === null ? 0 : p.x - end;
      line += (gap > p.height ? '\t' : gap > p.height * 0.12 ? ' ' : '') + p.text;
      end = p.x + p.width;
    }
    return line;
  });
}
