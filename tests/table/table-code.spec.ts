import { expect, test } from '@playwright/test';

import { openTableCode } from './shelf-code.ts';

/**
 * Offline Stage 1710 (ADR 0109): the table is put on the site's server under a code and taken
 * back by the code on another device, asked first; a code with no table says so.
 */
test('a table put under a code opens on another device by that code', async ({ page, browser }) => {
  await page.goto('/#dm-lighthouse');
  await page.getByRole('button', { name: 'Уровень выше' }).click();
  await expect(page.locator('.dm .level-step b')).toHaveText('4');
  await page.goto('/#start');
  const block = await openTableCode(page);
  await expect(block.locator('.code-line')).toHaveText('Этот стол ещё не сохранялся на сервере.');
  await block.getByRole('button', { name: 'Сохранить стол на сервере' }).click();
  await expect(block.locator('.code-line')).toContainText('Стол сохранён на сервере.');
  const code = (await block.locator('.table-code').textContent()) ?? '';
  expect(code).toMatch(/^[2-9A-Z]{4}-[2-9A-Z]{4}-[2-9A-Z]{4}-[2-9A-Z]{4}$/);

  const other = await browser.newContext();
  const tablet = await other.newPage();
  await tablet.goto('/#start');
  const there = await openTableCode(tablet);
  // A code with no table.
  await there.getByLabel('Вернуть стол по коду').fill('2222-3333-4444-5555');
  await there.getByRole('button', { name: 'Найти' }).click();
  await expect(there.locator('.code-answer')).toHaveText('По этому коду стола нет.');
  // The table's own code, typed in small letters.
  await there.getByLabel('Вернуть стол по коду').fill(code.toLowerCase());
  await there.getByRole('button', { name: 'Найти' }).click();
  await expect(there.locator('.code-answer')).toContainText('Он заменит стол на этом устройстве.');
  await there.getByRole('button', { name: 'Загрузить' }).click();
  await expect(there.locator('.code-answer')).toContainText('Стол загружен');
  await tablet.goto('/#dm-lighthouse');
  await expect(tablet.locator('.dm .level-step b')).toHaveText('4');
  // The device that took the table keeps its code: saving again keeps it in the same place.
  await tablet.goto('/#start');
  await openTableCode(tablet);
  await expect(tablet.locator('.shelf-code .table-code')).toHaveText(code);
  await other.close();
});
