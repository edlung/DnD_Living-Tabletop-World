import { it, expect } from 'vitest';
import { slotRow } from './card-spells.ts';
import type { Sheet } from '../data.ts';
import { confirmRest } from './rest-check.ts';

it('numbers spell slots and exposes changes to a screen reader', () => {
  const html = slotRow(
    { spellSlots: { max: [0, 0, 2] } } as unknown as Sheet,
    { hp: 20, slots: [0, 0, 1] },
    3,
  ).text;
  expect(html).toContain('Ячейка 3 круга, 1 из 2');
  expect(html).toContain('aria-pressed="true"');
  expect(html).toContain('aria-pressed="false"');
});
it('asks before spending rest resources in combat except on the DM’s call', () => {
  expect(confirmRest('hit-die', true, false)).toBe(true);
  expect(confirmRest('long-end', true, false)).toBe(true);
  expect(confirmRest('short-end', true, true)).toBe(false);
  expect(confirmRest('short-end', false, false)).toBe(false);
});
