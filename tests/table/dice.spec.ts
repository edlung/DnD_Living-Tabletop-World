import { expect, test } from '@playwright/test';

/**
 * Offline Stage 1240: the DM's dice. "Себе" throws over the book for the DM alone; "На стол" throws
 * on the TV over its dimmed picture, the total large enough to read from across the room; with
 * reduced motion the result shows at once, without the throw.
 */
test('a roll for the table lands on the TV with its total', async ({ page, context }) => {
  const tv = await context.newPage();
  await tv.setViewportSize({ width: 1280, height: 720 });
  await tv.goto('/#tv-lighthouse');
  await expect(tv.locator('.tv .tv-stage > *')).toBeVisible();

  await page.goto('/#dm-lighthouse');
  await expect(page.locator('.dm .spread')).toBeVisible();
  await page.locator('.tray [data-die="6"]').click();
  await page.locator('.tray [data-die="6"]').click();
  await expect(page.locator('.tray-formula')).toHaveText('2к6');
  await page.locator('.tray [data-where="table"]').click();

  const total = tv.locator('.throw.is-done [data-roll-result]');
  await expect(total).toHaveText(/^\d+$/, { timeout: 20_000 });
  const value = Number(await total.textContent());
  expect(value).toBeGreaterThanOrEqual(2);
  expect(value).toBeLessThanOrEqual(12);
  // Read from a sofa: the total is at least a tenth of the TV's height.
  const height = await total.evaluate((node) => node.getBoundingClientRect().height);
  expect(height).toBeGreaterThanOrEqual(72);
  // The TV lets the throw go by itself.
  await expect(tv.locator('.throw')).toHaveCount(0, { timeout: 15_000 });
  // The DM's own book showed no throw: it went to the table.
  await expect(page.locator('.throw')).toHaveCount(0);
});

test('a roll for the DM alone stays in the book and closes with Esc', async ({ page }) => {
  await page.goto('/#dm-lighthouse');
  await page.locator('.tray [data-die="20"]').click();
  await page.locator('.tray [data-where="self"]').click();
  await expect(page.locator('.throw.is-done [data-roll-result]')).toHaveText(/^\d+$/, {
    timeout: 20_000,
  });
  await page.keyboard.press('Escape');
  await expect(page.locator('.throw')).toHaveCount(0);
});

test('with reduced motion the result shows at once, without the throw', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/#player-lighthouse-asya');
  await expect(page.locator('.skills')).toBeVisible();
  await page.getByRole('button', { name: /^Сила/ }).first().click();
  await expect(page.locator('.throw.is-done [data-roll-result]')).toHaveText(/^-?\d+$/, {
    timeout: 20_000,
  });
  const dice = page.locator('.throw .dice-stage');
  await expect(dice).not.toHaveCount(0);
  await expect(page.locator('.throw .dice-stage[data-motion="thrown"]')).toHaveCount(0);
});

test('without reduced motion the dice are thrown', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/#player-lighthouse-asya');
  await page.getByRole('button', { name: /^Сила/ }).first().click();
  await expect(page.locator('.throw.is-done [data-roll-result]')).toHaveText(/^-?\d+$/, {
    timeout: 20_000,
  });
  await expect(page.locator('.throw .dice-stage[data-motion="thrown"]')).not.toHaveCount(0);
});
