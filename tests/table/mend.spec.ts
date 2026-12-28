import { expect, test } from '@playwright/test';

import {
  acting,
  endFight,
  figure,
  hitPoints,
  named,
  nameOf,
  next,
  slip,
  startFight,
  turns,
  typed,
} from './fight-hand.ts';
import { importedBook, importedId } from './imported-book.ts';
import { press } from './the-book.ts';

/**
 * Offline Stage 1460: the master's mistakes are his to take back. In a fight «Шаг назад» undoes the
 * last step (a damage, a turn, a figure taken out), an initiative rolled with real dice is typed over
 * the book's, a hero taken out joins again and an ending pressed too early is taken back. At the
 * bookcase a book is removed and a state file loaded only after the master says so.
 */
test('«Шаг назад» takes back a damage, a turn and a figure taken out', async ({ page }) => {
  const errors = await startFight(page);
  const undo = page.locator('[data-act="fight-undo"]');
  await expect(undo).toBeDisabled();
  const first = (await acting(page).getAttribute('data-id')) ?? '';

  await figure(page, 'hostile').click();
  const full = await hitPoints(page).innerText();
  await typed(page, 'damage', '4');
  await expect(hitPoints(page)).not.toHaveText(full);
  await undo.click();
  await expect(page.locator('.leaf.l .slip-notice')).toContainText('Отменено:');
  await figure(page, 'hostile').click();
  await expect(hitPoints(page)).toHaveText(full);
  await expect(undo).toBeDisabled();

  await press(page, '[data-act="fight-next"]');
  await expect(acting(page)).not.toHaveAttribute('data-id', first);
  await undo.click();
  await expect(acting(page)).toHaveAttribute('data-id', first);
  await expect(page.locator('.leaf.l .slip-notice')).toContainText('переход хода');

  const figures = await turns(page).count();
  await figure(page, 'hostile').click();
  await slip(page).locator('[data-act="fight-leave"]').click();
  await expect(turns(page)).toHaveCount(figures - 1);
  await undo.click();
  await expect(turns(page)).toHaveCount(figures);
  expect(errors).toEqual([]);
});

test('an initiative rolled with real dice is typed over the book’s', async ({ page }) => {
  await startFight(page);
  const last = turns(page).last().locator('button');
  const id = (await last.getAttribute('data-id')) ?? '';
  await last.click();
  await slip(page).locator('.init-edit').click();
  await expect(slip(page).locator('h3')).toHaveText('Инициатива');
  await page.locator('.keypad [data-key="3"]').click();
  await page.locator('.keypad [data-key="0"]').click();
  await page.locator('.keypad [data-key="ok"]').click();
  const top = turns(page).first().locator('button');
  await expect(top).toHaveAttribute('data-id', id);
  await expect(top).toHaveAttribute('aria-label', /инициатива 30/);
  // Nobody has acted yet: a table that throws its own dice begins with whoever is first now.
  await expect(acting(page)).toHaveAttribute('data-id', id);
  // Once a turn has passed, another number moves the order and not the turn.
  await next(page);
  const now = (await acting(page).getAttribute('data-id')) ?? '';
  await turns(page).last().locator('button').click();
  await slip(page).locator('.init-edit').click();
  for (const key of ['3', '5', 'ok']) await page.locator(`.keypad [data-key="${key}"]`).click();
  await expect(turns(page).first().locator('button')).toHaveAttribute(
    'aria-label',
    /инициатива 35/,
  );
  await expect(acting(page)).toHaveAttribute('data-id', now);
});

test('a hero taken out joins again, and an ending pressed too early is taken back', async ({
  page,
}) => {
  await startFight(page);
  const figures = await turns(page).count();
  const name = await nameOf(figure(page, 'party'));
  await figure(page, 'party').click();
  await slip(page).locator('[data-act="fight-leave"]').click();
  await expect(turns(page)).toHaveCount(figures - 1);
  await expect(named(page, name)).toHaveCount(0);
  await press(page, '[data-act="fight-join-open"]');
  const away = slip(page).locator('[data-act="fight-join"][data-kind="hero"]');
  await away.filter({ hasText: name }).click();
  await expect(turns(page)).toHaveCount(figures);
  await expect(named(page, `${name},`)).toBeVisible();
  // Nobody is left to join: the list of heroes is gone.
  await press(page, '[data-act="fight-join-open"]');
  await expect(
    slip(page).locator('[data-act="fight-join"][data-kind="foe"]').first(),
  ).toBeVisible();
  await expect(away).toHaveCount(0);

  await endFight(page);
  await press(page, '[data-act="fight-resume"]');
  await expect(turns(page)).toHaveCount(figures);
  await expect(page.locator('.sum-table')).toHaveCount(0);
});

test('the bookcase asks before a book is taken off it or a state file loaded', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('a.stand[href="#start-lighthouse"]')).toBeVisible();
  await page.goto('/#start-drawer');
  await page.locator('input[data-x="add"]').setInputFiles(await importedBook());
  await expect(page.locator('.drawer-parts')).toContainText('стоит на полке');
  await page.goto('/#start');
  const added = page.locator(`a.stand[href="#start-${importedId}"]`);
  await added.click();
  const remove = page.locator('.title-keep [data-act="off"]');
  await remove.click();
  await expect(remove).toHaveText('Точно убрать?');
  await page.locator('a.back').click();
  await expect(added).toBeVisible();
  await added.click();
  await remove.click();
  await remove.click();
  await expect(page.locator('a.stand[href="#start-lighthouse"]')).toBeVisible();
  await expect(added).toHaveCount(0);

  // A state file waits for the master's word, and the table that was there lies among the copies.
  const file = {
    kind: 'ltw-table-state',
    version: 1,
    saved: '2026-12-01T19:00:00.000Z',
    entries: { 'ltw-table:page:lighthouse': '7' },
  };
  const kept = () => page.evaluate(() => localStorage.getItem('ltw-table:page:lighthouse'));
  await page.goto('/#start-drawer');
  const load = () =>
    page.locator('input[data-x="load"]').setInputFiles({
      name: 'стол.json',
      mimeType: 'application/json',
      buffer: Buffer.from(JSON.stringify(file)),
    });
  const before = await kept();
  expect(before).not.toBe('7');
  await load();
  const asks = page.locator('.drawer-asks');
  await expect(asks).toContainText('1 декабря');
  await asks.locator('[data-act="x-no"]').click();
  await expect(asks).toHaveCount(0);
  await expect(page.locator('.drawer-parts')).toContainText('Всё осталось как было.');
  expect(await kept()).toBe(before);
  await load();
  await asks.locator('[data-act="x-load"]').click();
  await expect(page.locator('.drawer-parts')).toContainText('Прежняя лежит среди копий');
  expect(await kept()).toBe('7');
});
