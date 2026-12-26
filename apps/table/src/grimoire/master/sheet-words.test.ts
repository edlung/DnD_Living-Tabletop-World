import { describe, expect, it } from 'vitest';

import { sheetWords } from './sheet-words.ts';

const words = (text: string, ticked: readonly string[] = []) => sheetWords(text, ticked).text;

describe('the words of a sheet', () => {
  it('names a section in bold, in a list too', () => {
    expect(words('Часы. Восемь дней.')).toBe('<p><b>Часы.</b> Восемь дней.</p>');
    expect(words('1. Погода места. Монета есть.')).toBe(
      '<p class="listed">1. <b>Погода места.</b> Монета есть.</p>',
    );
    expect(words('ОТМЕТКИ, где поставить')).toBe('<p><b>ОТМЕТКИ</b>, где поставить</p>');
    expect(words('В этом предложении слов слишком много, чтобы быть именем. Да.')).not.toContain(
      '<b>',
    );
  });

  it('makes a heading of a line of capitals and of a few words alone', () => {
    expect(words('ТИХО\nОгонь нашёл судно.')).toBe('<h3>ТИХО</h3><p>Огонь нашёл судно.</p>');
    expect(words('Вечер 1')).toBe('<h3>Вечер 1</h3>');
  });

  it('sets a grid as a table whose cells know their column', () => {
    const grid = words(
      'ПЕРВАЯ | эхо | тень\nЭХО | пожар | уголёк\nТЕНЬ | зарница | темень\nДальше.',
    );
    expect(grid).toContain('<th scope="col">тень</th>');
    expect(grid).toContain('<th scope="row">ЭХО</th><td data-of="эхо">пожар</td>');
    expect(grid).toMatch(/<\/table><p>Дальше\.<\/p>$/);
    // Two answers with a bar between them are not a table.
    expect(words('идёт | не идёт | сам\nготов | нет')).not.toContain('<table');
  });

  it('marks a cell that holds only a dash, for a narrow page to leave out', () => {
    const grid = words(
      'Соперник | Наим | Когда молчит\nГедда | Наим | —\nСельва | — | ждёт — и молчит',
    );
    expect(grid).toContain('<td class="nothing" data-of="Когда молчит">—</td>');
    expect(grid).toContain('<td class="nothing" data-of="Наим">—</td>');
    expect(grid).toContain('<td data-of="Когда молчит">ждёт — и молчит</td>');
    expect(grid.split('class="nothing"')).toHaveLength(3);
  });

  it('gives a box its first word, its name and its tick', () => {
    const text = '[ ] взяты [ ] вернули — двор';
    const [first, second] = words(text, ['вернули — двор']).split('</button>');
    expect(first).toContain('aria-checked="false" aria-label="взяты"');
    expect(first).toMatch(/<\/i>взяты$/);
    expect(second).toContain('aria-checked="true" aria-label="вернули — двор"');
  });

  it('writes no markup of a book’s own', () => {
    expect(words('Знак. <img src=x> & «<b>»')).not.toMatch(/<img|«<b>/);
  });
});
