import { expect, test } from '@playwright/test';

import { onDemandBook } from './offline-book.ts';
import { keepOnReturn } from './return-to-shelf.ts';

for (const reload of [false, true]) {
  test(`the opened book finishes saving on the shelf${reload ? ' after a reload' : ''}`, async ({
    page,
    request,
  }) => {
    const book = await onDemandBook(page, request);
    const response = await request.get(`/packs/${book.id}/files.json`);
    await expect(response).toBeOK();
    await keepOnReturn(page, book, (await response.json()) as string[], reload);
    await page.context().setOffline(true);
    await page.reload();
    const tile = page.locator(`.shelf-book[data-book="${book.id}"]`);
    await tile.getByRole('link', { name: 'Книга мастера' }).click();
    await expect(page.locator('.dm .spread')).toBeVisible();
  });
}
