import { expect, test, type Page } from '@playwright/test';

import { importedBook, importedId, putOnShelf } from './imported-book.ts';
import { waitForOfflineWorker } from './offline-book.ts';
import { openBook, seen } from './the-book.ts';

/**
 * The frame of the client: the starter book stands on the shelf; a book put there from its
 * `.ltwbook` file opens with every picture; a file that is no book is refused with a reason; after
 * one open the page, the starter book and the added one open again with no network.
 */
const standing = (page: Page) => page.locator('.boards .stand');
const added = (page: Page) => page.locator(`.stand[href="#start-${importedId}"]`);

/** Pictures the page shows that did not come. */
const broken = (page: Page) =>
  page.evaluate(() =>
    [...document.images].filter((x) => x.complete && !x.naturalWidth).map((x) => x.src),
  );

test('the shelf, a book put on it from a file, and its pictures', async ({ page }) => {
  await page.goto('/');
  await expect(standing(page)).toHaveCount(1);
  await expect(page.locator('.stand[href="#start-lighthouse"]')).toBeVisible();

  await putOnShelf(page, await importedBook());
  await expect(page.locator('.drawer-said', { hasText: 'стоит на полке' })).toHaveText(
    '«Корона из чужих костей» стоит на полке.',
  );
  await page.goto('/#start');
  await expect(standing(page)).toHaveCount(2);
  await added(page).click();
  await expect(page.locator('.title-leaf h1')).toHaveText('Корона из чужих костей');
  await expect(page.locator('.title-keep')).toContainText('открывается без интернета');
  expect(await broken(page)).toEqual([]);

  const errors = await openBook(page, importedId);
  await seen(page, '[data-act="g-tool"][data-tool="dice"]').first().click();
  const dice = page.locator('.bk-dice .die-button');
  await expect(dice).toHaveCount(7);
  await expect(dice.locator('img').first()).toBeVisible();
  // Every die has its picture, and every picture is whole.
  expect(await dice.evaluateAll((all) => all.filter((x) => !x.querySelector('img')).length)).toBe(
    0,
  );
  await dice
    .locator('img')
    .evaluateAll((images) => Promise.all(images.map((img) => (img as HTMLImageElement).decode())));
  await expect.poll(() => broken(page)).toEqual([]);
  expect(errors).toEqual([]);

  // Taken off the shelf only when it was asked twice.
  await page.goto(`/#start-${importedId}`);
  const off = page.locator('[data-act="off"]');
  await off.click();
  await expect(off).toHaveText('Точно убрать?');
  await off.click();
  await expect(standing(page)).toHaveCount(1);
  await expect(added(page)).toHaveCount(0);
});

test('a file that is not a book is refused with a reason', async ({ page }) => {
  await page.goto('/#start-drawer');
  await page.locator('input[data-x="add"]').setInputFiles({
    name: 'notes.ltwbook',
    mimeType: 'application/octet-stream',
    buffer: Buffer.from('PK not a book'),
  });
  await expect(
    page.locator('.drawer-said', { hasText: 'Это не файл книги (.ltwbook).' }),
  ).toBeVisible();
  await page.goto('/#start');
  await expect(standing(page)).toHaveCount(1);
});

test('after one open the page and an added book open with no network', async ({
  page,
  context,
}) => {
  await putOnShelf(page, await importedBook());
  await waitForOfflineWorker(page);
  await context.setOffline(true);
  await page.goto('/#start');
  await page.reload();
  await expect(standing(page)).toHaveCount(2);
  // A book on the device is never out of reach.
  await expect(page.locator('.stand.is-away')).toHaveCount(0);
  await openBook(page);
  await page.goto(`/#player-${importedId}-nika-torn`);
  await page.locator('.p-tabs [data-page="skills"]').click();
  await expect(page.locator('.p-page[data-of="skills"] [aria-label^="Анализ"]')).toBeVisible();
  await expect(
    page.locator('.p-page[data-of="skills"] [data-check="1"]').filter({ visible: true }),
  ).toHaveCount(18);
  expect(await broken(page)).toEqual([]);
});
