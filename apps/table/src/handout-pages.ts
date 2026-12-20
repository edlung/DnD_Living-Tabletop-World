/**
 * A handout cut into pages for the TV (playtest 2026-12-09, finding 18): from the sofa a handout
 * is read in upright type of 4 % of the screen's height, and a long letter does not fit on one
 * paper at that size. The book's «На ТВ», pressed again, turns the page (`dm/call.ts`).
 *
 * The paper is measured in rows, not in letters: a list of short lines fills it sooner than one
 * long paragraph. `ROW` is how many letters a row of the TV's paper surely holds (`tv-sofa.css`
 * keeps the paper's row at 34.5 em of its type, about 70 letters), `ROWS` how much a page holds, a paragraph's gap
 * counted as `GAP` of a row. A page that still runs past the paper (rows of long words) is set a
 * little smaller by the TV itself (`fitPaper` in `tv/views.ts`).
 */
export const ROW = 64;
export const ROWS = 13;
const GAP = 0.33;

/** What a paragraph takes of a page, in rows. */
export const rowsOf = (paragraph: string): number => Math.ceil(paragraph.length / ROW) + GAP;

/**
 * A paragraph's sentences: cut after a full stop, a question, an ellipsis or a closing quote that
 * a space follows. Written without a lookbehind, which Safari before 16.4 does not load (ADR 0100).
 */
const sentences = (paragraph: string): string[] =>
  (paragraph.match(/[\s\S]*?[.!?…»]\s+|[\s\S]+$/g) ?? []).map((s) => s.trimEnd()).filter(Boolean);

/** Sentences of a paragraph too long for one page, gathered into pieces that fit. */
function pieces(paragraph: string, rows: number): string[] {
  const room = Math.floor(rows - GAP) * ROW;
  const out: string[] = [];
  let line = '';
  for (const part of sentences(paragraph)) {
    for (let rest = part; rest; rest = rest.slice(room)) {
      const piece = rest.slice(0, room);
      if (line && line.length + piece.length + 1 > room) {
        out.push(line);
        line = '';
      }
      line = line ? `${line} ${piece}` : piece;
    }
  }
  if (line) out.push(line);
  return out;
}

/** The text's pages, each of whole paragraphs where they fit; one page for a short text. */
export function handoutPages(text: string | null | undefined, rows: number = ROWS): string[] {
  const paragraphs = (text ?? '')
    .split(/\n+/)
    .map((line) => line.trim())
    .filter(Boolean)
    .flatMap((paragraph) => (rowsOf(paragraph) > rows ? pieces(paragraph, rows) : [paragraph]));
  const pages: string[] = [];
  let page = '';
  let taken = 0;
  for (const paragraph of paragraphs) {
    if (page && taken + rowsOf(paragraph) > rows) {
      pages.push(page);
      page = '';
      taken = 0;
    }
    page = page ? `${page}\n${paragraph}` : paragraph;
    taken += rowsOf(paragraph);
  }
  if (page) pages.push(page);
  return pages.length ? pages : [''];
}
