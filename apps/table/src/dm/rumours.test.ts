import { beforeEach, describe, expect, it } from 'vitest';
import type { Campaign } from '../data.ts';
import { drawRumour, markRumour, rumoursTold, truthOf } from './rumours.ts';

const kept = new Map<string, string>();
beforeEach(() => {
  kept.clear();
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    value: {
      getItem: (name: string) => kept.get(name) ?? null,
      setItem: (name: string, value: string) => kept.set(name, value),
    },
  });
});
const book = (count: number) =>
  ({
    id: 'thorn-abbey',
    pocket: {
      rumours: Array.from({ length: count }, (_, n) => ({
        text: `слух ${String(n)}`,
        truth: 'true',
      })),
    },
  }) as unknown as Campaign;

describe('what people say', () => {
  it('gives what the table has not heard yet, and never the open one again', () => {
    const campaign = book(4);
    markRumour(campaign, 0, true);
    markRumour(campaign, 2, true);
    expect(drawRumour(campaign, 1, () => 0)).toBe(3);
    expect(drawRumour(campaign, 1, () => 0.99)).toBe(3);
  });

  it('begins anew when all were told, without repeating the one on the page', () => {
    const campaign = book(3);
    for (const n of [0, 1, 2]) markRumour(campaign, n, true);
    expect(drawRumour(campaign, 0, () => 0)).toBe(1);
    expect(drawRumour(book(1), 0, () => 0)).toBe(0);
    expect(drawRumour(book(0), null, () => 0)).toBeNull();
  });

  it('takes a rumour back that the master kept to himself', () => {
    const campaign = book(3);
    markRumour(campaign, 1, true);
    markRumour(campaign, 1, true);
    expect(rumoursTold(campaign)).toEqual([1]);
    markRumour(campaign, 1, false);
    expect(rumoursTold(campaign)).toEqual([]);
  });

  it('says how true it is in the book’s words', () => {
    expect(truthOf({ text: '', truth: 'true' })).toBe('Правда');
    expect(truthOf({ text: '', truth: 'false' })).toBe('Ложь');
    expect(truthOf({ text: '', truth: 'partial' })).toBe('Отчасти правда');
  });
});
