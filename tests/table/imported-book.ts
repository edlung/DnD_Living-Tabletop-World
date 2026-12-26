import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

import { expect, type Page } from '@playwright/test';

import { encodePack, readPack } from '../../apps/table/src/packs/format.ts';

export const importedId = 'test-imported-crown';

/** The file of a book as the builder wrote it. */
export const packFile = (id: string): string =>
  fileURLToPath(new URL(`../../apps/table/packs-out/${id}.ltwbook`, import.meta.url));

/**
 * A genuine pack with its own id even when the shipped shelf already contains its source; `more`
 * lays fields over its book (a setting a journey needs) under the id given, or makes them of what
 * the book holds.
 */
export async function importedBook(
  id = importedId,
  more: Record<string, unknown> | ((book: Record<string, unknown>) => Record<string, unknown>) = {},
) {
  const pack = await readPack(new Blob([await readFile(packFile('marrow-crown'))]));
  const files = await Promise.all(
    pack.header.files.map(async ({ path, type }) => {
      const blob = pack.file(path);
      if (!blob) throw new Error(`Missing ${path}`);
      if (path === 'book.json') {
        const book = JSON.parse(await blob.text()) as Record<string, unknown>;
        const over = typeof more === 'function' ? more(book) : more;
        return { path, type, bytes: Buffer.from(JSON.stringify({ ...book, ...over, id })) };
      }
      return { path, type, bytes: new Uint8Array(await blob.arrayBuffer()) };
    }),
  );
  return {
    name: `${id}.ltwbook`,
    mimeType: 'application/octet-stream',
    buffer: Buffer.from(
      encodePack({ id, title: pack.header.title, version: pack.header.version }, files),
    ),
  };
}

/** Puts a book on the shelf through the drawer under it, as a master does with a file. */
export async function putOnShelf(
  page: Page,
  file: string | Awaited<ReturnType<typeof importedBook>>,
): Promise<void> {
  await page.goto('/#start-drawer');
  await page.locator('input[data-x="add"]').setInputFiles(file);
  await expect(page.locator('.drawer-said', { hasText: 'стоит на полке' })).toBeVisible();
}
