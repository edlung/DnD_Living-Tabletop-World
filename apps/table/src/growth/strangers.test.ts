import { describe, expect, it } from 'vitest';

import type { Hero } from '../data.ts';
import type { OwnHero } from '../own-heroes.ts';
import { heroStage, readRows, take } from './rows.ts';
import { freshTale, NO_BOOK, taleOf, withStrangers } from './strangers.ts';
import { TALES } from './tales.ts';
import { pairKey } from './types.ts';

const own = (n: number, more: Partial<OwnHero> = {}): OwnHero => ({
  ...{ key: `own-${String(n)}`, name: 'Рыжая Соня', build: 'bard-minstrel' },
  face: { book: 'lighthouse', hero: 'finn' },
  ...more,
});
const written = ['finn', 'tess', 'asya', 'mika', 'olta', 'rem', 'yar', 'kai'];
const campaign = { heroes: written.map((key) => ({ key }) as Hero) };

describe('a path for a hero no book knows', () => {
  it('stands beside the book’s own and is called by the hero’s name', () => {
    const growth = withStrangers(NO_BOOK, campaign, [own(1, { tale: 'home' })]);
    const mine = growth?.heroes['own-1'];
    expect(mine?.paths.map((path) => path.key)).toEqual(['roof-smoke', 'road-hearth']);
    expect(mine?.beginning).toContain('Соня');
    expect(JSON.stringify(mine)).not.toContain('{имя}');
    expect(Object.keys(growth?.pacts ?? {})).toHaveLength(written.length);
    // A book that has no paths has none for a stranger either.
    expect(withStrangers(null, campaign, [own(1)])).toBeNull();
    expect(withStrangers(NO_BOOK, campaign, [])).toBe(NO_BOOK);
  });
  it('gives one stranger another word for everybody at the table', () => {
    const growth = withStrangers(NO_BOOK, campaign, [own(1)]);
    const titles = written.map((key) => growth?.pacts[pairKey('own-1', key)]?.title);
    expect(new Set(titles).size).toBe(written.length);
  });
  it('gives a company that came together a word for every two', () => {
    const five = [1, 2, 3, 4, 5].map((n) => own(n));
    const growth = withStrangers(NO_BOOK, { heroes: [] }, five);
    const pacts = Object.values(growth?.pacts ?? {});
    expect(pacts).toHaveLength(10);
    expect(new Set(pacts.map((pact) => pact.title)).size).toBe(10);
  });
  it('is walked like any other', () => {
    const growth = withStrangers(NO_BOOK, campaign, [own(1, { tale: 'escape' })]);
    if (!growth) throw new Error('no growth');
    const rows = { heroes: {}, pacts: {} };
    const deed = {
      kind: 'deed',
      hero: 'own-1',
      path: 'quiet-exit',
      text: 'Вывела сторожа.',
    } as const;
    const next = take(growth, rows, deed, 5);
    if (typeof next === 'string') throw new Error(next);
    expect(heroStage(next.heroes['own-1'])).toBe('choose');
    expect(readRows(growth, next)).toEqual(next);
  });
});

describe('which story', () => {
  it('is the one chosen, or the next in turn', () => {
    expect(taleOf(own(1)).id).toBe(TALES[0].id);
    expect(taleOf(own(2)).id).toBe(TALES[1]?.id);
    expect(taleOf(own(8, { tale: 'secret' })).id).toBe('secret');
    expect(taleOf(own(3, { tale: 'gone-from-the-client' })).id).toBe(TALES[2]?.id);
  });
  it('is one nobody at the table has, and not the one behind the hero', () => {
    expect(freshTale([own(1), own(2)])).toBe('promise');
    expect(freshTale([], taleOf(own(1)))).toBe(TALES[1]?.id);
    expect(freshTale(TALES.map((tale, i) => own(i + 1, { tale: tale.id })))).toBe(TALES[0].id);
  });
});
