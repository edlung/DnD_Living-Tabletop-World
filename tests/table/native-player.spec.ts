import { expect, test } from '@playwright/test';

/**
 * Offline Stage 1280: LTW Player carries the table client and scans heroes' codes with its own
 * camera. Here a stand-in for the shell's `ltwNative` (the Player app's features) records what the
 * shelf posts.
 */
test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    const posts: unknown[] = [];
    Object.defineProperty(window, '__posts', { value: posts });
    Object.defineProperty(window, 'ltwNative', {
      value: Object.freeze({
        version: 1,
        platform: 'android',
        app: 'player',
        features: Object.freeze(['haptics', 'awake', 'scan', 'back']),
        post: (message: unknown) => {
          posts.push(message);
        },
      }),
    });
  });
});

test("LTW Player's shelf scans a hero's code and opens only players' screens", async ({ page }) => {
  await page.goto('/');
  const book = page.locator('.shelf-book[data-book="lighthouse"]');
  await expect(book).toBeVisible();
  await expect(book.locator('a[href="#player-lighthouse"]')).toBeVisible();
  await expect(book.locator('a[href="#dm-lighthouse"]')).toHaveCount(0);
  await expect(book.locator('a[href="#tv-lighthouse"]')).toHaveCount(0);
  await page.getByRole('button', { name: 'Сканировать код героя' }).click();
  await expect
    .poll(() => page.evaluate(() => (window as unknown as { __posts: unknown[] }).__posts))
    .toEqual([{ type: 'scan' }]);
});

test('in a browser the shelf has no scan button and every screen of a book', async ({
  browser,
}) => {
  const page = await browser.newPage();
  await page.goto('/');
  const book = page.locator('.shelf-book[data-book="lighthouse"]');
  await expect(book.locator('a[href="#dm-lighthouse"]')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Сканировать код героя' })).toHaveCount(0);
  await page.close();
});
