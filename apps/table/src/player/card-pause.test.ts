import { beforeEach, expect, it, vi } from 'vitest';

import { sendPause } from '../remote/relay.ts';
import { askPause, pauseSeen } from './card-pause.ts';

vi.mock('../remote/relay.ts', () => ({ sendPause: vi.fn() }));
vi.mock('../remote/room.ts', () => ({ joinedRoom: () => 'room' }));

beforeEach(() => {
  pauseSeen('book');
});

it('says the call went, and «Мастер увидел» only after the book’s word, once', async () => {
  vi.mocked(sendPause).mockResolvedValue(1);
  expect(pauseSeen('book')).toBe(false);
  expect(await askPause('book')).toContain('Просьба ушла мастеру');
  expect(pauseSeen('another')).toBe(false);
  expect(pauseSeen('book')).toBe(true);
  expect(pauseSeen('book')).toBe(false);
});

it('does not wait for an answer when the call did not reach an open book', async () => {
  vi.mocked(sendPause).mockResolvedValue(0);
  expect(await askPause('book')).toContain('Книга мастера сейчас закрыта');
  vi.mocked(sendPause).mockResolvedValue(null);
  expect(await askPause('book')).toContain('Нет связи со столом');
  expect(pauseSeen('book')).toBe(false);
});

it('forgets a call the DM answered much later', async () => {
  vi.mocked(sendPause).mockResolvedValue(1);
  await askPause('book');
  expect(pauseSeen('book', Date.now() + 16 * 60_000)).toBe(false);
});
