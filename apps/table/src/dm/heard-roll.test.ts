import { expect, it } from 'vitest';

import type { Check } from '../data.ts';
import type { PublicRoll } from '../link.ts';
import { heardWords } from './heard-roll.ts';

const roll = (who: string, title: string, total: number): PublicRoll =>
  ({ campaign: 'book', who, title, result: { total, label: title } }) as unknown as PublicRoll;

const check: Check = {
  line: 'Заметить подпил на оси.',
  options: [
    { check: { kind: 'skill', skill: 'insight' }, dc: 12 },
    { check: { kind: 'ability', ability: 'str' }, dc: 14 },
    { check: { kind: 'save', ability: 'dex' }, dc: 10 },
    { check: { kind: 'skill', skill: 'stealth' } },
  ],
};

it('says who rolled what, and the total', () => {
  expect(heardWords(roll('Бран', 'Проницательность', 14), null)).toBe(
    'Бран · Проницательность: 14',
  );
  expect(heardWords(roll('Бран · атака', 'Длинный меч', 17), check)).toBe(
    'Бран · Длинный меч (атака): 17',
  );
});

it('judges the roll against the difficulty of the open scene’s check, by the way rolled', () => {
  expect(heardWords(roll('Бран', 'Проницательность', 14), check)).toBe(
    'Бран · Проницательность: 14 против Сл 12 — успех',
  );
  expect(heardWords(roll('Бран', 'Проницательность', 11), check)).toBe(
    'Бран · Проницательность: 11 против Сл 12 — провал',
  );
  expect(heardWords(roll('Мира · проверка', 'Сила', 14), check)).toBe(
    'Мира · Сила: 14 против Сл 14 — успех',
  );
  expect(heardWords(roll('Мира · спасбросок', 'Ловкость', 9), check)).toBe(
    'Мира · Ловкость (спасбросок): 9 против Сл 10 — провал',
  );
});

it('does not judge another roll, or a way the book gave no difficulty', () => {
  // A saving throw of Strength is not the Strength check the scene asks.
  expect(heardWords(roll('Мира · спасбросок', 'Сила', 20), check)).toBe(
    'Мира · Сила (спасбросок): 20',
  );
  expect(heardWords(roll('Бран', 'Скрытность', 20), check)).toBe('Бран · Скрытность: 20');
  expect(heardWords(roll('Бран', 'Атлетика', 20), check)).toBe('Бран · Атлетика: 20');
});

it('never guesses which of two difficulties to apply to the same skill', () => {
  const ambiguous = {
    line: '',
    options: [
      { check: { kind: 'skill', skill: 'insight' }, dc: 14 },
      { check: { kind: 'skill', skill: 'insight' }, dc: 12 },
    ],
  };
  expect(heardWords(roll('Бран', 'Проницательность', 12), ambiguous)).toBe(
    'Бран · Проницательность: 12',
  );
});
