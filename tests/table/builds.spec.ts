import { expect, test } from '@playwright/test';

import { openBook, tab } from './the-book.ts';
import { armour, leaf } from './phone-sheet.ts';

/**
 * A hero's build (ADR 0102): the sheet is worked out from the build named beside the book's
 * editions — armour, a shield, weapons, abilities, skills — so a fighter wears armour and two heroes
 * of one class differ. The armour is among the hero's things.
 */
test('a fighter wears armour and carries a shield, and the sheet says so', async ({ page }) => {
  await page.goto('/#player-lighthouse-finn');
  await expect(armour(page)).toHaveText('18');
  await leaf(page, 'bag');
  const things = page.locator('.items .item');
  // The book gives Finn a jacket and a shield of his own: the armour is said on them.
  await expect(things.filter({ hasText: 'Дорожная куртка Финна' })).toContainText(
    'Защищает как тяжёлый доспех: КД 16.',
  );
  await expect(things.filter({ hasText: 'Щит с медным листом' })).toContainText(
    'КД +2, пока щит в руке.',
  );
  await expect(things.filter({ hasText: 'Дорожная куртка Финна' })).toBeVisible();
  await expect(things.filter({ hasText: 'Тяжёлая защитная одежда' })).toHaveCount(0);

  // The healer's jacket is lighter and she has no shield; the wizard has nothing but wits.
  await page.goto('/#player-lighthouse-asya');
  await expect(armour(page)).toHaveText('14');
  await expect(things.filter({ hasText: 'Дорожная куртка Аси' })).toContainText(
    'Защищает как средний доспех: КД 13 + Ловкость (до +2).',
  );
  await page.goto('/#player-lighthouse-mika');
  await expect(armour(page)).toHaveText('12');
});

test('the master’s page of the heroes shows the same armour class', async ({ page }) => {
  await openBook(page);
  await tab(page, 'heroes');
  await expect(
    page.locator('.leaf.l [data-act="g-hero"]', { hasText: 'Финн Меднолист' }),
  ).toContainText(/КД\s18/);
  await expect(page.locator('.leaf.r .hero-page')).toContainText(/КД\s18/);
});
