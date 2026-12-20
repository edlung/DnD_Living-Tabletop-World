import { describe, expect, it } from 'vitest';

import { readDiaryAsk } from './diary-share.ts';

describe('the book’s ask for a phone’s diary', () => {
  it('takes only a code of the table’s own kind', () => {
    expect(readDiaryAsk({ code: 'abcd-efgh-jkmn-pqrs' })).toEqual({ code: 'ABCDEFGHJKMNPQRS' });
    expect(readDiaryAsk({ code: 'short' })).toBeNull();
    expect(readDiaryAsk({ code: 7 })).toBeNull();
    expect(readDiaryAsk({})).toBeNull();
  });
});
