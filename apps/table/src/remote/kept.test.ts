import { describe, expect, it } from 'vitest';

import type { Kept } from '../player/hero-state.ts';
import { cleanCopy, copyFor, judge, readRemoteKept, type RemoteKept } from './kept.ts';

const state: Kept = {
  hp: 12,
  slots: [1, 0],
  max: 31,
  saves: { ok: 1, fail: 2 },
  temp: 4,
  hitDice: 1,
  uses: { 'second-wind': 1 },
  inspired: true,
  coins: { gp: 15, sp: 3 },
  found: [{ id: 'a1b2c3', name: 'Ключ от маяка', note: 'Отдал смотритель' }],
  conditions: ['poisoned'],
  exhaustion: 1,
  concentrating: false,
};
const message = (over: Partial<Record<keyof RemoteKept, unknown>> = {}) => ({
  v: 1,
  campaign: 'lighthouse',
  hero: 'finn',
  level: 3,
  at: 1700,
  state,
  ...over,
});
const heroes = ['finn', 'tess'];

describe('a hero’s kept state between a card and the book', () => {
  it('reads a whole state back as it was', () => {
    expect(cleanCopy(state)).toEqual(state);
    expect(readRemoteKept(message(), 'lighthouse', heroes)).toEqual(message());
  });

  it('leaves out what is not a known field in range', () => {
    const dirty = {
      ...state,
      hp: 12,
      temp: -3,
      hitDice: 2.5,
      uses: { 'second-wind': 1, '<b>': 2, surge: 'many' },
      coins: { gp: 15, dollars: 9 },
      found: [
        { id: 'a1b2c3', name: 'Ключ', note: 'x'.repeat(301) },
        { id: '<i>', name: 'Нет' },
        { id: 'ok', name: '' },
        'thing',
      ],
      conditions: ['poisoned', 'cursed-by-relay'],
      exhaustion: 9,
      fromDm: { conditions: [], concentrating: true },
      script: '<script>',
    };
    expect(cleanCopy(dirty)).toEqual({
      hp: 12,
      slots: [1, 0],
      max: 31,
      saves: { ok: 1, fail: 2 },
      uses: { 'second-wind': 1 },
      inspired: true,
      coins: { gp: 15 },
      found: [{ id: 'a1b2c3', name: 'Ключ' }],
      conditions: ['poisoned'],
      concentrating: false,
    });
    expect(cleanCopy({ slots: [] })).toBeNull();
    expect(cleanCopy({ hp: 1000, slots: [] })).toBeNull();
    expect(cleanCopy([state])).toBeNull();
  });

  it('takes only its own book’s heroes, a level and a time in range', () => {
    expect(readRemoteKept(message(), 'other', heroes)).toBeNull();
    expect(readRemoteKept(message({ hero: 'mika' }), 'lighthouse', heroes)).toBeNull();
    expect(readRemoteKept(message({ level: 0 }), 'lighthouse', heroes)).toBeNull();
    expect(readRemoteKept(message({ level: 21 }), 'lighthouse', heroes)).toBeNull();
    expect(readRemoteKept(message({ at: 1.5 }), 'lighthouse', heroes)).toBeNull();
    // A time far ahead of this device's clock would outrank every later change.
    const day = 86_400_000;
    expect(readRemoteKept(message({ at: 5000 + day }), 'lighthouse', heroes, 5000)).not.toBeNull();
    expect(readRemoteKept(message({ at: 5001 + day }), 'lighthouse', heroes, 5000)).toBeNull();
    expect(
      readRemoteKept(message({ at: Number.MAX_SAFE_INTEGER }), 'lighthouse', heroes),
    ).toBeNull();
    expect(readRemoteKept(message({ state: { slots: [] } }), 'lighthouse', heroes)).toBeNull();
    // «I have nothing» is no state at time 0, and nothing else.
    expect(readRemoteKept(message({ at: 0, state: null }), 'lighthouse', heroes)).toMatchObject({
      at: 0,
      state: null,
    });
    expect(readRemoteKept(message({ at: 5, state: null }), 'lighthouse', heroes)).toBeNull();
    expect(readRemoteKept(message({ at: 0 }), 'lighthouse', heroes)).toBeNull();
  });

  it('sends no DM’s conditions, and a long list of found things loses its oldest in the copy', () => {
    const withDm: Kept = { ...state, fromDm: { conditions: [], concentrating: true } };
    expect(copyFor(withDm)).toEqual(state);
    const many: Kept = {
      ...state,
      found: Array.from({ length: 50 }, (_, i) => ({
        id: `f${String(i)}`,
        name: `Находка ${String(i)}`,
        note: 'я'.repeat(300),
      })),
    };
    const copy = copyFor(many);
    const size = new TextEncoder().encode(JSON.stringify(copy)).length;
    expect(size).toBeLessThanOrEqual(12_000);
    expect(copy.found?.length).toBeGreaterThan(5);
    expect(copy.found?.at(-1)?.id).toBe('f49');
    expect(many.found).toHaveLength(50);
  });

  it('lets the newer state win', () => {
    const heard = readRemoteKept(message(), 'lighthouse', heroes);
    const asks = readRemoteKept(message({ at: 0, state: null }), 'lighthouse', heroes);
    if (!heard || !asks) throw new Error('unread');
    expect(judge(null, heard)).toBe('keep');
    expect(judge({ at: 1699 }, heard)).toBe('keep');
    expect(judge({ at: 1700 }, heard)).toBe('nothing');
    expect(judge({ at: 1701 }, heard)).toBe('give');
    expect(judge({ at: 1 }, asks)).toBe('give');
    expect(judge(null, asks)).toBe('nothing');
  });
});
