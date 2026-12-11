import { describe, expect, it } from 'vitest';

import { callFor } from './builds.ts';

// The Bard and the Druid «широко» (owner 2026-12-10): a spare hero whose description calls for
// the class more than for its own takes it, whatever class that hero is.
describe('the hero a class is called for', () => {
  const hero = (key: string, classId: string, description: string, weapons = ['longsword']) => ({
    key,
    classId,
    description,
    weapons,
  });
  const book = [
    hero('a', 'fighter', 'Воин с мечом.'),
    hero('b', 'rogue', 'Плут с кинжалом.'),
    hero('c', 'barbarian', 'Грузчик, который поёт за работой и носит лютню.'),
    hero('d', 'monk', 'Монах, тихий и спокойный, поёт по утрам.'),
    hero('e', 'paladin', 'Рыцарь с щитом, давший клятву.'),
  ];

  it('is the spare hero whose description calls for the class more than for its own', () => {
    // The porter sings and carries a lute; the monk sings too, but his calm calls for his own.
    expect(callFor(book, 'bard', ['a', 'b'])).toEqual({
      key: 'c',
      choice: { build: 'bard-minstrel' },
    });
  });

  it('is nobody of the smallest party, of a class kept, or without a sign of the class', () => {
    expect(callFor(book, 'bard', ['a', 'b', 'c'])).toBeNull();
    expect(callFor(book, 'bard', ['a', 'b'], ['barbarian'])).toBeNull();
    // Nobody's description speaks of a forest, a herb or a beast.
    expect(callFor(book, 'druid', ['a', 'b'])).toBeNull();
  });

  it('takes a base class only where the book has another hero of it', () => {
    const two = [
      hero('a', 'fighter', 'Воин с мечом.'),
      hero('b', 'cleric', 'Жрица, что знает травы и лесные тропы.'),
    ];
    expect(callFor(two, 'druid', ['a'])).toBeNull();
    const three = [...two, hero('c', 'cleric', 'Жрец храма.')];
    expect(callFor(three, 'druid', ['a'])?.key).toBe('b');
  });

  it('does not take a hero of the class itself', () => {
    const bards = [hero('a', 'bard', 'Певец с лютней.'), hero('b', 'bard', 'Певица.')];
    expect(callFor(bards, 'bard', [])).toBeNull();
  });
});
