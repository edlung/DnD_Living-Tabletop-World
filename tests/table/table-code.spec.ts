import { expect, test, type Page } from '@playwright/test';

import { openTableCode } from './shelf-code.ts';
import { openBook, press, tab } from './the-book.ts';

/**
 * The game is put on the site's server under a code and taken back by the code on another device,
 * asked first; a code with no game says so (ADR 0109).
 */
const level = async (page: Page) => {
  await openBook(page);
  await tab(page, 'heroes');
  return page.locator('.level-row strong');
};

test('a table put under a code opens on another device by that code', async ({ page, browser }) => {
  await level(page);
  await press(page, '[data-act="level"][data-delta="1"]');
  await expect(page.locator('.level-row strong')).toHaveText('4');
  const block = await openTableCode(page);
  await expect(block.locator('.drawer-code')).toHaveCount(0);
  await block.locator('[data-act="x-put"]').click();
  await expect(block.locator('.drawer-said')).toContainText('Игра лежит на сервере');
  const code = await block.locator('.drawer-code').innerText();
  expect(code).toMatch(/^[2-9A-Z]{4}-[2-9A-Z]{4}-[2-9A-Z]{4}-[2-9A-Z]{4}$/);

  const other = await browser.newContext();
  const tablet = await other.newPage();
  const there = await openTableCode(tablet);
  const field = there.getByLabel('Код с другого устройства');
  const find = there.locator('[data-act="x-take"]');
  const asked = tablet.locator('.drawer-asks');
  // Half a code, and a code with no game.
  await field.fill('2222-3333');
  await find.click();
  await expect(there.locator('.drawer-said')).toContainText('шестнадцать знаков');
  await field.fill('2222-3333-4444-5555');
  await find.click();
  await expect(there.locator('.drawer-said')).toHaveText('По этому коду стола нет.');
  await expect(asked).toHaveCount(0);
  // The table's own code, typed in small letters: asked before it takes the place of this one.
  await field.fill(code.toLowerCase());
  await find.click();
  await expect(asked).toContainText('Она займёт место той, что сейчас на этом устройстве');
  await asked.locator('[data-act="x-load"]').click();
  await expect(tablet.locator('[data-k="game"] > .drawer-said')).toContainText('Игра вернулась');
  await expect(await level(tablet)).toHaveText('4');
  // The device that took the table keeps its code: saving again keeps it in the same place.
  await openTableCode(tablet);
  await expect(tablet.locator('.drawer-code')).toHaveText(code);
  await other.close();
});
