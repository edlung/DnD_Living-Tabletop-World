import { expect, test } from '@playwright/test';

/**
 * Offline Stage 1690 (ADR 0108): a spell's roll at a higher slot is on the card, counted; a
 * Sorcerer turns a slot into Sorcery Points and points into a slot by presses.
 */
test('a cleric’s healing has its roll at each higher slot, counted', async ({ page }) => {
  await page.goto('/#player-lighthouse-asya');
  const cure = page.locator('.spell-book [data-spell="cure-wounds"]');
  await expect(cure.getByRole('button', { name: /^Лечение 2к8\+\d+$/ })).toBeVisible();
  await expect(cure.getByRole('button', { name: /^Ячейкой 2-го: 4к8\+\d+$/ })).toBeVisible();
  await cure.getByRole('button', { name: /^Ячейкой 2-го/ }).click();
  await expect(page.locator('.throw-receipt')).toContainText('4к8');
});

test('a Sorcerer turns a slot into points and points into a slot', async ({ page }) => {
  // Тэс made a Sorcerer at the table (offline Stage 1680).
  await page.goto('/#dm-lighthouse');
  await page.locator('.bookmark[data-part="heroes"]').click();
  await page
    .locator('.hero-page', { hasText: 'Тэс' })
    .first()
    .getByRole('button', { name: 'Класс героя: изменить' })
    .click();
  await page
    .getByRole('dialog', { name: 'Класс героя' })
    .getByRole('button', { name: /^Чародей/ })
    .click();
  await page.goto('/#player-lighthouse-tess');
  const font = page.locator('[data-feature="font-of-magic"]');
  await expect(font.locator('small b')).toHaveText('осталось 3 из 3');
  const toPoints = font.getByRole('button', { name: '1 кр. → +1' });
  const toSlot = font.getByRole('button', { name: '−2 → 1 кр.' });
  // Full points: nothing to gain; no spent slot: nothing to give back.
  await expect(toPoints).toBeDisabled();
  await expect(toSlot).toBeDisabled();

  // Two points spent on a Metamagic, then a slot of the 1st circle gives one back.
  await font.locator('.slot').nth(2).click();
  await font.locator('.slot').nth(1).click();
  await expect(font.locator('small b')).toHaveText('осталось 1 из 3');
  await page
    .locator('[data-feature="font-of-magic"]')
    .getByRole('button', { name: '1 кр. → +1' })
    .click();
  await expect(page.locator('[data-feature="font-of-magic"] small b')).toHaveText(
    'осталось 2 из 3',
  );
  await expect(page.locator('.spell-book .slot[data-level="0"].is-spent')).toHaveCount(1);

  // Two points make the slot again.
  await page
    .locator('[data-feature="font-of-magic"]')
    .getByRole('button', { name: '−2 → 1 кр.' })
    .click();
  await expect(page.locator('[data-feature="font-of-magic"] small b')).toHaveText(
    'осталось 0 из 3',
  );
  await expect(page.locator('.spell-book .slot[data-level="0"].is-spent')).toHaveCount(0);
});
