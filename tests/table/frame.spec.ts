import { expect, test } from '@playwright/test';

import { importedBook, importedId } from './imported-book.ts';

/**
 * Offline Stage 1210: the local client's frame. The starter book is on the shelf; a second book
 * added from its `.ltwbook` file opens with every picture; the table's state goes out as a file;
 * after one open the app and both books open again with no network.
 */

test('the shelf, a book added from a file, its pictures and the state file', async ({ page }) => {
  await page.goto('/');
  const shelf = page.locator('.shelf-book');
  await expect(shelf.locator('[href="#dm-lighthouse"]')).toBeVisible();
  const before = await shelf.count();

  await page.locator('input[data-add]').setInputFiles(await importedBook());
  await expect(page.locator('.shelf-note')).toHaveText(/«Корона из чужих костей» добавлена/);
  await expect(shelf).toHaveCount(before + 1);
  await page
    .locator(`.shelf-book[data-book="${importedId}"]`)
    .getByRole('link', { name: 'Книга мастера' })
    .click();
  await expect(page.locator('.dm .spread')).toBeVisible();
  await expect(page.locator('.tray .die-art img')).toHaveCount(7);
  await page
    .locator('.tray .die-art img')
    .evaluateAll((images) => Promise.all(images.map((img) => (img as HTMLImageElement).decode())));
  const broken = await page
    .locator('.dm img')
    .evaluateAll(
      (images) =>
        images.filter(
          (image) =>
            (image as HTMLImageElement).complete && (image as HTMLImageElement).naturalWidth === 0,
        ).length,
    );
  expect(broken).toBe(0);

  await page.goto('/');
  const [saved] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('button', { name: 'Сохранить состояние в файл' }).click(),
  ]);
  expect(saved.suggestedFilename()).toMatch(/^стол-\d{4}-\d{2}-\d{2}\.json$/);
});

test('a file that is not a book is refused with a reason', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('.shelf-book[data-book="lighthouse"]')).toBeVisible();
  const before = await page.locator('.shelf-book').count();
  await page.locator('input[data-add]').setInputFiles({
    name: 'notes.ltwbook',
    mimeType: 'application/octet-stream',
    buffer: Buffer.from('PK not a book'),
  });
  await expect(page.locator('.shelf-note')).toHaveText('Это не файл книги (.ltwbook).');
  await expect(page.locator('.shelf-book')).toHaveCount(before);
});

test('after one open the app and an added book open with no network', async ({ page, context }) => {
  await page.goto('/');
  await expect(page.locator('.shelf-book[data-book="lighthouse"]')).toBeVisible();
  const before = await page.locator('.shelf-book').count();
  await page.locator('input[data-add]').setInputFiles(await importedBook());
  await expect(page.locator('.shelf-book')).toHaveCount(before + 1);
  await expect
    .poll(() => page.evaluate(() => Boolean(navigator.serviceWorker.controller)), {
      timeout: 45_000,
    })
    .toBe(true);
  await context.setOffline(true);
  await page.reload();
  await expect(page.locator('.shelf-book')).toHaveCount(before + 1);
  await page.goto('/#dm-lighthouse');
  await expect(page.locator('.dm .spread')).toBeVisible();
  await page.goto(`/#player-${importedId}-nika-torn`);
  await expect(page.locator('.skills img')).toHaveCount(18);
});
