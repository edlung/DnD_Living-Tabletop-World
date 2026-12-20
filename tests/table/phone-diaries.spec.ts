import { readFile } from 'node:fs/promises';

import { expect, test } from '@playwright/test';

/**
 * Offline Stage 1750: the DM asks the phones for their diaries from the journal; a player agrees on
 * the phone, the book counts what came and saves one file with its own diary and the phones'.
 */
test('a phone sends its diary when its player agrees, and the book saves them all', async ({
  page,
  browser,
}) => {
  await page.goto('/#dm-lighthouse');
  await page.locator('.bookmark[data-part="heroes"]').click();
  const link =
    (await page
      .locator('.hero-page', { hasText: 'Финн' })
      .first()
      .locator('svg.qr')
      .getAttribute('data-link')) ?? '';
  const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const phone = await context.newPage();
  await phone.goto(`/${link.slice(link.indexOf('#'))}`);
  await expect(phone.locator('.player-level .level-led')).toHaveText('ведёт мастер', {
    timeout: 15_000,
  });
  await phone.getByRole('button', { name: 'Как играть' }).click();
  await phone.getByRole('button', { name: 'Понятно' }).click();

  await page.getByRole('button', { name: 'Журнал вечеров' }).click();
  const slip = page.getByRole('dialog', { name: 'Журнал вечеров' });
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
  await context.close();
});
