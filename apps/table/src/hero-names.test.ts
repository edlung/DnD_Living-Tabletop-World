import { describe, expect, it } from 'vitest';

import { cleanName, nameFromLink, nameToLink } from './hero-names.ts';
import { readRemoteTable } from './remote/table.ts';

describe('a hero’s name given by the table', () => {
  it('is kept short and tidy', () => {
    expect(cleanName('  Борода \n Рыжая ')).toBe('Борода Рыжая');
    expect(cleanName('x'.repeat(60))).toHaveLength(40);
    expect(cleanName('   ')).toBe('');
  });

  it('rides in a link without a dot or a tilde, and comes back whole', () => {
    for (const name of ['Борода', 'Тэс «Игла» О’Нил', 'Ёж 3-й', 'Zoë']) {
      const link = nameToLink(name);
      expect(link).toMatch(/^[A-Za-z0-9_-]+$/);
      expect(nameFromLink(link)).toBe(name);
    }
    expect(nameFromLink(undefined)).toBeNull();
    expect(nameFromLink('')).toBeNull();
    expect(nameFromLink('***')).toBeNull();
    // Not UTF-8: no name.
    expect(nameFromLink('_w')).toBeNull();
    expect(nameFromLink('A'.repeat(121))).toBeNull();
  });
});

describe('the table’s word to a card', () => {
  const message = {
    v: 1,
    campaign: 'lighthouse',
    level: 4,
    heroes: [
      { hero: 'finn', name: '  Борода ' },
      { hero: 'tess', name: 'Тэс' },
    ],
  };

  it('gives the card its own hero’s name and the level', () => {
    const party = [
      { hero: 'finn', name: 'Борода' },
      { hero: 'tess', name: 'Тэс' },
    ];
    expect(readRemoteTable(message, 'lighthouse', 'finn')).toEqual({
      level: 4,
      name: 'Борода',
      party,
    });
    expect(readRemoteTable(message, 'lighthouse', 'mika')).toEqual({ level: 4, name: null, party });
  });

  it('refuses another book, a level out of range and a wrong shape', () => {
    expect(readRemoteTable(message, 'other', 'finn')).toBeNull();
    expect(readRemoteTable({ ...message, level: 0 }, 'lighthouse', 'finn')).toBeNull();
    expect(readRemoteTable({ ...message, level: 21 }, 'lighthouse', 'finn')).toBeNull();
    expect(readRemoteTable({ ...message, level: 3.5 }, 'lighthouse', 'finn')).toBeNull();
    expect(readRemoteTable({ ...message, heroes: null }, 'lighthouse', 'finn')).toBeNull();
    expect(readRemoteTable('table', 'lighthouse', 'finn')).toBeNull();
  });
});
