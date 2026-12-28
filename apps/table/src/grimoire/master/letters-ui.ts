import { nightOn } from '../../dm/room.ts';
import { h, type Html } from '../../html.ts';
import { ink, word } from '../kit.ts';
import { letters, LETTERS } from './letters.ts';

/** How the book is read: by day or by a candle, in which letters. On the table's page and in the help. */
export const readingWays = (): Html =>
  h`<p><b>Как читать книгу.</b></p><p class="words">${ink({ act: 'night' }, nightOn() ? 'Читать при свете дня' : 'Читать при свече', { mark: 'candle', key: 'night' })}</p>
      <p class="words"><b>Буквы:</b> ${LETTERS.map(([size, name]) => word({ act: 'g-letters', data: { size } }, name, letters() === size))}</p>`;
