import { readFile } from 'node:fs/promises';

import { expect, test } from '@playwright/test';

import { sheetPage } from './hero-phone.ts';

/**
 * «Проверка устройства» (ADR 0106) says whether this browser will do for the master's book, the
 * table and a hero's sheet, and what each thing the table uses means here; the result goes into the
 * diary, and the diary to a file from the page. The same check in the drawer: `grimoire-door`.
 */
test('the check says each screen’s verdict and each thing in words, and saves its report', async ({
  page,
}) => {
  await page.goto('/#check');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Проверка устройства');
  const roles = page.locator('.is-check li');
  await expect(roles).toHaveCount(3, { timeout: 20_000 });
  await expect(roles.locator('span')).toHaveText(['Книга мастера', 'Телевизор', 'Лист игрока']);
  for (const role of await roles.all())
    await expect(role.locator('b')).toHaveText(/^(Годится|Годится с оговорками|Не годится)$/);
  await expect(page.locator('[data-probe="storage"]')).toContainText('Книга помнит страницу');
  // The relay answers beside the journeys' page.
  await expect(page.locator('[data-probe="relay"]')).toContainText('Броски с телефонов дойдут');
  await expect(page.locator('[data-probe="browser"] dt')).toHaveText(/^Браузер: \S+ \d/);
  await expect(page.locator('[data-k="device"]')).toHaveAttribute('aria-busy', 'false');

  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Сохранить отчёт в файл' }).click();
  const file = await download;
  expect(file.suggestedFilename()).toMatch(/^дневник-\d{4}-\d{2}-\d{2}-[a-z]+\.json$/);
  const saved = JSON.parse(await readFile(await file.path(), 'utf8')) as {
    entries: { k: string; w: string }[];
  };
  expect(saved.entries.find((e) => e.k === 'check')?.w).toMatch(
    /^dm:(ok|weak|no) tv:(ok|weak|no) player:(ok|weak|no)/,
  );

  await page.getByRole('link', { name: 'К полке' }).click();
  await expect(page.getByRole('heading', { name: 'Книги', exact: true })).toBeVisible();
});

test('each thing in the list says for itself whether it will do', async ({ page }) => {
  await page.goto('/#check');
  await expect(page.locator('[data-probe="storage"]')).toContainText('да', { timeout: 20_000 });
  for (const thing of await page.locator('[data-probe].is-weak').all())
    await expect(thing).toContainText('с оговоркой');
});

test('the report of a phone is named for the check', async ({ page }) => {
  await page.goto('/#check');
  await expect(page.locator('.is-check li')).toHaveCount(3, { timeout: 20_000 });
  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Сохранить отчёт в файл' }).click();
  expect((await download).suggestedFilename()).toMatch(/^дневник-\d{4}-\d{2}-\d{2}-check\.json$/);
});

test('a player’s «Как играть» leads to the check', async ({ page }) => {
  await page.goto('/#player-lighthouse-finn');
  await sheetPage(page, 'diary');
  await page.getByRole('button', { name: 'Как играть', exact: true }).click();
  await page.getByRole('link', { name: 'Проверьте телефон' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Проверка устройства');
});

test.describe('on a browser older than the floor', () => {
  test.use({
    userAgent:
      'Mozilla/5.0 (iPhone; CPU iPhone OS 15_2 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/15.2 Mobile/15E148 Safari/604.1',
  });

  test('every screen is said not to do, and why', async ({ page }) => {
    await page.goto('/#check');
    const browser = page.locator('[data-probe="browser"]');
    await expect(browser.locator('dt')).toContainText('Браузер: Safari 15.2', { timeout: 20_000 });
    await expect(browser).toContainText('Старше, чем нужно столу');
    await expect(page.locator('.is-check li.is-no')).toHaveCount(3);
  });
});
