import { describe, expect, it } from 'vitest';

import { happened } from './outcome.ts';

describe('how it ended, in the table’s words', () => {
  it('reads an «если» line as a plain statement', () => {
    expect(happened('Если герои назвали маршрут Садовнику.')).toBe(
      'Герои назвали маршрут Садовнику',
    );
    expect(happened('Вальд бежал')).toBe('Вальд бежал');
    expect(happened(' если Савву отдали Вальду по сделке; ')).toBe('Савву отдали Вальду по сделке');
  });
});
