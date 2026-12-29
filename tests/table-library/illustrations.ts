import { hash } from 'node:crypto';

import { expect, type APIRequestContext, type Page } from '@playwright/test';

import type { Drawn } from '../../scripts/table-packs/version.ts';
import { tab } from '../table/the-book.ts';

interface Illustration {
  path: string;
  width: number;
  height: number;
  sha256: string;
}

// Runs inside the offline page. Decoding also catches truncated files and HTML fallbacks.
async function decodeBatch(paths: string[]): Promise<Illustration[]> {
  return Promise.all(
    paths.map(async (path) => {
      let url: string | undefined;
      try {
        const response = await fetch(path, { cache: 'no-store' });
        const blob = await response.blob();
        if (!response.ok || !blob.type.startsWith('image/') || !blob.size) {
          throw new Error(`HTTP ${response.status}, ${blob.type}, ${blob.size} bytes`);
        }
        url = URL.createObjectURL(blob);
        const image = new Image();
        image.src = url;
        await image.decode();
        if (!image.naturalWidth || !image.naturalHeight) throw new Error('Image has no pixels');
        const digest = await crypto.subtle.digest('SHA-256', await blob.arrayBuffer());
        const sha256 = Array.from(new Uint8Array(digest), (byte) =>
          byte.toString(16).padStart(2, '0'),
        ).join('');
        return { path, width: image.naturalWidth, height: image.naturalHeight, sha256 };
      } catch (error) {
        throw new Error(`${path}: ${String(error)}`, { cause: error });
      } finally {
        if (url) URL.revokeObjectURL(url);
      }
    }),
  );
}

// Playwright's separate API client can read the published bytes without populating the browser's caches.
async function publishedBytes(request: APIRequestContext, path: string) {
  const response = await request.get(path);
  try {
    if (!response.ok()) throw new Error(`${path}: HTTP ${response.status()}`);
    return await response.body();
  } finally {
    await response.dispose();
  }
}

/** Every picture kept on the device is the published one; what the site published comes back in the pack's order. */
export async function checkIllustrations(
  page: Page,
  request: APIRequestContext,
  base: string,
  pictures: readonly string[],
) {
  const images: Illustration[] = [];
  const published: Drawn[] = [];
  for (let offset = 0; offset < pictures.length; offset += 6) {
    const batch = pictures.slice(offset, offset + 6);
    const [kept, files] = await Promise.all([
      page.evaluate(
        decodeBatch,
        batch.map((path) => base + path),
      ),
      Promise.all(
        batch.map(async (path) => ({ path, bytes: await publishedBytes(request, base + path) })),
      ),
    ]);
    for (const [i, file] of files.entries()) {
      expect(kept[i]?.sha256, base + file.path).toBe(hash('sha256', file.bytes));
    }
    images.push(...kept);
    published.push(...files);
  }
  return { images, published };
}

export async function checkOpenSpreads(page: Page) {
  const spread = page.locator('.bk .spread');
  let pictures = 0;
  for (const name of ['gather', 'story', 'world', 'heroes']) {
    await tab(page, name);
    const count = await spread.locator('img[src]:visible').evaluateAll(async (elements) => {
      for (const element of elements) {
        const image = element as HTMLImageElement;
        image.loading = 'eager';
        try {
          await image.decode();
          if (!image.naturalWidth || !image.naturalHeight) throw new Error('Image has no pixels');
        } catch (error) {
          throw new Error(`${image.src}: ${String(error)}`, { cause: error });
        }
      }
      return elements.length;
    });
    pictures += count;
  }
  expect(pictures, 'Rendered illustrations in the open spreads').toBeGreaterThan(0);
}
