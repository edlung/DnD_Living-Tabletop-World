import { globSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

import { BOX, boxesOf } from '../../apps/table/src/dm/master-sheet.ts';
import { sheetWords } from '../../apps/table/src/grimoire/master/sheet-words.ts';

const root = fileURLToPath(new URL('../../', import.meta.url));

/** Every sheet the library holds: no word is lost or put elsewhere by the setting. */
describe('the sheets of the library', () => {
  const books = globSync('campaigns/**/source/table-guide.json', { cwd: root });
  const plain = (text: string) => text.replace(BOX, '').replace(/ \| |\s|&nbsp;/g, '');
  const read = (markup: string) =>
    markup
      .replace(/<[^>]*>/g, '')
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>')
      .replace(/&quot;/g, '"')
      .replace(/&#39;/g, "'")
      .replace(/&amp;/g, '&');

  it('are there to be read', () => {
    expect(books.length).toBeGreaterThan(40);
  });
  it.each(books)('%s', (path) => {
    const sheets = JSON.parse(readFileSync(`${root}${path}`, 'utf8')) as readonly {
      readonly text: string;
    }[];
    for (const { text } of sheets) {
      const markup = sheetWords(text, []).text;
      expect(plain(read(markup))).toBe(plain(text));
      expect(markup.split('role="checkbox"').length - 1).toBe(boxesOf(text).length);
      expect(markup).not.toMatch(BOX);
    }
  });
});
