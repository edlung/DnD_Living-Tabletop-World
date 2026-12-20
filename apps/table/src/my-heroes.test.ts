import { describe, expect, it } from 'vitest';

import { MAX, withHero, type MyHero } from './my-heroes.ts';

const hero = (n: number, more: Partial<MyHero> = {}): MyHero => ({
  campaign: 'lighthouse',
  hero: `hero${String(n)}`,
  name: `Герой ${String(n)}`,
  book: 'Маяк Между Ветрами',
  link: `player-lighthouse-hero${String(n)}`,
  at: n,
  ...more,
});

describe('the heroes a player’s device opened', () => {
  it('puts the hero opened now first, once', () => {
    const list = [hero(1), hero(2)];
    expect(withHero(list, hero(2, { at: 9, link: 'player-lighthouse-hero2~room' }))).toEqual([
      hero(2, { at: 9, link: 'player-lighthouse-hero2~room' }),
      hero(1),
    ]);
    // The same hero's key in another book is another hero.
    expect(withHero(list, hero(1, { campaign: 'acorn-express' }))).toHaveLength(3);
  });

  it('keeps the newest few, and takes no address it could not open', () => {
    const many = Array.from({ length: MAX }, (_, i) => hero(i));
    const next = withHero(many, hero(99));
    expect(next).toHaveLength(MAX);
    expect(next[0]?.hero).toBe('hero99');
    expect(next.at(-1)?.hero).toBe(`hero${String(MAX - 2)}`);
    expect(withHero(many, hero(100, { link: '' }))).toEqual(many);
    expect(withHero(many, hero(100, { link: 'x'.repeat(4001) }))).toEqual(many);
  });
});
