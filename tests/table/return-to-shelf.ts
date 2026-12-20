import { expect, type Page } from '@playwright/test';

import { missingBookFiles, waitForOfflineWorker } from './offline-book.ts';

declare function holdLastBookFile(): Promise<void>;

/** Return before the last cache write, then let the real transfer finish on the shelf. */
export async function keepOnReturn(
  page: Page,
  book: { id: string; version: string },
  files: string[],
  reload: boolean,
) {
  const last = files.at(-1);
  if (!last || !files.includes('book.json')) throw new Error(`Missing pack files for ${book.id}`);
  const started = Promise.withResolvers<undefined>();
  const gate = Promise.withResolvers<undefined>();
  await page.exposeFunction('holdLastBookFile', () => {
    started.resolve(undefined);
    return gate.promise;
  });
  await page.addInitScript((lastFile) => {
    // eslint-disable-next-line @typescript-eslint/unbound-method -- the wrapper forwards the original Cache receiver.
    const add = Cache.prototype.addAll;
    Cache.prototype.addAll = async function (inputs: Iterable<RequestInfo>) {
      const batch = [...inputs];
      if (
        batch.some(
          (input) =>
            new URL(input instanceof Request ? input.url : input, location.href).pathname ===
            lastFile,
        )
      ) {
        await holdLastBookFile();
      }
      return add.call(this, batch);
    };
  }, `/packs/${book.id}/${last}`);
  const tile = page.locator(`.shelf-book[data-book="${book.id}"]`);
  try {
    await page.goto('/');
    await expect(tile.locator('[data-keep]')).toBeVisible();
    await waitForOfflineWorker(page);
    await tile.getByRole('link', { name: 'Книга мастера' }).click();
    const back = page.getByRole('link', { name: 'К выбору книги' });
    await expect(back).toBeVisible();
    await started.promise;
    const missing = await missingBookFiles(page, book.id, files);
    expect(missing).toContain(last);
    expect(missing).not.toContain('book.json');
    await back.click();
    await expect(tile.locator('[data-keep]')).toBeVisible();
    if (reload) {
      await page.reload({ waitUntil: 'domcontentloaded' });
      await expect(tile.locator('[data-keep]')).toBeVisible();
    }
    await expect(tile.locator('.is-kept')).toHaveCount(0);
  } finally {
    gate.resolve(undefined);
  }
  await expect(tile.locator('.is-kept')).toHaveText('Сохранена для игры без сети', {
    timeout: 90_000,
  });
  const version = await page.evaluate(
    async (id) =>
      (await (await caches.open('ltw-table-books')).match(`packs/${id}/.kept-version`))?.text(),
    book.id,
  );
  expect(version).toBe(book.version);
  expect(await missingBookFiles(page, book.id, files)).toEqual([]);
}
