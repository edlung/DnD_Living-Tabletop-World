import { readFile } from 'node:fs/promises';

import { expect, type Page } from '@playwright/test';

// The build stores campaign and default icons together. Compare the actual
// bytes so an icon with the same name from a different set cannot pass.
export async function expectServedArt(page: Page, src: string, kitPath: string) {
  const url = new URL(src, page.url());
  expect(url.origin).toBe(new URL(page.url()).origin);
  expect(url.pathname).toMatch(/^\/assets\/[\w-]+-[\w-]{8,}\.(?:png|webp)$/);
  const response = await page.request.get(url.href);
  await expect(response).toBeOK();
  const original = new URL('../../../apps/web/src/assets/ui-kit/' + kitPath, import.meta.url);
  expect((await response.body()).equals(await readFile(original)), kitPath).toBe(true);
}
