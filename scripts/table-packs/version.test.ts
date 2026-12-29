import { createHash } from 'node:crypto';
import { describe, expect, it } from 'vitest';

import { packVersion } from './version.ts';

const bytes = (words: string) => new TextEncoder().encode(words);
const book = bytes('{"title":"Маяк"}');
const lamp = { path: 'img/lamp.webp', bytes: bytes('lamp') };
const door = { path: 'img/door.webp', bytes: bytes('door') };

describe('the version of a pack', () => {
  it('is the text and every picture, path and bytes, one after another', () => {
    const whole = createHash('sha256').update('{"title":"Маяк"}img/lamp.webplampimg/door.webpdoor');
    expect(packVersion(book, [lamp, door])).toBe(whole.digest('hex').slice(0, 12));
  });

  it('changes with a picture painted anew under its old name', () => {
    const anew = { ...lamp, bytes: bytes('lamp at night') };
    expect(packVersion(book, [anew, door])).not.toBe(packVersion(book, [lamp, door]));
  });
});
