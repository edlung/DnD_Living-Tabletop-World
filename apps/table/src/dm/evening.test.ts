import { beforeEach, describe, expect, it, vi } from 'vitest';

import type { Campaign } from '../data.ts';
import {
  dropEvening,
  endEvening,
  eveningOn,
  evenings,
  journalOf,
  lastEvening,
  onEveningBegin,
  write,
} from './journal.ts';

const H = 3_600_000;
const M = 60_000;
const day = Date.UTC(2026, 11, 2, 18);
const book = { id: 'test' } as Campaign;
const other = { id: 'other' } as Campaign;
const scene = (n: number) => ({ leaf: `scene:1:${String(n)}`, chapter: 1 });

beforeEach(() => {
  const map = new Map<string, string>();
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => map.get(key) ?? null,
    setItem: (key: string, value: string) => {
      map.set(key, value);
    },
  });
});

describe('an evening is at the table; reading is not (offline Stage 1530)', () => {
  it('logs nothing while the DM reads ahead', () => {
    expect(write(book, 'scene', 'Вечер первый · Праздник', scene(0), day)).toBe(false);
    expect(write(book, 'scene', 'Вечер первый · Пристань', scene(2), day + 5 * M)).toBe(false);
    expect(write(book, 'note', 'Не забыть про лиса', {}, day + 6 * M)).toBe(false);
    expect(write(book, 'tv', 'Звук стола: гавань', { begins: false }, day + 7 * M)).toBe(false);
    expect(journalOf(book)).toEqual([]);
    expect(eveningOn(journalOf(book), day + 8 * M)).toBe(false);
  });

  it('begins with «Начать вечер», and then logs the scenes and the notes', () => {
    const begun = vi.fn();
    const off = onEveningBegin(begun);
    expect(write(book, 'scene', 'Вечер первый', { ...scene(0), begins: true }, day)).toBe(true);
    expect(write(book, 'scene', 'Пристань', scene(2), day + 40 * M)).toBe(true);
    expect(write(book, 'note', 'Лис взял булочку', {}, day + 41 * M)).toBe(true);
    off();
    expect(begun).toHaveBeenCalledTimes(1);
    expect(journalOf(book).map((line) => line.kind)).toEqual(['scene', 'scene', 'note']);
    expect(eveningOn(journalOf(book), day + 42 * M)).toBe(true);
  });

  it('begins with what only a table does, and writes the scene open then first', () => {
    const begun = vi.fn();
    const off = onEveningBegin(begun);
    write(book, 'scene', 'Вечер первый · Праздник', scene(0), day);
    write(book, 'scene', 'Вечер первый · Пристань', scene(2), day + 5 * M);
    // Another book's reading is not this one's.
    write(other, 'scene', 'Чужая сцена', scene(1), day + 6 * M);
    expect(write(book, 'fight', 'Бой «Смотрители причала» начат', {}, day + 9 * M)).toBe(true);
    off();
    expect(begun).toHaveBeenCalledTimes(1);
    expect(journalOf(book)).toEqual([
      { at: day + 9 * M, kind: 'scene', text: 'Вечер первый · Пристань', ...scene(2) },
      { at: day + 9 * M, kind: 'fight', text: 'Бой «Смотрители причала» начат' },
    ]);
    expect(journalOf(other)).toEqual([]);
    // A roll does not begin an evening — a player trying a new card's dice is not the table
    // playing (playtest 2026-12-09, finding 23); a picture on the TV does.
    expect(write(other, 'roll', 'Финн: Атлетика — 17', {}, day + 10 * M)).toBe(false);
    expect(journalOf(other)).toEqual([]);
    expect(write(other, 'tv', 'На ТВ: Гавань', {}, day + 11 * M)).toBe(true);
    expect(write(other, 'roll', 'Финн: Атлетика — 17', {}, day + 12 * M)).toBe(true);
    expect(journalOf(other).map((line) => line.text)).toEqual([
      'Чужая сцена',
      'На ТВ: Гавань',
      'Финн: Атлетика — 17',
    ]);
  });

  it('ends with «Закончить вечер»: what is opened after it is reading again', () => {
    write(book, 'tv', 'На ТВ: Гавань', {}, day);
    expect(endEvening(book, day + 2 * H)).toBe(true);
    expect(endEvening(book, day + 2 * H + M)).toBe(false);
    expect(eveningOn(journalOf(book), day + 2 * H + M)).toBe(false);
    expect(write(book, 'scene', 'Вечер второй', scene(0), day + 2 * H + 5 * M)).toBe(false);
    // The evening just ended is «в прошлый раз» at once, and a new one is another evening.
    expect(lastEvening(journalOf(book), day + 2 * H + 6 * M)?.minutes).toBe(120);
    write(book, 'fight', 'Бой «Смотрители причала» начат', {}, day + 3 * H);
    const all = evenings(journalOf(book));
    expect(all.map((evening) => evening.length)).toEqual([2, 2]);
    expect(all[1]?.[0]).toMatchObject({ kind: 'scene', text: 'Вечер второй' });
  });

  it('ends by itself after six hours with no line', () => {
    write(book, 'tv', 'На ТВ: Гавань', {}, day);
    expect(eveningOn(journalOf(book), day + 6 * H - 1)).toBe(true);
    expect(eveningOn(journalOf(book), day + 6 * H)).toBe(false);
    expect(write(book, 'scene', 'Вечер второй', scene(0), day + 7 * H)).toBe(false);
  });

  it('takes out an evening that was only a try of the book', () => {
    write(book, 'fight', 'Бой начат', {}, day);
    endEvening(book, day + 10 * M);
    write(book, 'tv', 'На ТВ: Гавань', {}, day + 24 * H);
    write(book, 'scene', 'Пристань', scene(2), day + 24 * H + M);
    dropEvening(book, day);
    expect(journalOf(book).map((line) => line.text)).toEqual(['На ТВ: Гавань', 'Пристань']);
    dropEvening(book, day + 5);
    expect(journalOf(book)).toHaveLength(2);
  });
});
