import { afterEach, beforeEach, expect, it, vi } from 'vitest';

import { sendKept } from '../remote/relay.ts';
import { bindKeep, type Keep } from './card-keep.ts';
import type { Kept } from './hero-state.ts';

vi.mock('../remote/relay.ts', () => ({ sendKept: vi.fn() }));
vi.mock('../remote/room.ts', () => ({ joinedRoom: () => 'room' }));
vi.mock('../keep.ts', () => ({ keeping: () => Promise.resolve('browser') }));

const UNTOUCHED: Kept = { hp: 24, slots: [] };
let kept: Kept;
let keep: Keep;
/** When each word about the hero went, in seconds after the player wrote it. */
let went: number[];
let wrote: number;

/** What the relay answers in turn: how many books heard, null for a line that gave nothing back. */
function answers(...counts: (number | null)[]): void {
  went = [];
  wrote = Date.now();
  vi.mocked(sendKept).mockImplementation(() => {
    went.push((Date.now() - wrote) / 1_000);
    return Promise.resolve(counts[Math.min(went.length, counts.length) - 1] ?? null);
  });
}
function write(about: string): void {
  kept = { ...kept, about };
  keep.changed();
}
const seconds = (n: number) => vi.advanceTimersByTimeAsync(n * 1_000);

beforeEach(async () => {
  vi.useFakeTimers();
  vi.setSystemTime(1_000_000);
  vi.stubGlobal('document', { visibilityState: 'visible' });
  vi.stubGlobal('window', globalThis);
  kept = UNTOUCHED;
  answers(1);
  keep = bindKeep({
    root: { querySelector: () => null } as unknown as HTMLElement,
    ...{ campaign: 'book', hero: 'sonya', level: 3, levelKey: 'level', stateKey: 'state' },
    ...{ untouched: UNTOUCHED, had: null, kept: () => kept, adopt: () => undefined },
  });
  await seconds(20);
});
afterEach(() => {
  keep.stop();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

it('says a word the book heard once more, and then is quiet', async () => {
  answers(1);
  write('Боится тишины.');
  await seconds(60);
  expect(went).toEqual([2, 6]);
});

it('says the second word again in seconds when it did not arrive', async () => {
  answers(1, null, 1);
  write('Боится тишины.');
  await seconds(60);
  expect(went).toEqual([2, 6, 9]);
});

it('says a word nobody heard again, and once more after it was heard', async () => {
  answers(null, 0, 1);
  write('Боится тишины.');
  await seconds(60);
  expect(went).toEqual([2, 5, 11, 15]);
});

it('does not ask a closed book for ever: the next beat of the link does', async () => {
  answers(0);
  write('Боится тишины.');
  await seconds(300);
  expect(went).toEqual([2, 5, 11, 23]);
  answers(1);
  keep.linked();
  await seconds(60);
  expect(went).toEqual([0.3, 4.3]);
});

it('gives a newer word its own tries, and says nothing after the card is gone', async () => {
  answers(0);
  write('Боится тишины.');
  await seconds(10);
  write('Боится тишины и воды.');
  await seconds(4);
  expect(went).toEqual([2, 5, 12]);
  keep.stop();
  await seconds(60);
  expect(went).toEqual([2, 5, 12]);
});
