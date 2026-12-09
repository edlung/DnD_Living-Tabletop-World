import { hash } from 'node:crypto';

import { expect, test, type Page } from '@playwright/test';

import expected from '../../fixtures/campaign-library/index.json' with { type: 'json' };
import { isPackPath } from '../../apps/table/src/packs/format.ts';
import type { ShelfEntry } from '../../apps/table/src/packs/shelf.ts';
import { waitForOfflineWorker } from '../table/offline-book.ts';
import { keepOnReturn } from '../table/return-to-shelf.ts';
import { checkIllustrations, checkOpenSpreads } from './illustrations.ts';

let catalogue: ShelfEntry[];
let starters: string[];

test.beforeAll(async ({ request }) => {
  const index = await request.get('/packs/index.json');
  const precache = await request.get('/packs/precache.json');
  await expect(index).toBeOK();
  await expect(precache).toBeOK();
  catalogue = (await index.json()) as ShelfEntry[];
  starters = (await precache.json()) as string[];
  expect(new Set(expected.campaigns).size).toBe(54);
  expect(catalogue.map((book) => book.id).sort()).toEqual([...expected.campaigns].sort());
  expect(starters).toContain('lighthouse');
  expect(starters.length).toBeLessThan(catalogue.length);
  expect(starters.filter((id) => !expected.campaigns.includes(id))).toEqual([]);
});

// The service worker handles GET only. A fresh HEAD must reach the site online and fail offline.
function connectivity(page: Page) {
  return page.evaluate(async () => {
    try {
      const response = await fetch(`/packs/index.json?probe=${crypto.randomUUID()}`, {
        method: 'HEAD',
        cache: 'no-store',
      });
      return { online: navigator.onLine, status: response.status };
    } catch (error) {
      if (!(error instanceof TypeError)) throw error;
      return { online: navigator.onLine, status: null };
    }
  });
}

function pictureReferences(value: unknown, found = new Set<string>()) {
  if (typeof value === 'string') {
    if (
      /^(?:img|ui)\//.test(value) ||
      /^\S+\.(?:webp|png|jpe?g|avif|gif|svg)(?:[?#]\S*)?$/i.test(value)
    ) {
      found.add(value);
    }
  } else if (value && typeof value === 'object') {
    for (const child of Object.values(value as Record<string, unknown>))
      pictureReferences(child, found);
  }
  return found;
}

for (const id of expected.campaigns) {
  test(`${id} saves on the shelf and opens with every illustration offline`, async ({
    page,
    context,
    request,
  }, info) => {
    const book = catalogue.find((entry) => entry.id === id);
    if (!book) throw new Error(`Missing ${id} on the published shelf`);
    const base = `/packs/${id}/`;
    const manifest = await request.get(base + 'files.json');
    await expect(manifest).toBeOK();
    const files = (await manifest.json()) as string[];
    expect(files).toContain('book.json');
    expect(new Set(files).size).toBe(files.length);
    expect(files.filter((path) => !isPackPath(path))).toEqual([]);
    const pictures = files.filter((path) => path !== 'book.json');
    expect(pictures.length).toBeGreaterThan(0);

    const tile = page.locator(`.shelf-book[data-book="${id}"]`);
    const open = tile.getByRole('link', { name: 'Книга мастера', exact: true });
    const saved = tile.getByText('Сохранена для игры без сети', { exact: true });

    await test.step('Return to the shelf and finish saving', async () => {
      if (starters.includes(id)) {
        await page.goto('/');
        await waitForOfflineWorker(page);
        await expect(saved).toBeVisible();
        await open.click();
        await expect(page.locator('.dm-campaign')).toHaveText(book.title);
        await page.getByRole('link', { name: 'К выбору книги' }).click();
      } else {
        await keepOnReturn(page, book, files, true);
      }
      await expect(saved).toBeVisible();
      await expect(page.locator('.shelf-book')).toHaveCount(expected.campaigns.length);
      expect(await connectivity(page)).toEqual({ online: true, status: 200 });
    });

    await test.step('Reopen from the offline shelf and reload the book', async () => {
      await context.setOffline(true);
      await page.reload({ waitUntil: 'domcontentloaded' });
      await expect(saved).toBeVisible();
      await open.click();
      await expect(page.locator('.dm-campaign')).toHaveText(book.title);
      await page.reload({ waitUntil: 'domcontentloaded' });
      await expect(page.locator('.dm-campaign')).toHaveText(book.title);
      await expect(page.locator('.dm .spread')).toBeVisible();
      expect(await connectivity(page)).toEqual({ online: false, status: null });
      const text = await page.evaluate(async (url) => {
        const response = await fetch(url, { cache: 'no-store' });
        if (!response.ok) throw new Error(`${url}: HTTP ${response.status}`);
        return response.text();
      }, base + 'book.json');
      expect(hash('sha256', text).slice(0, 12)).toBe(book.version);
      const offlineBook: unknown = JSON.parse(text);
      expect(offlineBook).toMatchObject({ id, title: book.title });
      const references = pictureReferences([book, offlineBook]);
      expect([...references].filter((path) => !pictures.includes(path))).toEqual([]);
      await checkOpenSpreads(page);
    });

    await test.step(`Decode and verify all ${pictures.length} published image files offline`, async () => {
      const images = await checkIllustrations(
        page,
        request,
        pictures.map((path) => base + path),
      );
      expect(images).toHaveLength(pictures.length);
      await info.attach('offline-illustrations', {
        contentType: 'application/json',
        body: JSON.stringify({ id, title: book.title, version: book.version, images }),
      });
    });
  });
}
