import { readFile } from 'node:fs/promises';

import { expect, test, type Page } from '@playwright/test';

import { waitForOfflineWorker } from './offline-book.ts';
import { begin, openBook, press, still, tab } from './the-book.ts';

/**
 * The game is not lost: the bookcase says once the table changed since its last save and saves it in
 * one press, an evening's last page saves it without going to the shelf, the device takes copies by
 * itself and brings one back, and a page says when a newer version of the book took its place.
 */
const TABLE_FILE = /^стол-\d{4}-\d{2}-\d{2}\.json$/;
const level = (page: Page) => page.locator('.level-row strong');

/** An evening begun, played to its last page and closed there. */
async function closeEvening(page: Page): Promise<void> {
  await begin(page);
  await tab(page, 'contents');
  await press(page, '.tocs li:last-child button');
  await press(page, '[data-act="evening-end"]');
  await expect(page.locator('.closing')).toBeVisible();
}

test('the bookcase reminds the master to save a changed table, and the save clears it', async ({
  page,
}) => {
  await page.goto('/');
  await expect(page.locator('.boards .stand')).toHaveCount(1);
  const reminder = page.locator('.case-late');
  await expect(reminder).toHaveCount(0);

  await openBook(page);
  await begin(page);
  await page.goto('/#start');
  // Never saved: the case says what that means.
  await expect(reminder).toContainText('Эта игра живёт только в этом браузере');
  const saved = page.waitForEvent('download');
  await reminder.locator('[data-act="save"]').click();
  expect((await saved).suggestedFilename()).toMatch(TABLE_FILE);
  await expect(reminder).toHaveCount(0);
  await expect(page.locator('.case-said')).toContainText('Сохранено');
  await page.reload();
  await expect(page.locator('.lying').first()).toBeVisible();
  await expect(reminder).toHaveCount(0);

  // The drawer says where the game is kept, and that it is in the file.
  await page.goto('/#start-drawer');
  const game = page.locator('[data-k="game"]');
  await expect(game.locator('.soft').first()).toContainText('Игра хранится');
  await expect(game.locator('.drawer-state')).toContainText('уже в файле');
});

test('a table prepared before its first evening is reminded of too', async ({ page }) => {
  await openBook(page);
  await tab(page, 'heroes');
  await press(page, '[data-act="level"][data-delta="1"]');
  await expect(level(page)).toHaveText('4');
  await page.goto('/#start');
  await expect(page.locator('.case-late')).toBeVisible();
});

test('an evening’s last page saves the game to a file without going to the shelf', async ({
  page,
}) => {
  const errors = await openBook(page);
  await closeEvening(page);
  const save = page.locator('.closing [data-act="g-save"]');
  const download = page.waitForEvent('download');
  await save.click();
  expect((await download).suggestedFilename()).toMatch(TABLE_FILE);
  await expect(page.locator('.toast').last()).toContainText('Игра сохранена в файл');
  // Saved: nothing is left to offer.
  await expect(save).toHaveCount(0);
  expect(errors).toEqual([]);
});

test('the device keeps a copy of the table before an evening and brings it back', async ({
  page,
}) => {
  await openBook(page);
  await tab(page, 'heroes');
  await expect(level(page)).toHaveText('3');
  // The evening begins: the table as it was is copied. Then the table changes.
  await tab(page, 'gather');
  await begin(page);
  await tab(page, 'heroes');
  await press(page, '[data-act="level"][data-delta="1"]');
  await expect(level(page)).toHaveText('4');

  await page.goto('/#start-drawer');
  const copies = page.locator('details[data-k="copies"]');
  await expect(copies.locator('summary')).toContainText(': 1');
  await copies.locator('summary').click();
  await expect(copies.locator('li')).toContainText('перед вечером');
  // Asked twice: the first press changes nothing.
  const back = copies.locator('[data-act="x-copy"]');
  await back.click();
  await expect(back).toHaveText('Точно вернуть?');
  await back.click();
  await expect(page.locator('[data-k="game"] > .drawer-said')).toContainText('каким был тогда');
  // What the table was a moment ago is a copy too.
  await expect(copies.locator('summary')).toContainText(': 2');

  await openBook(page);
  await tab(page, 'heroes');
  await expect(level(page)).toHaveText('3');
});

test('a page says when a newer version of the book took its place', async ({ page }) => {
  const renewed = () =>
    page.evaluate(() => navigator.serviceWorker.dispatchEvent(new Event('controllerchange')));
  await page.goto('/');
  await waitForOfflineWorker(page);
  // A first visit's own worker is no update.
  await expect(page.locator('.boards .stand')).toHaveCount(1);
  await expect(page.locator('.case-fresh')).toHaveCount(0);

  // Opened under a worker, the page hears of the next one: a line over the shelves…
  await page.reload();
  await expect(page.locator('.boards .stand')).toHaveCount(1);
  await expect(page.locator('.case-fresh')).toHaveCount(0);
  await renewed();
  await expect(page.locator('.case-fresh')).toContainText('Книга обновилась');
  await page.locator('.case-fresh [data-act="fresh"]').click();
  await expect(page.locator('.boards .stand')).toHaveCount(1);
  await expect(page.locator('.case-fresh')).toHaveCount(0);

  // …and a notice in the book, which opens it anew.
  await page.goto('/#dm-lighthouse');
  await page.reload();
  await expect(page.locator('.bk')).toBeVisible();
  await still(page);
  await renewed();
  const notice = page.locator('.toast', { hasText: 'обновил' });
  await expect(notice).toBeVisible();
  await notice.getByRole('button', { name: 'Открыть заново' }).click();
  await expect(notice).toHaveCount(0);
  await expect(page.locator('.bk')).toBeVisible();
});

test('one group’s file leaves out the room codes and the next group', async ({ page }) => {
  await openBook(page);
  await closeEvening(page);
  await page.evaluate(() => {
    localStorage.setItem('ltw-table:room:lighthouse', JSON.stringify('code-PRIVATE'));
    localStorage.setItem('ltw-table:notes:lighthouse.1', JSON.stringify({ text: 'other-PRIVATE' }));
    localStorage.setItem('ltw-table:notes:lighthouse', JSON.stringify({ text: 'our-notes' }));
  });
  await page.goto('/#start-lighthouse');
  const saving = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Стол этой книги в файл' }).click();
  const file = await saving;
  expect(file.suggestedFilename()).toMatch(/^группа-lighthouse-/);
  const text = await readFile(await file.path(), 'utf8');
  expect(text).toContain('our-notes');
  expect(text).not.toMatch(/PRIVATE|room:lighthouse|notes:lighthouse\.1/);
  // The whole table is not saved by it: the reminder stays.
  await page.goto('/#start');
  await expect(page.locator('.case-late')).toBeVisible();
});
