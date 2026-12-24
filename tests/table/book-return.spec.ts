import { expect, test } from '@playwright/test';

import { keptVersion, onDemandBook, waitForOfflineWorker } from './offline-book.ts';
import { keepOnReturn } from './return-to-shelf.ts';

/**
 * A book opened with a network is being kept for the evening without one: closed before the last
 * file came, it is kept whole all the same, and then opens with no network.
 */
for (const reload of [false, true]) {
  test(`the closed book finishes saving on the shelf${reload ? ', or on its title page after a reload' : ''}`, async ({
    page,
    request,
  }) => {
    const book = await onDemandBook(page, request);
    const response = await request.get(`/packs/${book.id}/files.json`);
    await expect(response).toBeOK();
    await keepOnReturn(page, book, (await response.json()) as string[], reload);
    await page.context().setOffline(true);
    await page.goto('/#start');
    await page.reload();
    const stand = page.locator(`.stand[href="#start-${book.id}"]`);
    await expect(stand).not.toHaveClass(/is-away/);
    await stand.click();
    await page.locator('.ways [data-act="dm"]').click();
    await expect(page.locator('.bk')).toBeVisible();
  });
}

test('an unfinished download goes on from the shelf after a reload', async ({ page, request }) => {
  const book = await onDemandBook(page, request);
  await page.goto('/');
  await waitForOfflineWorker(page);
  // What a tab closed in the middle of the transfer leaves behind.
  await page.evaluate(({ id, version }) => {
    localStorage.setItem(`ltw-book-download:${id}`, version);
  }, book);
  await page.reload();
  await expect(page.locator('.case')).toBeVisible();
  await expect.poll(() => keptVersion(page, book.id), { timeout: 45_000 }).toBe(book.version);
});
