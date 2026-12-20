import { expect, test } from '@playwright/test';

import { openTableCode } from './shelf-code.ts';

/**
 * Offline Stage 1740: a table with a code on the server is put there by itself when the DM ends
 * the evening; the save card says so, and another device takes the evening's table by the code.
 */
test('ending the evening puts a table with a code on the server', async ({ page, browser }) => {
  // The table gets its code on the shelf.
  await page.goto('/#start');
  const block = await openTableCode(page);
  await block.getByRole('button', { name: 'Сохранить стол на сервере' }).click();
  await expect(block.locator('.code-line')).toContainText('Стол сохранён на сервере.');
  const code = (await block.locator('.table-code').textContent()) ?? '';

  // An evening: begun, the table raised a level, ended from the journal.
  await page.goto('/#dm-lighthouse');
  await page.locator('.bookmark[data-part="story"]').click();
  await page.getByRole('button', { name: 'Начать вечер' }).click();
  await page.locator('.bookmarks [data-act="part"]', { hasText: 'Начало' }).click();
  await page.getByRole('button', { name: 'Уровень выше' }).click();
  await expect(page.locator('.dm .level-step b')).toHaveText('4');
  await page.getByRole('button', { name: 'Журнал вечеров' }).click();
  await page
    .getByRole('dialog', { name: 'Журнал вечеров' })
    .getByRole('button', { name: 'Закончить вечер' })
    .click();
  await expect(page.locator('.toast').last()).toContainText(
    `Стол сохранён на сервере под кодом ${code}.`,
  );

  const other = await browser.newContext();
  const tablet = await other.newPage();
  await tablet.goto('/#start');
  await openTableCode(tablet);
  await tablet.getByLabel('Вернуть стол по коду').fill(code);
  await tablet.getByRole('button', { name: 'Найти' }).click();
  await tablet.getByRole('button', { name: 'Загрузить' }).click();
  await expect(tablet.locator('.shelf-code .code-answer')).toContainText('Стол загружен');
  await tablet.goto('/#dm-lighthouse');
  await expect(tablet.locator('.dm .level-step b')).toHaveText('4');
  await other.close();
});

test('without a code the save card says the server is there to use', async ({ page }) => {
  await page.goto('/#dm-lighthouse');
  await page.locator('.bookmarks [data-act="contents"]').click();
  await page.locator('.dm .page.left button', { hasText: 'Вечер первый' }).click();
  await page.locator('.dm .scene-list button').last().click();
  await page.locator('.dm [data-act="next"]').click();
  await expect(page.locator('.dm .save-card')).toContainText(
    'Стол можно хранить и на сервере сайта под кодом',
  );
});
