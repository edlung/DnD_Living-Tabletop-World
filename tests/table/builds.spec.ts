import { expect, test } from '@playwright/test';

/**
 * Offline Stage 1631 (ADR 0102): a hero's build. The pack's sheet is worked out from the build
 * named beside the book's editions — armour, a shield, weapons, abilities, skills — so a fighter
 * wears armour and two heroes of one class differ. The armour is among the hero's things.
 */
test('a fighter wears armour and carries a shield, and the card says so', async ({ page }) => {
  await page.goto('/#player-lighthouse-finn');
  await expect(page.locator('.vital.shield b')).toHaveText('18');
  const things = page.locator('.items .item');
  // The book gives Finn a jacket and a shield of his own: the armour is said on them.
  await expect(things.filter({ hasText: 'Дорожная куртка Финна' })).toContainText(
    'Защищает как тяжёлый доспех: КД 16.',
  );
  await expect(things.filter({ hasText: 'Щит с медным листом' })).toContainText(
    'КД +2, пока щит в руке.',
  );
  await expect(things.filter({ hasText: 'Тяжёлая защитная одежда' })).toHaveCount(0);

  // The healer's jacket is lighter and she has no shield; the wizard has nothing but wits.
  await page.goto('/#player-lighthouse-asya');
  await expect(page.locator('.vital.shield b')).toHaveText('14');
  await expect(
    page.locator('.items .item').filter({ hasText: 'Дорожная куртка Аси' }),
  ).toContainText('Защищает как средний доспех: КД 13 + Ловкость (до +2).');
  await page.goto('/#player-lighthouse-mika');
  await expect(page.locator('.vital.shield b')).toHaveText('12');
});

test('the DM’s Heroes page shows the same armour class', async ({ page }) => {
  await page.goto('/#dm-lighthouse');
  await page.locator('.bookmark[data-part="heroes"]').click();
  const finn = page.locator('.hero-page', { hasText: 'Финн Меднолист' }).first();
  await expect(finn).toContainText('18КД');
});
