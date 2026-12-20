import { readFile } from 'node:fs/promises';

import { expect, test } from '@playwright/test';

/**
 * Offline Stage 1670 (ADR 0106): «Проверка устройства» says whether this browser will do for the
 * DM's book, the TV and a player's card, and what each thing the table uses means here; the
 * result goes to the diary, and the diary to a file from the page.
 */
test('the check says each screen’s verdict and each thing in words, and saves its report', async ({
  page,
}) => {
  await page.goto('/#start');
  await page.getByRole('link', { name: 'Проверить это устройство' }).click();
  await expect(page).toHaveURL(/#check$/);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Проверка устройства');
  const roles = page.locator('.check-role');
  await expect(roles).toHaveCount(3);
  await expect(roles.locator('b')).toHaveText(['Книга мастера', 'Телевизор', 'Карточка игрока']);
  for (const role of await roles.all())
    await expect(role.locator('span').last()).toHaveText(
      /^(Годится|Годится с оговорками|Не годится)$/,
    );
  await expect(page.locator('[data-probe="storage"]')).toContainText('да');
  await expect(page.locator('[data-probe="storage"]')).toContainText('Книга помнит страницу');
  // The relay answers beside the journeys' page.
  await expect(page.locator('[data-probe="relay"]')).toContainText('Броски с телефонов дойдут');
  await expect(page.locator('[data-probe="browser"] b')).toHaveText(/^Браузер: \S+ \d/);
  await expect(page.locator('.check-result')).toHaveAttribute('aria-busy', 'false');

  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Сохранить отчёт и дневник в файл' }).click();
  const file = await download;
  expect(file.suggestedFilename()).toMatch(/^дневник-\d{4}-\d{2}-\d{2}-check\.json$/);
  const saved = JSON.parse(await readFile(await file.path(), 'utf8')) as {
    entries: { k: string; w: string }[];
  };
  expect(saved.entries.find((e) => e.k === 'check')?.w).toMatch(
    /^dm:(ok|weak|no) tv:(ok|weak|no) player:(ok|weak|no)/,
  );

  await page.getByRole('link', { name: 'К полке' }).click();
  await expect(page.locator('.shelf-book').first()).toBeVisible();
});

test('a player’s «Как играть» leads to the check', async ({ page }) => {
  await page.goto('/#player-lighthouse-finn');
  await page.getByRole('button', { name: 'Как играть' }).click();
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
    await expect(page.locator('[data-probe="browser"] b')).toHaveText('Браузер: Safari 15.2');
    await expect(page.locator('[data-probe="browser"]')).toContainText('Старше, чем нужно столу');
    await expect(page.locator('.check-role.is-no')).toHaveCount(3);
  });
});
