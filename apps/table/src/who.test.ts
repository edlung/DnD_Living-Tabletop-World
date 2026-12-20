import { describe, expect, it } from 'vitest';

import { seated, toggled, twoMenOneWoman, type Listed } from './who.ts';

const hero = (key: string, gender: 'm' | 'f' | undefined, trade: string): Listed => ({
  key,
  gender,
  trade,
});
// The starter book's four, and a book of eight.
const lighthouse = [
  hero('finn', 'm', 'fighter'),
  hero('tess', 'f', 'rogue'),
  hero('asya', 'f', 'cleric'),
  hero('mika', 'm', 'wizard'),
];
const eight = [
  hero('a', 'f', 'fighter'),
  hero('b', 'f', 'rogue'),
  hero('c', 'f', 'cleric'),
  hero('d', 'm', 'wizard'),
  hero('e', 'm', 'fighter'),
  hero('f', 'm', 'rogue'),
  hero('g', 'f', 'cleric'),
  hero('h', 'm', 'wizard'),
];

describe('the three heroes a book offers first', () => {
  it('stay the book’s own when they are two men and a woman', () => {
    expect(twoMenOneWoman(lighthouse, ['finn', 'tess', 'mika'])).toEqual(['finn', 'tess', 'mika']);
  });

  it('change one hero when the book’s trio is two women and a man', () => {
    // Nobody spare shares a class: the last of the women steps aside for the man the book has.
    expect(twoMenOneWoman(lighthouse, ['finn', 'tess', 'asya'])).toEqual(['finn', 'tess', 'mika']);
  });

  it('keep the party’s trades when a hero of the same class can come', () => {
    // Three women: the rogue and the fighter step aside for the men of their classes.
    expect(twoMenOneWoman(eight, ['a', 'b', 'c'])).toEqual(['e', 'f', 'c']);
    // Three men: one steps aside for a woman of his class.
    expect(twoMenOneWoman(eight, ['d', 'e', 'f'])).toEqual(['d', 'e', 'b']);
  });

  it('keep the book’s trio when it cannot be done or is not known', () => {
    const women = [hero('a', 'f', 'fighter'), hero('b', 'f', 'rogue'), hero('c', 'f', 'cleric')];
    expect(twoMenOneWoman(women, ['a', 'b', 'c'])).toEqual(['a', 'b', 'c']);
    const unknown = [hero('a', undefined, 'fighter'), ...lighthouse];
    expect(twoMenOneWoman(unknown, ['a', 'tess', 'asya'])).toEqual(['a', 'tess', 'asya']);
    expect(twoMenOneWoman(lighthouse, ['finn', 'tess'])).toEqual(['finn', 'tess']);
  });
});

describe('a press on a hero in «Кто играет»', () => {
  const roster = ['finn', 'tess', 'asya', 'mika'];
  it('takes a hero in or out, in the book’s order', () => {
    expect(toggled(roster, ['finn', 'tess', 'mika'], 'asya', [3, 4])).toEqual(roster);
    expect(toggled(roster, roster, 'tess', [3, 4])).toEqual(['finn', 'asya', 'mika']);
  });

  it('cannot leave the numbers the book is written for', () => {
    expect(toggled(roster, ['finn', 'tess', 'mika'], 'finn', [3, 4])).toBeNull();
    expect(toggled(roster, roster, 'nobody', [3, 4])).toBeNull();
    expect(toggled(['a', 'b', 'c', 'd', 'e'], ['a', 'b', 'c', 'd'], 'e', [3, 4])).toBeNull();
  });
});

describe('a fight’s seats', () => {
  const seat = (entity: string, side: 'party' | 'hostile', x: number) => ({ entity, side, x });
  const fight = [
    seat('finn', 'party', 1),
    seat('keeper', 'hostile', 9),
    seat('tess', 'party', 2),
    seat('asya', 'party', 3),
  ];

  it('stay with the heroes the book wrote the fight with', () => {
    expect(seated(fight, ['finn', 'tess', 'asya'])).toEqual(fight);
  });

  it('go to the heroes at the table when the DM picked others', () => {
    // Mika takes the seat Asya left; the foe is where it was.
    expect(seated(fight, ['finn', 'tess', 'mika'])).toEqual([
      seat('finn', 'party', 1),
      seat('keeper', 'hostile', 9),
      seat('tess', 'party', 2),
      seat('mika', 'party', 3),
    ]);
    expect(seated(fight, ['mika', 'asya', 'rena']).map((c) => c.entity)).toEqual([
      'mika',
      'keeper',
      'rena',
      'asya',
    ]);
  });

  it('draw no seat nobody takes', () => {
    expect(seated(fight, ['tess']).map((c) => c.entity)).toEqual(['keeper', 'tess']);
  });
});
