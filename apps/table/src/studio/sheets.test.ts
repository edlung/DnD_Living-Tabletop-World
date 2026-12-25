import { beforeEach, describe, expect, it, vi } from 'vitest';

import { withStrangers } from '../growth/strangers.ts';
import type { Growth } from '../growth/types.ts';
import type { OwnHero } from '../own-heroes.ts';
import { loadState, saveGroupState } from '../packs/state-file.ts';
import { inviteFragment, readInvite, sheetOf, type MadeForMaster } from './link.ts';
import { facePicture, keepSheet, readSheet, studioId, studioSheet, wovenFor } from './sheets.ts';

/** A hero painted for one player (ADR 0126), as the devices of a table keep them. */
class Memory {
  readonly #map = new Map<string, string>();
  get length() {
    return this.#map.size;
  }
  key = (i: number) => [...this.#map.keys()][i] ?? null;
  getItem = (key: string) => this.#map.get(key) ?? null;
  setItem = (key: string, value: string) => void this.#map.set(key, value);
  removeItem = (key: string) => void this.#map.delete(key);
}
let memory = new Memory();
beforeEach(() => {
  memory = new Memory();
  vi.stubGlobal('localStorage', memory);
});

const ID = 'ab'.repeat(16);
const face = { book: 'studio', hero: ID };
const path = (key: string, mine = true) => ({
  ...{ key, title: `Путь ${key}`, deed: 'Отдай карту.', skill: 'Лист', effect: 'Сложи карту.' },
  ...{ gift: 'Кому?', echo: 'Можешь спросить.' },
  ...(mine
    ? {
        threads: ['раз', 'два', 'три'],
        deedAt: { 's-1': 'Предложите.' },
        skillAt: { 's-9': 'Спросите.' },
      }
    : {}),
});
const made: MadeForMaster = {
  ...{ id: ID, book: 'lighthouse', table: 'lighthouse', stand: 'taken', who: null, portraits: [1] },
  ...{ chosen: 1, word: '', seat: '', jobs: {}, left: {}, ties: [], changed: 1, figure: true },
  story: { about: 'Коротко.', story: 'История.', tie: 'runa' },
  woven: {
    ...{ bond: 'Связь', arrival: 'Приход', beginning: 'Начало' },
    paths: [path('w1-1-abab'), path('w1-2-abab')],
  },
};
/** What a phone and a TV are told: no prompt, no thread, no other side. */
const told = readSheet({
  ...{ id: ID, book: 'lighthouse', figure: true, about: 'Коротко.', story: 'История.' },
  paths: [path('w1-1-abab', false), path('w1-2-abab', false)],
});
const hero = (key = 'own-1'): OwnHero => ({ key, name: 'Нюта', build: 'wizard-scholar', face });
const GROWTH: Growth = { heroes: {}, pacts: {} };

describe('a painted hero’s sheet', () => {
  it('keeps the master’s side when the table’s plain word comes after it', () => {
    const mine = sheetOf(made);
    if (!mine || !told) throw new Error('sheet');
    keepSheet(mine);
    keepSheet(told);
    expect(studioSheet(ID)?.mine?.bond).toBe('Связь');
    expect(studioSheet(ID)?.paths[0]?.deedAt).toEqual({ 's-1': 'Предложите.' });
  });

  it('is read field by field: a wrong one is no hero, half the paths are none', () => {
    expect(readSheet({ id: '../x', book: 'lighthouse' })).toBeNull();
    expect(readSheet({ id: ID, book: 'lighthouse', paths: [path('w1-1')] })?.paths).toEqual([]);
    expect(studioId({ book: 'studio', hero: 'tess' })).toBeNull();
    expect(studioId({ book: 'lighthouse', hero: ID })).toBeNull();
    expect(facePicture(ID).src).toBe(`studio/v1/pictures/${ID}/face.webp`);
  });

  it('gives its paths in the book they were written for, and a tale in any other', () => {
    if (told) keepSheet(told);
    const there = withStrangers(GROWTH, { id: 'lighthouse.2', heroes: [] }, [hero()]);
    expect(there?.heroes['own-1']?.paths[0].key).toBe('w1-1-abab');
    const elsewhere = withStrangers(GROWTH, { id: 'thorn-abbey', heroes: [] }, [hero()]);
    expect(elsewhere?.heroes['own-1']?.paths[0].key).not.toBe('w1-1-abab');
    expect(wovenFor(face, 'lighthouse')?.beginning).toBe('');
  });

  it('goes along with its table’s file, and with no other table’s', () => {
    const mine = sheetOf(made);
    if (mine) keepSheet(mine);
    memory.setItem('ltw-studio', '{"token":"secret"}');
    memory.setItem('ltw-table:journal:lighthouse', '[]');
    const without = saveGroupState(memory, 'lighthouse');
    expect(Object.keys(without.entries)).not.toContain(`ltw-table:studiohero:${ID}`);
    memory.setItem('ltw-table:ownheroes:lighthouse', JSON.stringify({ next: 2, list: [hero()] }));
    const file = saveGroupState(memory, 'lighthouse');
    expect(Object.keys(file.entries)).toContain(`ltw-table:studiohero:${ID}`);
    // The code of the studio belongs to the device, never to a file somebody is sent.
    expect(JSON.stringify(file)).not.toContain('secret');
    memory = new Memory();
    vi.stubGlobal('localStorage', memory);
    loadState(memory, JSON.stringify(file));
    expect(studioSheet(ID)?.mine?.arrival).toBe('Приход');
    // A sheet nobody at the table wears is not written.
    const other = `ltw-table:studiohero:${'cd'.repeat(16)}`;
    loadState(memory, JSON.stringify({ ...file, entries: { ...file.entries, [other]: '{}' } }));
    expect(memory.getItem(other)).toBeNull();
  });
});

describe('an invitation', () => {
  it('is read back from its address, and nothing else is', () => {
    const pen = 'p'.repeat(22);
    expect(readInvite(`#${inviteFragment(ID, pen)}`)).toEqual({ id: ID, pen });
    for (const odd of ['#make-', `#make-${ID}`, `#make-${ID}.short`, `#hero-${ID}.${pen}`])
      expect(readInvite(odd)).toBeNull();
  });
});
