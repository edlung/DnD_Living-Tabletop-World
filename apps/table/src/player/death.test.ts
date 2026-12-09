import { expect, it } from 'vitest';

import { downMarkup, NO_SAVES, settled } from './death.ts';

it('a usual book shows death saving throws at 0 hit points', () => {
  const html = downMarkup({ ok: 1, fail: 2 }, false).text;
  expect(html).toContain('Спасброски от смерти');
  expect(html).toContain('data-p="death"');
  expect(settled({ saves: { ok: 1, fail: 2 } }, false).saves).toEqual({ ok: 1, fail: 2 });
});

it('a book without death saves shows the way up instead, and marks no failure', () => {
  const html = downMarkup({ ok: 0, fail: 0 }, true).text;
  expect(html).toContain('спасброски от смерти не бросают');
  expect(html).toContain('data-p="death-up"');
  expect(html).not.toContain('data-p="death"');
  expect(html).not.toContain('death-hurt');
  // Damage at 0, or a blow past the maximum, leaves no failure behind.
  expect(settled({ hp: 0, saves: { ok: 0, fail: 3 } }, true)).toEqual({ hp: 0, saves: NO_SAVES });
  const clean = { hp: 0, saves: NO_SAVES };
  expect(settled(clean, true)).toBe(clean);
});
