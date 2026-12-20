import { readFile } from 'node:fs/promises';

import { expect, test } from '@playwright/test';

/**
 * Offline Stage 1660 (ADR 0106): the device writes down the evening — the pages opened, what was
 * pressed, what failed — and the shelf saves it to a file for a look afterwards, with a note the DM
 * adds. A hero's code and what was typed into the book are never written.
 */
interface Entry {
  readonly s: string;
  readonly k: string;
  readonly w: string;
}

test('the diary keeps the pages, the presses and a failure, and saves them to a file', async ({
  page,
}) => {
  await page.goto('/#dm-lighthouse');
  await page.locator('.bookmarks [data-act="contents"]').click();
  await page.locator('.dm .page.left button', { hasText: 'Вечер первый' }).click();
  // A script that fails on this page is written down.
  await page.evaluate(() => {
    window.setTimeout(() => {
      throw new Error('проверка дневника');
    }, 0);
  });
  await page.goto('/#start');

  const diary = page.locator('.shelf-diary');
  await diary.locator('summary').click();
  await expect(diary.locator('.diary-count')).toContainText(/Записей: \d+ с .+, сбоев: 1\./);

  // A note for the look afterwards.
  await diary.getByLabel('Заметка к вечеру').fill('Долго искал, где бой');
  await diary.getByRole('button', { name: 'Добавить' }).click();
  await expect(diary.locator('.diary-count')).toContainText('Заметка добавлена.');
  await expect(diary.getByLabel('Заметка к вечеру')).toHaveValue('');

  const download = page.waitForEvent('download');
  await diary.getByRole('button', { name: 'Сохранить дневник в файл' }).click();
  const file = await download;
  expect(file.suggestedFilename()).toMatch(/^дневник-\d{4}-\d{2}-\d{2}-start\.json$/);
  const saved = JSON.parse(await readFile(await file.path(), 'utf8')) as {
    kind: string;
    device: Record<string, unknown>;
    entries: Entry[];
  };
  expect(saved.kind).toBe('ltw-table-diary');
  expect(saved.device['browser']).toEqual(expect.any(String));
  const { entries } = saved;
  expect(entries.find((e) => e.k === 'open' && e.w.startsWith('#dm-lighthouse'))?.s).toBe('dm');
  expect(entries.some((e) => e.k === 'press' && e.w.includes('[contents]'))).toBe(true);
  expect(entries.some((e) => e.k === 'press' && e.w.includes('Вечер первый'))).toBe(true);
  expect(entries.find((e) => e.k === 'error')?.w).toContain('проверка дневника');
  expect(entries.find((e) => e.k === 'note')?.w).toBe('Долго искал, где бой');

  // Cleared only by a second press.
  const clear = diary.locator('[data-diary-clear]');
  await clear.click();
  await expect(clear).toHaveText('Нажмите ещё раз — дневник сотрётся');
  await clear.click();
  await expect(diary.locator('.diary-count')).toHaveText('Дневник пока пуст.');
});

test('a hero’s code is never written in the diary, nor the table’s state file', async ({
  page,
}) => {
  await page.goto('/#player-lighthouse-finn');
  await expect(page.locator('.player .hero-name-plate')).toBeVisible();
  const code = await page.evaluate(() => 'AAAA'.repeat(4));
  await page.goto(`/#hero-${code}`);
  await expect(page.locator('.loading.is-error')).toBeVisible();
  await page.goto('/#start');
  // The diary writes every few seconds: a hash's change is not a new page.
  await expect
    .poll(() => page.evaluate(() => localStorage.getItem('ltw-diary') ?? ''), { timeout: 10_000 })
    .toContain('карточка по коду героя');
  const kept = await page.evaluate(() => localStorage.getItem('ltw-diary') ?? '');
  expect(kept).not.toContain(code);
  // The diary is the device's: the table's state file does not carry it.
  const keys = await page.evaluate(() => Object.keys(localStorage));
  expect(keys).toContain('ltw-diary');
  expect(keys.filter((key) => key.startsWith('ltw-table:') && key.includes('diary'))).toEqual([]);
});
