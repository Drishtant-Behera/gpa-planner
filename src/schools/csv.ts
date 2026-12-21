/**
 * A small CSV reader (RFC 4180): commas, quoted fields, doubled quotes inside quotes, CRLF or LF.
 * Written here instead of adding a library, since the catalogs are small and simple.
 */

/** Parses CSV text into rows of strings. Blank lines are skipped. */
export function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = '';
  let inQuotes = false;

  const endField = () => {
    row.push(field);
    field = '';
  };
  const endRow = () => {
    endField();
    if (row.some((cell) => cell !== '')) rows.push(row);
    row = [];
  };

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (inQuotes) {
      if (ch === '"') {
        if (text[i + 1] === '"') {
          field += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        field += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      endField();
    } else if (ch === '\n') {
      endRow();
    } else if (ch !== '\r') {
      field += ch;
    }
  }
  if (inQuotes) throw new Error('CSV: a quoted field is never closed');
  if (field !== '' || row.length > 0) endRow();
  return rows;
}

/**
 * Parses CSV text whose first row is a header into one object per row, keyed by header name.
 * Throws if a row has a different number of cells than the header, or a required column is missing.
 */
export function parseCsvRecords(text: string, requiredColumns: readonly string[]): Record<string, string>[] {
  const [header, ...body] = parseCsv(text);
  if (!header) return [];
  const names = header.map((h) => h.trim());
  for (const col of requiredColumns) {
    if (!names.includes(col)) throw new Error(`CSV: missing column "${col}"`);
  }
  return body.map((cells, i) => {
    if (cells.length !== names.length) {
      throw new Error(`CSV: row ${i + 2} has ${cells.length} cells, the header has ${names.length}`);
    }
    const record: Record<string, string> = {};
    names.forEach((name, j) => {
      record[name] = (cells[j] ?? '').trim();
    });
    return record;
  });
}
