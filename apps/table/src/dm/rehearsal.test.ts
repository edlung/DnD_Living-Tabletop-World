import { afterEach, beforeEach, expect, it, vi } from 'vitest';

import { store } from '../html.ts';
import { endForgotten, rehearsing, setRehearsal } from './rehearsal.ts';

beforeEach(() => {
  const kept = new Map<string, string>();
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => kept.get(key) ?? null,
    setItem: (key: string, value: string) => kept.set(key, value),
    removeItem: (key: string) => kept.delete(key),
  });
});
afterEach(() => vi.unstubAllGlobals());

it('puts the place, the played steps and the finds back when a rehearsal ends', () => {
  store.set('ribbon:demo', 3);
  store.set('found:demo', ['key']);
  setRehearsal('demo', true);
  expect(rehearsing('demo')).toBe(true);
  store.set('ribbon:demo', 9);
  store.set('found:demo', ['key', 'map']);
  store.set('steps-played:demo', { yard: [1, 2] });
  setRehearsal('demo', false);
  expect(store.get('ribbon:demo', 0)).toBe(3);
  expect(store.get('found:demo', [])).toEqual(['key']);
  // What was not there before is not there after: every reader finds its own beginning.
  expect(store.get('steps-played:demo', {})).toEqual({});
});

it('ends a rehearsal the last window left open', () => {
  setRehearsal('demo', true);
  store.set('ribbon:demo', 5);
  endForgotten('demo');
  // Still going on in this window: nothing is taken back under the master's hands.
  expect(store.get('ribbon:demo', 0)).toBe(5);
  setRehearsal('demo', false);
  store.set('rehearsal:demo', { ribbon: 1 });
  store.set('ribbon:demo', 7);
  endForgotten('demo');
  expect(store.get('ribbon:demo', 0)).toBe(1);
});
