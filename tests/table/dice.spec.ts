import { expect, test, type Page } from '@playwright/test';

import { tableOf } from './evening-steps.ts';
import { openBook, tab, tool } from './the-book.ts';

/**
 * The master's dice: «на стол» throws them before everyone, and the number can be read from a sofa;
 * «себе» stays in the book. On a phone with reduced motion the result shows at once, without the
 * throw.
 */
test('a roll for the table lands on the TV with its total', async ({ page }) => {
  const errors = await openBook(page);
  const tv = await tableOf(page);
  await tv.setViewportSize({ width: 1280, height: 720 });
  await tool(page, 'dice');
  await page.locator('.tray [data-die="6"]').click();
  await page.locator('.tray [data-die="6"]').click();
  await expect(page.locator('.tray-formula')).toHaveText('2к6');
  await page.locator('.tray [data-where="table"]').click();

  const total = tv.locator('.tv-words .slip.num h2');
  await expect(total).toHaveText(/^\d+$/, { timeout: 20_000 });
  const value = Number(await total.textContent());
  expect(value).toBeGreaterThanOrEqual(2);
  expect(value).toBeLessThanOrEqual(12);
  // Read from a sofa: its letters are a tenth of the TV's height.
  const letters = await total.evaluate((node) => parseFloat(getComputedStyle(node).fontSize));
  expect(letters).toBeGreaterThanOrEqual(72);
  // The TV lets the throw go by itself, and its own words come back.
  await expect(tv.locator('.tv-words .slip.num')).toHaveCount(0, { timeout: 15_000 });
  await expect(tv.locator('.tv-die')).not.toHaveAttribute('data-live', '');
  await expect(tv.locator('.tv-words h1')).toHaveText('Маяк Между Ветрами');
  // The master's own book showed no throw: it went to the table.
  await expect(page.locator('.throw')).toHaveCount(0);
  expect(errors).toEqual([]);
});

test('the number on the TV is at least a tenth of its height', async ({ page }) => {
  await openBook(page);
  const tv = await tableOf(page);
  await tv.setViewportSize({ width: 1280, height: 720 });
  await tool(page, 'dice');
  await page.locator('.tray [data-where="table"]').click();
  const total = tv.locator('.tv-words .slip.num h2');
  await expect(total).toBeVisible({ timeout: 20_000 });
  expect(await total.evaluate((node: HTMLElement) => node.offsetHeight)).toBeGreaterThanOrEqual(72);
});

test('a roll for the master alone stays in the book and closes with Esc', async ({ page }) => {
  await openBook(page);
  const tv = await tableOf(page);
  await tool(page, 'dice');
  await page.locator('.tray [data-die="20"]').click();
  await page.locator('.tray [data-where="self"]').click();
  await expect(page.locator('.throw.is-done [data-roll-result]')).toHaveText(/^\d+$/, {
    timeout: 20_000,
  });
  // The table learns nothing of it.
  await expect(tv.locator('.tv-words .slip')).toHaveCount(0);
  await page.keyboard.press('Escape');
  await expect(page.locator('.throw')).toHaveCount(0);
  await tab(page, 'journal');
  await expect(page.locator('.annals li')).toHaveCount(0);
});

/** A hero opened by the book's name, with a throw of Strength. */
async function throwStrength(page: Page): Promise<void> {
  await page.goto('/#player-lighthouse-asya');
  await page.getByRole('button', { name: /^Проверка: Сила/ }).click();
  await expect(page.locator('.throw.is-done [data-roll-result]')).toHaveText(/^-?\d+$/, {
    timeout: 20_000,
  });
}

test('with reduced motion the result shows at once, without the throw', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await throwStrength(page);
  await expect(page.locator('.throw .dice-stage')).not.toHaveCount(0);
  await expect(page.locator('.throw .dice-stage[data-motion="thrown"]')).toHaveCount(0);
});

test('without reduced motion the dice are thrown', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await throwStrength(page);
  await expect(page.locator('.throw .dice-stage[data-motion="thrown"]')).not.toHaveCount(0);
});
