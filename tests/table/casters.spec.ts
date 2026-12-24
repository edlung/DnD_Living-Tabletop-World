import { expect, test } from '@playwright/test';

import { openBook, press, tab } from './the-book.ts';
import { closeThrow } from './phone-sheet.ts';

/**
 * A spell's roll at a higher slot is on the sheet, counted (ADR 0108); a Sorcerer turns a slot into
 * Sorcery Points and points into a slot by presses.
 */
test('a cleric’s healing has its roll at each higher slot, counted', async ({ page }) => {
  await page.goto('/#player-lighthouse-asya');
  const cure = page.locator('.spell-book [data-spell="cure-wounds"]');
  await expect(cure.getByRole('button', { name: /^Лечение 2к8\+\d+$/ })).toBeVisible();
  await expect(cure.getByRole('button', { name: /^Ячейкой 2-го: 4к8\+\d+$/ })).toBeVisible();
  await cure.getByRole('button', { name: /^Ячейкой 2-го/ }).click();
  await expect(page.locator('.throw-receipt')).toContainText('4к8');
  await closeThrow(page);
});

test('a Sorcerer turns a slot into points and points into a slot', async ({ page }) => {
  // Тэс made a Sorcerer by the master, on her page of the book.
  const errors = await openBook(page);
  await tab(page, 'heroes');
  await press(page, '.leaf.l [data-act="g-hero"][data-key="tess"]');
  await press(page, '[data-act="hero-class"][data-hero="tess"]');
  await page
    .getByRole('dialog', { name: 'Класс героя' })
    .getByRole('button', { name: /^Чародей/ })
    .click();
  // The book opens again on the same hero, already of that class.
  await expect(page.locator('.leaf.r .hero-page')).toContainText('Чародей, 3 уровень');
  await expect(page.locator('.leaf.r .hero-page h2')).toContainText('Тэс');

  await page.goto('/#player-lighthouse-tess');
  const font = page.locator('[data-feature="font-of-magic"]');
  const left = font.locator('small b');
  await expect(left).toHaveText('осталось 3 из 3');
  const toPoints = font.getByRole('button', { name: '1 кр. → +1' });
  const toSlot = font.getByRole('button', { name: '−2 → 1 кр.' });
  // Full points: nothing to gain; no spent slot: nothing to give back.
  await expect(toPoints).toBeDisabled();
  await expect(toSlot).toBeDisabled();

  // Two points spent on a Metamagic, then a slot of the 1st circle gives one back.
  await font.locator('.slot').nth(2).click();
  await font.locator('.slot').nth(1).click();
  await expect(left).toHaveText('осталось 1 из 3');
  await toPoints.click();
  await expect(left).toHaveText('осталось 2 из 3');
  const spent = page.locator('.spell-book .slot[data-level="0"].is-spent');
  await expect(spent).toHaveCount(1);

  // Two points make the slot again.
  await toSlot.click();
  await expect(left).toHaveText('осталось 0 из 3');
  await expect(spent).toHaveCount(0);
  expect(errors).toEqual([]);
});
