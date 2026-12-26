import { dmText } from '../../dm/cards.ts';
import { BOX, boxesOf } from '../../dm/master-sheet.ts';
import { esc, h, raw, type Html } from '../../html.ts';
import { cx } from '../view.ts';

/**
 * The words of a sheet, set so that the eye finds a line in the middle of a scene. The books write
 * them as plain lines (`docs/CAMPAIGN_TEXT_STANDARD.md` §11): a line begins with the name of its
 * section («Часы. …»), a line of capitals is a heading, `[ ]` is a box to tick, ` | ` parts the cells
 * of a small table.
 */
const HEADING = /^[^а-яё]{0,60}[А-ЯЁ]{2}[^а-яё]{0,60}$/;
/** «Часы», «Вечер 1»: a few words on a line of their own. */
const ALONE = /^[А-ЯЁ][^.,:;!?…|→·—[\]☐□]{1,30}$/;
/** «ОТМЕТКИ, где поставить…»: words in capitals at the head of a line. */
const CAPITALS = /^[А-ЯЁ][А-ЯЁ]+(?:[\s,–—-]+«?[А-ЯЁ]+»?)*(?=[\s.:,(]|$)/;
/** «Ходы Овелны.»: a short name with a full stop, its quotes closed. */
const NAME = /^(?:«[^»]*»|[^.:|«»[☐□])+\.(?=\s)/;
const LISTED = /^(?:·|—|\[ \]|☐|□|\d+[.:]?)\s/;

/** What stands before the name in a list, and the name. */
function headOf(line: string): readonly [number: string, name: string] {
  const number = /^(?:·|\d+[.:]?)\s+/.exec(line)?.[0] ?? '';
  const words = line.slice(number.length);
  const name = CAPITALS.exec(words)?.[0] ?? NAME.exec(words)?.[0] ?? '';
  return [number, name.length <= 48 && /[а-яё]/i.test(name) ? name : ''];
}

const cells = (line: string | undefined): readonly string[] =>
  (line ?? '').split(' | ').map((x) => x.trim());

/** The lines from `at` that make one table: three or more with the same three or more cells. */
function rowsFrom(lines: readonly string[], at: number): readonly (readonly string[])[] {
  const wide = cells(lines[at]).length;
  if (wide < 3) return [];
  let to = at;
  while (cells(lines[to]).length === wide) to += 1;
  return to - at < 3 ? [] : lines.slice(at, to).map(cells);
}

/** A cell with nothing to say: in the table its dash holds the place, in a list it is left out. */
const NOTHING = /^[—–-]$/;

/** Its first line names the columns; where a page is narrow each cell says the name itself. */
function tableOf([head = [], ...rows]: readonly (readonly string[])[]): Html {
  const [corner = '', ...names] = head;
  return h`<table class="sheet-grid"><thead><tr><td>${corner}</td>${names.map((x) => h`<th scope="col">${x}</th>`)}</tr></thead><tbody>${rows.map(
    ([name = '', ...row]) =>
      h`<tr><th scope="row">${name}</th>${row.map((x, i) => h`<td ${NOTHING.test(x) ? raw('class="nothing" ') : ''}data-of="${names[i] ?? ''}">${x}</td>`)}</tr>`,
  )}</tbody></table>`;
}

function lineOf(line: string): string {
  if (HEADING.test(line) || ALONE.test(line)) return h`<h3>${line}</h3>`.text;
  const [number, name] = headOf(line);
  const rest = line.slice(name ? number.length + name.length : 0);
  const text = rest.trim() ? dmText(rest).text : '<p></p>';
  const head = name ? `${esc(number)}<b>${esc(name)}</b>${/^\s/.test(rest) ? ' ' : ''}` : '';
  return text.replace('<p>', () => `<p${LISTED.test(line) ? ' class="listed"' : ''}>${head}`);
}

/** The box takes the first word after it along: a finger finds both, and no line parts them. */
const PRINTED = new RegExp(`(?:${BOX.source})(?:\\s?([\\p{L}\\d«(+−][^\\s<[☐□]*))?`, 'gu');

export function sheetWords(text: string, ticked: readonly string[]): Html {
  const lines = text
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean);
  const out: string[] = [];
  for (let at = 0; at < lines.length; at += 1) {
    const rows = rowsFrom(lines, at);
    out.push(rows.length ? tableOf(rows).text : lineOf(lines[at] ?? ''));
    at += Math.max(0, rows.length - 1);
  }
  const boxes = boxesOf(text);
  let n = -1;
  return raw(
    out.join('').replace(PRINTED, (_all, word: string | undefined) => {
      n += 1;
      const stands = boxes[n] ?? '';
      return h`<button type="button" class="${cx('sheet-box', !word && 'bare')}" role="checkbox" aria-checked="${String(ticked.includes(stands))}" aria-label="${stands}" data-act="g-sheet-tick" data-n="${n}"><i aria-hidden="true"></i>${raw(word ?? '')}</button>`
        .text;
    }),
  );
}
