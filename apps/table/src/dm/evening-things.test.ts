import { describe, expect, it } from 'vitest';

import type { Chapter } from '../data.ts';
import { thingsFor } from './evening-extras.ts';

const evening = (dmNote: string, sheet = ''): Chapter =>
  ({ dmNote, ...(sheet ? { guide: [{ title: 'Лист мастера', text: sheet }] } : {}) }) as never;

describe('the things an evening is played with', () => {
  it('are the note’s own sentence, whatever stands around it', () => {
    expect(
      thingsFor(
        evening('Часы: два дня. Приготовьте: монету, крышку, блюдце. Монета ждёт до утра.'),
      ),
    ).toEqual(['Приготовьте: монету, крышку, блюдце.']);
    expect(thingsFor(evening('Приготовьте сорок шесть монет или спичек.\nДальше.'))).toEqual([
      'Приготовьте сорок шесть монет или спичек.',
    ]);
  });

  it('are taken from the sheet of a book of one evening', () => {
    expect(thingsFor(evening('', 'ПОД РУКОЙ. Огарок, нитка. Вечер занимает 4 часа.'))).toEqual([
      'Под рукой: огарок, нитка.',
    ]);
  });

  it('are none when the note names none', () => {
    expect(thingsFor(evening('Дом приготовьте к ночи словами. Под рукой у Норы плошка.'))).toEqual(
      [],
    );
  });
});
