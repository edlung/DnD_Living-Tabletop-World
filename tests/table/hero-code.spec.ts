import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

import { expect, test } from '@playwright/test';

import { readPack } from '../../apps/table/src/packs/format.ts';

/**
 * Offline Stage 1260: the hero arrives by QR code. The DM's Heroes page shows a code with the
 * hero's whole sheet; a phone that has never had the book opens the card from it, with no network
 * and no book, and rolls.
 */
const crown = fileURLToPath(
  new URL('../../apps/table/packs-out/marrow-crown.ltwbook', import.meta.url),
);

test('the Heroes page carries each hero’s sheet in its QR code', async ({ page }) => {
  await page.goto('/#dm-lighthouse');
  await page.locator('.bookmark[data-part="heroes"]').click();
  const code = page.locator('svg.qr').first();
  await expect(code).toBeVisible();
  expect(await code.getAttribute('data-link')).toMatch(
    /#hero-[A-Za-z0-9_-]{200,2000}(~[A-Za-z0-9_-]{22})?$/,
  );
  // Shown across the screen for the player's camera, and put away with Esc.
  await page.locator('.qr-open').first().click();
  const big = page.locator('.qr-overlay svg.qr');
  await expect(big).toBeVisible();
  expect((await big.boundingBox())?.width ?? 0).toBeGreaterThan(400);
  await page.keyboard.press('Escape');
  await expect(page.locator('.qr-overlay')).toHaveCount(0);
});

test('a phone without the book opens the hero from the code alone, and rolls', async ({ page }) => {
  const pack = await readPack(new Blob([await readFile(crown)]));
  const book = JSON.parse((await pack.file('book.json')?.text()) ?? '{}') as {
    heroes: { name: string; code: string }[];
  };
  const hero = book.heroes[0];
  if (!hero) throw new Error('no hero in the pack');
  // This phone has every shipped book except the one the QR code came from.
  await page.route('**/packs/index.json', async (route) => {
    const books = (await (await route.fetch()).json()) as { id: string }[];
    await route.fulfill({ json: books.filter((entry) => entry.id !== pack.header.id) });
  });
  await page.goto(`/#hero-${hero.code}`);
  await expect(page.locator('.hero-name-plate h1')).toHaveText(hero.name);
  await expect(page.locator('.skills li')).toHaveCount(18);
  await expect(page.locator('.hero-art')).toHaveCount(0);
  await page.getByRole('button', { name: /^Сила/ }).first().click();
  await expect(page.locator('.throw.is-done [data-roll-result]')).toHaveText(/^-?\d+$/, {
    timeout: 20_000,
  });
});

test('a damaged code says so and leads back to the books', async ({ page }) => {
  await page.goto('/#hero-AAAA');
  await expect(page.locator('.is-error')).toContainText('Код героя');
  await expect(page.getByRole('link', { name: 'К книгам на этом устройстве' })).toBeVisible();
});
