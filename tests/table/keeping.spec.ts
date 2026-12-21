import { readFile } from 'node:fs/promises';
import { expect, test } from '@playwright/test';

/**
 * Offline Stage 1540: the table's state is saved from the book, the device takes copies of it by
 * itself and brings one back from the shelf, and a page says when a newer version of the table
 * took its place.
 */
test('an evening’s ending saves the table to a file without going to the shelf', async ({
  page,
}) => {
  await page.goto('/#dm-lighthouse');
  await page.locator('.bookmarks [data-act="contents"]').click();
  await page.locator('.dm .page.left button', { hasText: 'Вечер первый' }).click();
  await page.locator('.dm .scene-list button').last().click();
  await page.locator('.dm [data-act="next"]').click();
  const card = page.locator('.dm .save-card');
  await expect(card).toContainText('Стол изменился с последнего сохранения');
  await expect(card).toContainText('Файла ещё не было');

  const download = page.waitForEvent('download');
  await card.getByRole('button', { name: 'Сохранить состояние в файл' }).click();
  await page.getByRole('button', { name: 'Все столы на устройстве' }).click();
  expect((await download).suggestedFilename()).toMatch(/^стол-\d{4}-\d{2}-\d{2}\.json$/);
  await expect(page.locator('.toast').last()).toContainText('Состояние стола сохранено в файл');
  await expect(page.locator('.dm .save-card')).toContainText('Последний файл —');
  await expect(page.locator('.dm .save-card')).not.toContainText('Файла ещё не было');
});

test('the device keeps a copy of the table before an evening and brings it back', async ({
  page,
}) => {
  await page.goto('/#dm-lighthouse');
  await expect(page.locator('.dm .level-step b')).toHaveText('3');
  // The evening begins: the table as it was is copied. Then the table changes.
  await page.locator('.bookmark[data-part="story"]').click();
  await page.getByRole('button', { name: 'Начать вечер' }).click();
  await expect(page.locator('.toast').last()).toContainText('Вечер начат');
  await page.locator('.bookmarks [data-act="part"]', { hasText: 'Начало' }).click();
  await page.getByRole('button', { name: 'Уровень выше' }).click();
  await expect(page.locator('.dm .level-step b')).toHaveText('4');

  await page.goto('/#start');
  const copies = page.locator('.shelf-copies');
  await expect(copies.locator('summary')).toContainText('Копии стола на этом устройстве: 1');
  await copies.locator('summary').click();
  await expect(copies.locator('li')).toContainText('перед вечером');
  const back = copies.getByRole('button', { name: 'Вернуть стол' });
  await back.click();
  await expect(copies.locator('[data-copy]')).toHaveText(
    'Нажмите ещё раз — стол станет таким, как был тогда',
  );
  await copies.locator('[data-copy]').click();
  await expect(page.locator('.shelf-note')).toContainText('Стол возвращён к копии');
  // What the table was a moment ago is a copy too.
  await expect(page.locator('.shelf-copies summary')).toContainText(': 2');

  await page.goto('/#dm-lighthouse');
  await page.locator('.bookmarks [data-act="part"]', { hasText: 'Начало' }).click();
  await expect(page.locator('.dm .level-step b')).toHaveText('3');
});

test('a page says when a newer version of the table took its place', async ({ page }) => {
  await page.goto('/');
  await expect
    .poll(() => page.evaluate(() => navigator.serviceWorker.controller !== null), {
      timeout: 45_000,
    })
    .toBe(true);
  // A first visit's own worker is no update.
  await expect(page.locator('.keep-updated')).toBeHidden();

  // Opened under a worker, the page hears of the next one: a line on the shelf…
  await page.reload();
  await expect(page.locator('.keep-updated')).toBeHidden();
  await page.evaluate(() => navigator.serviceWorker.dispatchEvent(new Event('controllerchange')));
  await expect(page.locator('.keep-updated')).toContainText('Стол обновился');
  await expect(
    page.locator('.keep-updated').getByRole('button', { name: 'Открыть заново' }),
  ).toBeVisible();

  // …and a notice in the book, which opens the table anew.
  await page.goto('/#dm-lighthouse');
  await page.reload();
  await expect(page.locator('.dm .spread')).toBeVisible();
  await page.evaluate(() => navigator.serviceWorker.dispatchEvent(new Event('controllerchange')));
  const notice = page.locator('.toast', { hasText: 'Стол обновился' });
  await expect(notice).toBeVisible();
  await notice.getByRole('button', { name: 'Открыть заново' }).click();
  await expect(page.locator('.dm .spread')).toBeVisible();
  await expect(page.locator('.toast', { hasText: 'Стол обновился' })).toHaveCount(0);
});

test('the group download leaves room codes and the next group on this device', async ({ page }) => {
  await page.goto('/#dm-lighthouse');
  await page.locator('.bookmarks [data-act="contents"]').click();
  await page.locator('.dm .page.left button', { hasText: 'Вечер первый' }).click();
  await page.locator('.dm .scene-list button').last().click();
  await page.locator('.dm [data-act="next"]').click();
  await page.evaluate(() => {
    localStorage.setItem('ltw-table:room:lighthouse', JSON.stringify('code-PRIVATE'));
    localStorage.setItem('ltw-table:notes:lighthouse.1', JSON.stringify({ text: 'other-PRIVATE' }));
    localStorage.setItem('ltw-table:notes:lighthouse', JSON.stringify({ text: 'our-notes' }));
  });
  await page
    .locator('.dm .save-card')
    .getByRole('button', { name: 'Сохранить состояние в файл' })
    .click();
  const dialog = page.getByRole('dialog', { name: 'Состав файла' });
  await expect(dialog).toContainText('Без кодов подключения');
  const saving = page.waitForEvent('download');
  await dialog.getByRole('button', { name: 'Только эта группа' }).click();
  const file = await saving;
  expect(file.suggestedFilename()).toMatch(/^группа-lighthouse-/);
  const text = await readFile(await file.path(), 'utf8');
  expect(text).toContain('our-notes');
  expect(text).not.toMatch(/PRIVATE|room:lighthouse|notes:lighthouse\.1/);
  await expect(page.locator('.dm .save-card')).toContainText('Файла ещё не было');
});
