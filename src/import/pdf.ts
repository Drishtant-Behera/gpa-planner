/**
 * Gets the text out of a transcript PDF, inside the browser. pdf.js is large, so it is only loaded when
 * a student picks a file. It comes from this site, not from an outside server.
 */
import workerUrl from 'pdfjs-dist/legacy/build/pdf.worker.min.mjs?url';
import { pageLines, type Piece } from './pdfLines';

const MAX_BYTES = 10_000_000;
const MAX_PAGES = 10;

export async function pdfText(file: File): Promise<string> {
  if (file.size > MAX_BYTES) throw new Error('file too large');
  const { getDocument, GlobalWorkerOptions } = await import('pdfjs-dist/legacy/build/pdf.mjs');
  GlobalWorkerOptions.workerSrc = workerUrl;
  const task = getDocument({ data: new Uint8Array(await file.arrayBuffer()), disableFontFace: true, useSystemFonts: false, verbosity: 0 });
  try {
    const pdf = await task.promise;
    const lines: string[] = [];
    for (let n = 1; n <= Math.min(pdf.numPages, MAX_PAGES); n++) {
      const page = await pdf.getPage(n);
      const { items } = await page.getTextContent();
      const pieces = items.flatMap((i): Piece[] =>
        'str' in i ? [{ text: i.str, x: i.transform[4], y: i.transform[5], width: i.width, height: i.height || Math.abs(i.transform[3]) }] : [],
      );
      lines.push(...pageLines(pieces, page.getViewport({ scale: 1 }).width));
    }
    return lines.join('\n');
  } finally {
    await task.destroy();
  }
}
