import { describe, expect, it } from 'vitest';

import { replaceState, sameTable, stale } from './state-copies.ts';
import { saveState, type StateFile } from './state-file.ts';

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
    removeItem: (key: string) => {
      map.delete(key);
    },
  };
}

const state = (entries: Record<string, string>): StateFile => saveState(memory(entries));

describe('copies of the table’s state on the device', () => {
  it('tell the same table from a changed one, whenever it was saved or last touched', () => {
    const a = state({ 'ltw-table:page:lighthouse': '7', 'ltw-table:meta:changed': '1' });
    const b = state({ 'ltw-table:page:lighthouse': '7', 'ltw-table:meta:changed': '2' });
    const c = state({ 'ltw-table:page:lighthouse': '8', 'ltw-table:meta:changed': '2' });
    const d = state({ 'ltw-table:page:lighthouse': '7', 'ltw-table:ribbon:lighthouse': '7' });
    expect(sameTable(a, b)).toBe(true);
    expect(sameTable(a, c)).toBe(false);
    expect(sameTable(a, d)).toBe(false);
  });

  it('keep the newest five', () => {
    expect(stale([5, 1, 3, 2, 4])).toEqual([]);
    expect(stale([5, 1, 3, 2, 4, 7, 6])).toEqual([2, 1]);
    expect(stale([3, 1, 2], 1)).toEqual([2, 1]);
  });

  it('put the state back as it was: what the copy does not hold is taken away', () => {
    const storage = memory({
      'ltw-table:page:lighthouse': '31',
      'ltw-table:fight:lighthouse:dock-keepers': '{"round":4}',
      theme: 'dark',
    });
    const copy = state({
      'ltw-table:page:lighthouse': '7',
      'ltw-table:journal:lighthouse': '[]',
    });
    expect(replaceState(storage, copy)).toBe(2);
    expect(Object.fromEntries(storage.map)).toEqual({
      'ltw-table:page:lighthouse': '7',
      'ltw-table:journal:lighthouse': '[]',
      // Nothing else of the site's storage is touched.
      theme: 'dark',
    });
  });

  it('write no key outside the table’s own', () => {
    const storage = memory();
    const file = { ...state({}), entries: { evil: '1', 'ltw-table:level:x': '4' } } as StateFile;
    expect(replaceState(storage, file)).toBe(1);
    expect([...storage.map.keys()]).toEqual(['ltw-table:level:x']);
  });
});
