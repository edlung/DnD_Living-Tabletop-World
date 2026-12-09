import { deflateRawSync } from 'node:zlib';

import { describe, expect, it } from 'vitest';

import type { Sheet } from '../data.ts';
import { decodeHeroCode, heroFromCode, heroPayload, HeroCodeError } from './hero-code.ts';

const sheet: Sheet = {
  classes: [{ classId: 'cleric', level: 3 }],
  abilities: { str: 12, dex: 12, con: 14, int: 10, wis: 16, cha: 14 },
  hitPoints: { max: 24, current: 24 },
  armorClass: 11,
  speedFt: 30,
  savingThrows: ['wis', 'cha'],
  skills: { proficient: ['medicine', 'insight'], expertise: [] },
  spellSlots: { max: [4, 2] },
  spellcasting: [{ ability: 'wis', spells: ['healing-word', 'detect-magic'] }],
};
const book = {
  id: 'lighthouse',
  title: 'Маяк Между Ветрами',
  accent: '#e8ca89',
  lettering: 'serif',
};
const hero = {
  key: 'asya',
  name: 'Ася Вереск',
  description: 'Целительница, садовница и собеседница.',
  sheet,
  weapons: [{ id: 'quarterstaff' }],
  spells: [{ id: 'healing-word' }, { id: 'detect-magic' }],
  items: [{ name: 'Лесной бальзам', description: 'Баночка с мазью.' }],
};

/** Encodes as the pack's builder does. */
const encode = (value: unknown) =>
  deflateRawSync(JSON.stringify(value), { level: 9 }).toString('base64url');

describe('a hero in a QR code', () => {
  it('carries the book’s word that it rolls no death saving throws, and nothing else in its place', async () => {
    const plain = await decodeHeroCode(encode(heroPayload(book, hero)));
    expect('noDeathSaves' in plain.book).toBe(false);
    expect(heroFromCode(plain, null).campaign.noDeathSaves).toBeUndefined();
    const gentle = await decodeHeroCode(encode(heroPayload({ ...book, noDeathSaves: true }, hero)));
    expect(heroFromCode(gentle, null).campaign.noDeathSaves).toBe(true);
    const forged = { ...heroPayload(book, hero), book: { ...book, noDeathSaves: 'yes' } };
    await expect(decodeHeroCode(encode(forged))).rejects.toBeInstanceOf(HeroCodeError);
  });

  it('reads back the sheet the builder wrote', async () => {
    const code = await decodeHeroCode(encode(heroPayload(book, hero)));
    expect(code.hero.name).toBe('Ася Вереск');
    expect(code.hero.sheet).toEqual(sheet);
    expect(code.hero.weapons).toEqual(['quarterstaff']);
  });

  it('makes a card without the book: the words of the code, no pictures', async () => {
    const code = await decodeHeroCode(encode(heroPayload(book, hero)));
    const { campaign, hero: card } = heroFromCode(code, null);
    expect(campaign).toMatchObject({ id: 'lighthouse', title: 'Маяк Между Ветрами', ui: {} });
    expect(card.img).toBeNull();
    expect(card.items[0]).toMatchObject({ name: 'Лесной бальзам', img: null });
  });

  it('refuses a broken, foreign or tampered code with a reason', async () => {
    await expect(decodeHeroCode('not base64 !')).rejects.toThrow(HeroCodeError);
    await expect(decodeHeroCode(Buffer.from('plain text').toString('base64url'))).rejects.toThrow(
      'не читается',
    );
    const payload = heroPayload(book, hero);
    for (const tampered of [
      { ...payload, v: 2 },
      { ...payload, book: { ...book, id: '../x' } },
      { ...payload, book: { ...book, accent: 'red;background:url(x)' } },
      { ...payload, hero: { ...payload.hero, sheet: { ...sheet, armorClass: 999 } } },
      { ...payload, hero: { ...payload.hero, sheet: { ...sheet, abilities: { str: 10 } } } },
      { ...payload, hero: { ...payload.hero, name: 'x'.repeat(500) } },
      { ...payload, hero: { ...payload.hero, items: [{ name: 1 }] } },
    ]) {
      await expect(decodeHeroCode(encode(tampered))).rejects.toThrow('не от этого приложения');
    }
  });
});
