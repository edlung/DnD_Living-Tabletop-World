import { expect, test } from '@playwright/test';

/**
 * The web version on every screen (offline Stage 1280's responsive pass): a phone, a small phone
 * and a phone held wide open every screen without a sideways scroll, and the DM's dice tray folds
 * to one row there, opening from «Кубики».
 */
const SIZES = [
  { width: 320, height: 640 },
  { width: 390, height: 844 },
  { width: 832, height: 400 },
] as const;
const SCREENS = [
  ['/', '.shelf-book[data-book="lighthouse"]'],
  ['/#dm-lighthouse', '.dm .spread'],
  ['/#player-lighthouse', '.picker'],
  ['/#player-lighthouse-finn', '.player .vitals'],
  ['/#tv-lighthouse', '.tv .tv-stage > *'],
] as const;
const PARTS = ['story', 'world', 'people', 'heroes', 'fights', 'clues', 'reference'];

for (const size of SIZES) {
  test(`no screen scrolls sideways at ${String(size.width)}×${String(size.height)}`, async ({
    page,
  }) => {
    await page.setViewportSize(size);
    const sideways = () =>
      page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    for (const [screen, ready] of SCREENS) {
      await page.goto(screen);
      await expect(page.locator(ready).first()).toBeVisible();
      expect(await sideways(), screen).toBeLessThanOrEqual(0);
    }
    await page.goto('/#dm-lighthouse');
    for (const part of PARTS) {
      await page.locator(`.bookmark[data-part="${part}"]`).click();
      expect(await sideways(), part).toBeLessThanOrEqual(0);
    }
  });
}

test("the DM's tray folds on a phone and opens from «Кубики»", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/#dm-lighthouse');
  const fold = page.locator('[data-fold]');
  await expect(fold).toBeVisible();
  await expect(page.locator('.tray-dice')).toBeHidden();
  await expect(page.locator('.tray-self')).toBeVisible();
  await fold.click();
  await expect(fold).toHaveAttribute('aria-expanded', 'true');
  await page.locator('[data-die="6"]').click();
  await page.locator('[data-die="6"]').click();
  await fold.click();
  await expect(page.locator('.tray-dice')).toBeHidden();
  await expect(fold).toContainText('2к6');
});
