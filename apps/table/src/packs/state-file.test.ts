import { describe, expect, it } from 'vitest';

import { STATE_PREFIX } from '../html.ts';
import { loadState, peekState, saveState, StateFileError } from './state-file.ts';

/** A `localStorage` stand-in. */
function memory(initial: Record<string, string> = {}) {
  const map = new Map(Object.entries(initial));
  return {
    map,
    get length() {
      return map.size;
    },
    key: (i: number) => [...map.keys()][i] ?? null,
    getItem: (key: string) => map.get(key) ?? null,
    setItem: (key: string, value: string) => {
      map.set(key, value);
    },
  };
}

describe('the table state file', () => {
  it('carries the table keys only, and puts them back', () => {
    const from = memory({
      [`${STATE_PREFIX}page:lighthouse`]: '12',
      [`${STATE_PREFIX}hero:lighthouse:asya`]: '{"hp":20,"slots":[1]}',
      'another-site-key': 'x',
    });
    const file = saveState(from, new Date('2026-11-29T20:00:00Z'));
    expect(Object.keys(file.entries).sort()).toEqual([
      `${STATE_PREFIX}hero:lighthouse:asya`,
      `${STATE_PREFIX}page:lighthouse`,
    ]);
    const to = memory();
    // Looked at first, with nothing written: the DM is asked before the table's state is replaced.
    expect(peekState(JSON.stringify(file))).toEqual({
      count: 2,
      saved: '2026-11-29T20:00:00.000Z',
    });
    expect(to.map.size).toBe(0);
    expect(() => peekState('not json')).toThrow(StateFileError);
    expect(loadState(to, JSON.stringify(file))).toBe(2);
    expect(to.getItem(`${STATE_PREFIX}page:lighthouse`)).toBe('12');
  });

  it('refuses other files and skips foreign or broken entries', () => {
    const to = memory();
    expect(() => loadState(to, 'not json')).toThrow(StateFileError);
    expect(() => loadState(to, '{"kind":"something-else","version":1,"entries":{}}')).toThrow(
      StateFileError,
    );
    const written = loadState(
      to,
      JSON.stringify({
        kind: 'ltw-table-state',
        version: 1,
        saved: '',
        entries: {
          'session-token': '"steal"',
          [`${STATE_PREFIX}page:x`]: 'not json',
          [`${STATE_PREFIX}ribbon:x`]: '3',
        },
      }),
    );
    expect(written).toBe(1);
    expect([...to.map.keys()]).toEqual([`${STATE_PREFIX}ribbon:x`]);
  });
});
