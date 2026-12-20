import { expect, type APIRequestContext, type Page } from '@playwright/test';

/** Select a genuine on-demand book. The starter-only build supplies the same scenario with its one book. */
export async function onDemandBook(page: Page, request: APIRequestContext) {
  const books = (await (await request.get('/packs/index.json')).json()) as {
    id: string;
    version: string;
  }[];
  const starters = (await (await request.get('/packs/precache.json')).json()) as string[];
  const later = books.find((b) => !starters.includes(b.id));
  if (later) return later;
  const first = books[0];
  if (!first) throw new Error('missing shipped book');
  await page.addInitScript(() => {
    const read = window.fetch.bind(window);
    window.fetch = (input, init) =>
      typeof input === 'string' &&
      new URL(input, location.href).pathname.endsWith('/packs/precache.json')
        ? Promise.resolve(Response.json([]))
        : read(input, init);
  });
  return first;
}

export async function waitForOfflineWorker(page: Page) {
  await expect
    .poll(() => page.evaluate(() => Boolean(navigator.serviceWorker.controller)), {
      timeout: 45_000,
    })
    .toBe(true);
}

export async function missingBookFiles(page: Page, id: string, files: string[]) {
  return page.evaluate(
    async ({ id, files }) => {
      const cache = await caches.open('ltw-table-books');
      const urls = new Set((await cache.keys()).map((entry) => new URL(entry.url).pathname));
      return files.filter((file) => !urls.has(`/packs/${id}/${file}`));
    },
    { id, files },
  );
}
