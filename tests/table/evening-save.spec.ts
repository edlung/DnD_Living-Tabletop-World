import { expect, test, type Page } from '@playwright/test';

import { toPage } from './evening-steps.ts';
import { begin, openBook, press, tab } from './the-book.ts';

/**
 * A table with a code on the server is put there by itself when the master ends the evening
 * (ADR 0109): the book says so, and another device takes the evening's table by the code.
 */
/** The part of the drawer that carries a game to another device. */
async function carrying(page: Page) {
  await page.goto('/#start-drawer');
  const part = page.locator('details[data-k="code"]');
  await part.locator('summary').click();
  await expect(part.getByLabel('Код с другого устройства')).toBeVisible();
  return part;
}

test('ending the evening puts a table with a code on the server', async ({ page, browser }) => {
  // The table gets its code in the drawer.
  const part = await carrying(page);
  await part.locator('[data-act="x-put"]').click();
  await expect(part).toContainText('Игра лежит на сервере');
  const code = (await part.locator('.drawer-code').textContent()) ?? '';
  expect(code).toMatch(/^[A-Z0-9]{4}(-[A-Z0-9]{4}){3}$/);

  // An evening: begun, the table raised a level, ended from the chronicle.
  const errors = await openBook(page);
  await begin(page);
  await tab(page, 'heroes');
  await press(page, '[data-act="level"][data-delta="1"]');
  await expect(page.locator('.level-row strong')).toHaveText('4');
  await tab(page, 'journal');
  await press(page, '[data-act="evening-end"]');
  await expect(page.locator('.toast').last()).toContainText(
    `Стол сохранён на сервере под кодом ${code}.`,
  );
  expect(errors).toEqual([]);

  const other = await browser.newContext();
  const tablet = await other.newPage();
  const taking = await carrying(tablet);
  await taking.getByLabel('Код с другого устройства').fill(code);
  await taking.locator('[data-act="x-take"]').click();
  await tablet.locator('.drawer-asks [data-act="x-load"]').click();
  await expect(tablet.locator('.drawer-parts')).toContainText('Игра вернулась');
  await openBook(tablet);
  await tab(tablet, 'heroes');
  await expect(tablet.locator('.level-row strong')).toHaveText('4');
  await tab(tablet, 'journal');
  await expect(tablet.locator('.annals li.is-end')).toHaveCount(1);
  await other.close();
});

test('without a code the end of an evening offers the file and sends nothing', async ({ page }) => {
  const sent: string[] = [];
  page.on('request', (request) => {
    if (request.url().includes('/relay/') && request.method() === 'PUT') sent.push(request.url());
  });
  await openBook(page);
  await begin(page);
  await toPage(page, 1, 'ending');
  await press(page, '.close-evening [data-act="evening-end"]');
  await expect(page.locator('.closing')).toBeVisible();
  const [file] = await Promise.all([
    page.waitForEvent('download'),
    page.locator('.closing [data-act="g-save"]').click(),
  ]);
  expect(file.suggestedFilename()).toMatch(/\.json$/);
  await expect(page.locator('.closing [data-act="g-save"]')).toHaveCount(0);
  expect(sent).toEqual([]);
});

test('without a code the closing page says the server is there to use', async ({ page }) => {
  await openBook(page);
  await begin(page);
  await toPage(page, 1, 'ending');
  await press(page, '.close-evening [data-act="evening-end"]');
  await expect(page.locator('.closing')).toContainText(/на сервере/);
  await expect(page.locator('.closing')).toContainText(/код/);
});
