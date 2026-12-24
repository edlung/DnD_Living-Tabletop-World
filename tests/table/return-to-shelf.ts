import { expect, type Page } from '@playwright/test';

import {
  keptVersion,
  missingBookFiles,
  missingDress,
  waitForOfflineWorker,
} from './offline-book.ts';
import { still } from './the-book.ts';

declare function holdLastBookFile(): Promise<void>;

/**
 * Closes the book before its last file is kept, then lets the real transfer finish: on the shelf it
 * goes on by itself, after a reload the book's title page takes it up. Ends on the title page of
 * the kept book.
 */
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
  const said = page.locator('.title-keep');
  const shelf = page.locator('.case');
  try {
    await page.goto(`/#start-${book.id}`);
    await expect(said.locator('[data-act="keep"]')).toBeVisible();
    await waitForOfflineWorker(page);
    await page.locator('.ways [data-act="dm"]').click();
    await expect(page.locator('.bk')).toBeVisible();
    await still(page);
    await started.promise;
    const missing = await missingBookFiles(page, book.id, files);
    expect(missing).toContain(last);
    expect(missing).not.toContain('book.json');
    await page.locator('.leaf.l .run a[href="#start"]').click();
    await expect(shelf).toBeVisible();
    if (reload) {
      await page.reload({ waitUntil: 'domcontentloaded' });
      await expect(shelf).toBeVisible();
      await page.goto(`/#start-${book.id}`);
      await expect(said).toContainText('Сохраняю для игры без интернета');
    }
    expect(await keptVersion(page, book.id)).toBeUndefined();
  } finally {
    gate.resolve(undefined);
  }
  await expect.poll(() => keptVersion(page, book.id), { timeout: 90_000 }).toBe(book.version);
  await page.goto(`/#start-${book.id}`);
  await expect(said).toContainText('Открывается и без интернета', { timeout: 90_000 });
  expect(await missingBookFiles(page, book.id, files)).toEqual([]);
  expect(await missingDress(page, book.id)).toEqual([]);
}
