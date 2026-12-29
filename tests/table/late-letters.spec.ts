import { expect, test, type Page } from '@playwright/test';

import { calm } from './fight-hand.ts';
import { atLeast, openBook, press, still, tab } from './the-book.ts';

/**
 * A slow tablet: the book is drawn before its letters have come, and its pages are laid out anew when
 * they do. The page stays at the words it lay open at (found 2026-12-28: it slipped a page back, and on
 * WebKit the pages stayed laid out for other letters).
 */
test.use({ ...calm, serviceWorkers: 'block', viewport: { width: 1194, height: 834 } });

const openAt = (page: Page) =>
  page.evaluate(() => [
    document.querySelector('.leaf.l .where')?.textContent,
    document.querySelector('.leaf.l .st .txt')?.textContent,
  ]);

test('letters that come late leave the page at its words', async ({ page }) => {
  atLeast(120_000);
  let late = false;
  await page.route(/\.woff2?(\?|$)/, async (route) => {
    if (late) await new Promise((done) => setTimeout(done, 1_200));
    await route.continue().catch(() => undefined);
  });
  const errors = await openBook(page);
  await tab(page, 'contents');
  await page.locator('.tocs button').nth(2).click();
  await still(page);
  for (let i = 0; i < 2; i += 1) {
    await press(page, '.turn.next');
    const before = await openAt(page);
    late = true;
    await page.reload();
    await expect(page.locator('.bk')).toBeVisible();
    late = false;
    await expect.poll(() => openAt(page), { timeout: 20_000 }).toEqual(before);
    // And there it stays when the last of them are here.
    await page.waitForTimeout(3_000);
    expect(await openAt(page)).toEqual(before);
  }
  expect(errors).toEqual([]);
});
