import { expect, test } from '@playwright/test';

import {
  acting,
  figure,
  hpOf,
  hitPoints,
  slip,
  startFight,
  strike,
  type,
  typed,
} from './fight-hand.ts';
import { press } from './the-book.ts';

/**
 * The playtest of 2026-12-09, findings 2 and 10: a turn does not pass over damage that was not
 * applied, and a hero with no phone is the book's — its hit points from the first round, its
 * weapons rolled by the book.
 */
test('«Следующий ход» does not pass over damage that waits', async ({ page }) => {
  const errors = await startFight(page);
  const foe = figure(page, 'hostile');
  const hero = figure(page, 'party');
  await foe.click();
  const before = await hpOf(page);
  const turn = (await acting(page).getAttribute('data-id')) ?? '';

  // Damage typed for a hero, its target not chosen yet.
  await hero.click();
  await slip(page).locator('[data-act="fight-hero-damage"]').click();
  await type(page, '4');
  await expect(slip(page).locator('h3')).toHaveText('Урон 4: по кому?');
  await press(page, '[data-act="fight-next"]');
  const ask = slip(page).locator('.slip-warn.is-owed');
  await expect(ask).toContainText('Урон 4 ждёт цели');
  await expect(acting(page)).toHaveAttribute('data-id', turn);
  await slip(page).locator('.target-btn.side-hostile').first().click();
  await expect(hitPoints(page)).toContainText(`${String(before - 4)}/`);

  // A hit whose damage is on the slip and not applied: the turn waits, one press does both.
  await hero.click();
  await typed(page, 'attack', '30');
  await slip(page).locator('.target-btn.side-hostile').first().click();
  await expect(slip(page).locator('.verdict')).toContainText(/Попадание|Критическое/);
  // The keys are open for the damage; the number is typed and nobody has confirmed it.
  await slip(page).locator('[data-key="3"]').click();
  await press(page, '[data-act="fight-next"]');
  await expect(ask).toContainText('Урон 3 не снят');
  await expect(acting(page)).toHaveAttribute('data-id', turn);
  await ask.getByRole('button', { name: 'Снять 3 и передать ход' }).click();
  await expect(acting(page)).not.toHaveAttribute('data-id', turn);
  await foe.click();
  expect(await hpOf(page)).toBe(before - 7);

  // «Забыть урон» passes the turn and leaves the target as it was (another hero: this one's
  // damage would go to its last target at once).
  await figure(page, 'party', 1).click();
  await slip(page).locator('[data-act="fight-hero-damage"]').click();
  await type(page, '5');
  const second = (await acting(page).getAttribute('data-id')) ?? '';
  await press(page, '[data-act="fight-next"]');
  await slip(page).locator('[data-act="fight-next-drop"]').click();
  await expect(acting(page)).not.toHaveAttribute('data-id', second);
  await foe.click();
  expect(await hpOf(page)).toBe(before - 7);
  expect(errors).toEqual([]);
});

test('the book rolls the weapons of a hero with no phone', async ({ page }) => {
  await startFight(page);
  await figure(page, 'party').click();
  await expect(slip(page).locator('.slip-hp')).toContainText('ведёт мастер');
  const attack = slip(page).locator('[data-act="fight-attack"]').first();
  await expect(attack).toContainText('к попаданию');
  await attack.click();
  await strike(page, slip(page).locator('.target-btn.side-hostile').first());
  // A hit offers the weapon's own damage dice.
  if ((await slip(page).locator('.verdict b').innerText()) !== 'Промах')
    await expect(slip(page).locator('[data-act="fight-damage-roll"]')).toContainText(
      'Бросить урон',
    );
});
