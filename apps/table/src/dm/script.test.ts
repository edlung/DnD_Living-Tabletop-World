import { describe, expect, it, vi } from 'vitest';

import type { Campaign, Step } from '../data.ts';
import { scenePlayed } from './script.ts';

describe('a scene played through (playtest 2026-12-09)', () => {
  const book = { id: 'played' } as unknown as Campaign;
  const scene: Step[] = [
    { kind: 'do', text: 'Откройте дверь.' },
    { kind: 'roll', text: 'Бросок.', optional: true },
    { kind: 'end', text: 'Сцена закончена.' },
  ];
  const tick = (page: string, marks: number[]) => {
    localStorage.setItem('ltw-table:steps-played:played', JSON.stringify({ [page]: marks }));
  };

  it('is one whose last step is ticked, or every step but the «по ситуации» ones', () => {
    const map = new Map<string, string>();
    vi.stubGlobal('localStorage', {
      getItem: (key: string) => map.get(key) ?? null,
      setItem: (key: string, value: string) => {
        map.set(key, value);
      },
    });
    expect(scenePlayed(book, 'a', scene, 'Вслух.')).toBe(false);
    tick('a', [0, 1]);
    expect(scenePlayed(book, 'a', scene, 'Вслух.')).toBe(false);
    tick('a', [3]);
    expect(scenePlayed(book, 'a', scene, 'Вслух.')).toBe(true);
    tick('b', [0]);
    expect(scenePlayed(book, 'b', scene.slice(0, 2), undefined)).toBe(true);
    expect(scenePlayed(book, 'c', [], 'Вслух.')).toBe(false);
    vi.unstubAllGlobals();
  });
});
