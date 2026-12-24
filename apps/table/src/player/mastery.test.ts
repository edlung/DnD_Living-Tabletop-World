import { expect, it } from 'vitest';

import type { Sheet } from '../data.ts';
import { WEAPONS } from '../words.ts';
import { masteryOf } from './mastery.ts';

const sheet = (classId: string): Sheet =>
  ({
    classes: [{ classId, level: 3 }],
    abilities: { str: 16, dex: 12, con: 14, int: 10, wis: 10, cha: 10 },
  }) as unknown as Sheet;

it('gives a trained class its technique, with the save the target makes', () => {
  expect(masteryOf(sheet('fighter'), 'longsword')?.name).toBe('Ослабить');
  // 8, Strength's 3 and the proficiency bonus of the third level.
  expect(masteryOf(sheet('fighter'), 'battleaxe')?.text).toContain('Сл 13');
});

it('says nothing for a class that masters no arms, and knows every arm of the books', () => {
  expect(masteryOf(sheet('wizard'), 'dagger')).toBeNull();
  for (const id of Object.keys(WEAPONS).filter((x) => x !== 'unarmed'))
    expect(masteryOf(sheet('rogue'), id), id).not.toBeNull();
});
