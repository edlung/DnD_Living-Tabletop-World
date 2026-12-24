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

/** The pictures of a book's own dress this device did not keep (`ltw-grimoire`, ADR 0118). */
export async function missingDress(page: Page, id: string): Promise<string[]> {
  return page.evaluate(async (id) => {
    const cache = await caches.open('ltw-grimoire');
    const answer =
      (await fetch('grimoire/files.json').catch(() => null)) ??
      (await cache.match('grimoire/files.json'));
    const list = (await answer?.json()) as Record<string, Record<string, string>> | undefined;
    const dress = Object.keys(list?.[id] ?? {});
    // The starter book's dress lies with the page itself, in the worker's own cache.
    const kept = await Promise.all(dress.map((path) => caches.match(path)));
    return dress.length ? dress.filter((_, i) => !kept[i]) : ['no dress is listed'];
  }, id);
}

/** The version of the whole copy this device keeps of a book; undefined while there is none. */
export const keptVersion = (page: Page, id: string): Promise<string | undefined> =>
  page.evaluate(async (id) => {
    const cache = await caches.open('ltw-table-books');
    return (await cache.match(`packs/${id}/.kept-version`))?.text();
  }, id);
