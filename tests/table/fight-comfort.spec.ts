import { expect, test } from '@playwright/test';
import {
  acting,
  calm,
  endFight,
  figure,
  slip,
  startFight,
  turns,
  type,
  typed,
} from './fight-hand.ts';
import { begin, openBook, press, tab, tool } from './the-book.ts';
import { tableOf } from './evening-steps.ts';

/**
 * A fight led with real dice and without phones (the study of 2026-12-28, proposals 7 and 8): every
 * initiative on one sheet, the player's own throw before the book's, one press back to the field from
 * any page, and the picture that lay on the table before it.
 */
test.use(calm);

test('every initiative is written on one sheet, and the order follows', async ({ page }) => {
  const errors = await startFight(page);
  await page.locator('[data-act="fight-order"]').click();
  const lines = slip(page).locator('.init-list').first().locator('[data-init]');
  const last = (await lines.last().getAttribute('data-init')) ?? '';
  await lines.last().fill('29');
  await lines.first().fill('2');
  await slip(page).locator('[data-act="fight-order-set"]').click();
  await expect(turns(page).first().locator('button')).toHaveAttribute('data-id', last);
  await expect(acting(page)).toHaveAttribute('data-id', last);
  expect(errors).toEqual([]);
});

test('a named throw stands before the book’s own, and its damage is taken back a step at a time', async ({
  page,
}) => {
  const errors = await startFight(page);
  await figure(page, 'party').click();
  const order = await slip(page).locator('h4').allInnerTexts();
  expect(order[0]).toBe('Игрок бросает сам');
  await typed(page, 'attack', '20');
  await slip(page).locator('.target-btn.side-hostile').first().click();
  // It has struck: the damage is asked for at once, by the name of whoever takes it.
  await expect(slip(page).locator('.verdict')).toContainText('Попадание');
  await expect(slip(page).locator('h3')).toHaveText(/^Урон: /);
  await type(page, '5');
  // Back with whoever struck, and no press more.
  await expect(page.locator('.leaf.l .slip-notice')).toContainText('Снято: 5 хитов');
  await expect(slip(page).locator('.told-dice')).toBeVisible();

  await press(page, '[data-act="fight-undo"]');
  await expect(slip(page).locator('.damage-line b')).toHaveText('5');
  await slip(page).locator('[data-act="fight-keypad"][data-purpose="hit"]').click();
  await type(page, '3');
  await expect(page.locator('.leaf.l .slip-notice')).toContainText('Снято: 3 хита');
  expect(errors).toEqual([]);
});

test('the fight is one press away from a scene, and its end brings the table’s picture back', async ({
  page,
}) => {
  const errors = await openBook(page);
  const tv = await tableOf(page);
  await begin(page);
  await expect(page.locator('.glance')).toContainText('Вечер первый');
  await tool(page, 'fight');
  await press(page, '[data-act="g-war"]');
  await expect(tv.locator('.tv')).toHaveAttribute('data-view', 'fight');

  await tab(page, 'contents');
  await press(page, '.tocs li:nth-child(2) button');
  await expect(page.locator('.leaf.r .run')).toContainText('Идёт бой, раунд 1');
  await press(page, '[data-act="g-to-war"]');
  await expect(page.locator('.bk.at-war')).toBeVisible();
  // The seal leads there too, not to the words before the fight.
  await tab(page, 'contents');
  await press(page, '.tocs li:nth-child(2) button');
  await tool(page, 'fight');
  await expect(page.locator('.bk.at-war .board')).toBeVisible();

  await endFight(page);
  await press(page, '[data-act="fight-close"]');
  await expect(tv.locator('.tv')).not.toHaveAttribute('data-view', 'fight');
  await expect(page.locator('.glance')).toContainText('Вечер первый');
  expect(errors).toEqual([]);
});

test('the table’s own fight stands on top of its page and waits there', async ({ page }) => {
  await openBook(page);
  await tab(page, 'story');
  await tool(page, 'fight');
  await press(page, '[data-act="g-own-war"][data-own="1"]');
  await expect(page.locator('.leaf.r .card h2')).toHaveText('Бой не по книге');
  await page.locator('.brawlers .step[data-k="more"]').first().click();
  await press(page, '.turn.next');
  await tool(page, 'fight');
  await expect(page.locator('.brawlers li.on output').first()).toHaveText('1');
  await expect(page.locator('.leaf.r .act')).toContainText('Разложить свой бой');
});
