import { readFile } from 'node:fs/promises';

import { expect, test } from '@playwright/test';

import { heroWithPhone, sheetPage } from './hero-phone.ts';
import { openBook, press, tab } from './the-book.ts';

/**
 * The device writes the evening down (ADR 0106): the pages opened, what was pressed, what failed.
 * The drawer saves it to a file with a note the master adds; the book gathers the phones' diaries,
 * each with its player's word. A hero's code and what was typed are never written.
 */
interface Entry {
  readonly s: string;
  readonly k: string;
  readonly w: string;
}

test('the diary keeps the pages, the presses and a failure, and saves them to a file', async ({
  page,
}) => {
  await openBook(page);
  await tab(page, 'contents');
  await press(page, '.toc [data-act="g-evening"][data-n="1"]');
  // A script that fails on this page is written down.
  await page.evaluate(() => {
    window.setTimeout(() => {
      throw new Error('проверка дневника');
    }, 0);
  });
  await page.goto('/#start-drawer');

  const drawer = page.locator('.drawer-parts');
  await drawer.getByText('Если что-то сломалось').click();
  const diary = drawer.locator('details', { hasText: 'Если что-то сломалось' });
  await expect(diary).toContainText(/записей [1-9]\d*, сбоев 1\./);

  // A note for the look afterwards.
  const note = diary.getByLabel('Что было не так');
  await note.fill('Долго искал, где бой');
  await diary.getByRole('button', { name: 'Дописать в дневник' }).click();
  await expect(diary.getByRole('status')).toHaveText('Записано.');
  await expect(note).toHaveValue('');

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
  const pressed = entries.filter((e) => e.k === 'press').map((e) => e.w);
  expect(pressed.some((w) => w.includes('Главы') && w.includes('[g-tab]'))).toBe(true);
  expect(pressed.some((w) => w.includes('[g-evening]'))).toBe(true);
  expect(entries.find((e) => e.k === 'error')?.w).toContain('проверка дневника');
  expect(entries.find((e) => e.k === 'note')?.w).toBe('Долго искал, где бой');

  // Wiped only by a second press.
  await diary.getByRole('button', { name: 'Стереть дневник' }).click();
  await expect(diary).not.toContainText('записей 0');
  await diary.getByRole('button', { name: 'Точно стереть?' }).click();
  await expect(diary.getByRole('status')).toHaveText('Дневник чист.');
  await expect(diary).toContainText('записей 0, сбоев 0');
});

test('a hero’s code is never written in the diary, nor the table’s state file', async ({
  page,
}) => {
  await page.goto('/#player-lighthouse-finn');
  await expect(page.locator('.player .p-name')).toBeVisible();
  const code = 'AAAA'.repeat(4);
  await page.goto(`/#hero-${code}`);
  await expect(page.getByRole('alert')).toContainText('Код героя');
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

test('a phone sends its diary when its player agrees, and the book saves them all', async ({
  page,
  browser,
}) => {
  await openBook(page);
  const phone = await heroWithPhone(page, browser);
  await sheetPage(phone, 'diary');
  await phone.getByRole('button', { name: 'Как играть', exact: true }).click();
  await phone.getByRole('button', { name: 'Понятно' }).last().click();

  await tab(page, 'journal');
  await press(page, '[data-act="journal"]');
  const slip = page.getByRole('dialog', { name: 'Летопись вечеров' });
  await slip.getByRole('button', { name: 'Собрать дневники с телефонов' }).click();
  await expect(slip.locator('.diaries-line')).toContainText('Попросили телефоны');

  const notice = phone.locator('.hand-notice');
  await expect(notice).toContainText('Мастер просит дневник этого телефона', { timeout: 15_000 });
  await notice.getByRole('button', { name: 'Отправить' }).click();
  await expect(notice).toContainText('Дневник отправлен мастеру.');

  await expect(slip.locator('.diaries-line')).toContainText('Прислали: 1 из 4 (Финн', {
    timeout: 15_000,
  });
  const download = page.waitForEvent('download');
  await slip.getByRole('button', { name: 'Сохранить дневники в файл' }).click();
  const file = await download;
  expect(file.suggestedFilename()).toMatch(/^дневники-\d{4}-\d{2}-\d{2}\.json$/);
  const saved = JSON.parse(await readFile(await file.path(), 'utf8')) as {
    kind: string;
    dm: { entries: unknown[] };
    phones: { hero: string; diary: { entries: { k: string; w: string }[] } }[];
  };
  expect(saved.kind).toBe('ltw-table-diaries');
  expect(saved.dm.entries.length).toBeGreaterThan(0);
  expect(saved.phones.map((p) => p.hero)).toEqual(['finn']);
  expect(saved.phones[0]?.diary.entries.some((e) => e.w.includes('Как играть'))).toBe(true);
  await phone.context().close();
});
