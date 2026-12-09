import { hash } from 'node:crypto';

import { expect, type APIRequestContext, type Page } from '@playwright/test';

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
async function publishedDigest(request: APIRequestContext, path: string) {
  const response = await request.get(path);
  try {
    if (!response.ok()) throw new Error(`${path}: HTTP ${response.status()}`);
    return hash('sha256', await response.body());
  } finally {
    await response.dispose();
  }
}

export async function checkIllustrations(page: Page, request: APIRequestContext, paths: string[]) {
  const checked: Illustration[] = [];
  for (let offset = 0; offset < paths.length; offset += 6) {
    const batch = paths.slice(offset, offset + 6);
    const [images, digests] = await Promise.all([
      page.evaluate(decodeBatch, batch),
      Promise.all(batch.map((path) => publishedDigest(request, path))),
    ]);
    for (const [i, image] of images.entries()) {
      expect(image.sha256, image.path).toBe(digests[i]);
      checked.push(image);
    }
  }
  return checked;
}

export async function checkOpenSpreads(page: Page) {
  const spread = page.locator('.dm .spread');
  let pictures = 0;
  for (const part of ['opening', 'world', 'heroes']) {
    if (part !== 'opening') {
      const tab = page.locator(`.bookmark[data-part="${part}"]`);
      await tab.click();
      await expect(tab).toHaveClass(/is-open/);
    }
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
