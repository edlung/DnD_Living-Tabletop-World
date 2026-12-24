import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

import { expect, test } from '@playwright/test';

import { readPack } from '../../apps/table/src/packs/format.ts';
import { openHero } from './hero-phone.ts';
import { heroCode, openBook } from './the-book.ts';

/**
 * A hero arrives by a code: the hero's page shows one with the whole sheet in it, and a phone that
 * has never had the book opens the sheet from the code alone and rolls.
 */
const crown = fileURLToPath(
  new URL('../../apps/table/packs-out/marrow-crown.ltwbook', import.meta.url),
);

test('the hero’s page carries the whole sheet in its code, shown large for the camera', async ({
  page,
}) => {
  const errors = await openBook(page);
  await openHero(page, 'finn');
  expect(await heroCode(page)).toMatch(/^#hero-[A-Za-z0-9_-]{200,2000}(~[A-Za-z0-9_-]{22})?$/);
  // Shown across the screen for the player's camera, and put away with Esc.
  await page.locator('.leaf.r .qr-open').click();
  const big = page.getByRole('dialog', { name: /^Код героя Финн/ }).locator('svg.qr');
  await expect(big).toBeVisible();
  expect((await big.boundingBox())?.width ?? 0).toBeGreaterThan(400);
  await page.keyboard.press('Escape');
  await expect(page.locator('.qr-overlay')).toHaveCount(0);
  // The same key did not turn the page under the code.
  await expect(page.locator('.leaf.r .hero-page h2')).toHaveText('Финн Меднолист');
  expect(errors).toEqual([]);
});

test('a phone without the book opens the hero from the code alone, and rolls', async ({ page }) => {
  const pack = await readPack(new Blob([await readFile(crown)]));
  const book = JSON.parse((await pack.file('book.json')?.text()) ?? '{}') as {
    heroes: { name: string; code: string }[];
  };
  const hero = book.heroes[0];
  if (!hero) throw new Error('no hero in the pack');
  // This phone has every shipped book except the one the code came from.
  await page.route('**/packs/index.json', async (route) => {
    const books = (await (await route.fetch()).json()) as { id: string }[];
    await route.fulfill({ json: books.filter((entry) => entry.id !== pack.header.id) });
  });
  await page.goto(`/#hero-${hero.code}`);
  await expect(page.locator('.p-name h1')).toHaveText(hero.name);
  await expect(
    page.locator('.p-page[data-of="skills"] .skills').first().locator('button'),
  ).toHaveCount(18);
  // No portrait comes with a code: the frame stays, without a broken picture in it.
  await expect(page.locator('.p-head .arched img:not(.frame)')).toHaveCount(0);
  await page.getByRole('button', { name: /^Проверка: Сила/ }).click();
  await expect(page.locator('.throw.is-done [data-roll-result]')).toHaveText(/^-?\d+$/, {
    timeout: 20_000,
  });
});

test('a damaged code says so and leads back to the books', async ({ page }) => {
  await page.goto('/#hero-AAAA');
  await expect(page.getByRole('alert')).toContainText('Код героя');
  await page.getByRole('link', { name: 'К полке' }).click();
  await expect(page.getByRole('heading', { name: 'Книги', exact: true })).toBeVisible();
});
