import { expect, test, type Page } from '@playwright/test';

import { packFile, putOnShelf } from './imported-book.ts';
import { openBook, press, tool } from './the-book.ts';

/**
 * «Пропавший караван» (ADR 0115): a book for three players or for one. The shelf offers it to those
 * who are one or three, the gathering asks who plays, and the fights follow the answer.
 */
const playing = (page: Page) => page.locator('.who-list button[aria-pressed="true"]');
const heroes = (page: Page, name: string) =>
  page.locator(`.who-list button[aria-label^="${name}"]`);

test('a book for three or for one: the shelf, who plays, the fights for each', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await putOnShelf(page, packFile('ravenford'));
  await page.goto('/#start');
  const stand = page.locator('.stand[href="#start-ravenford"]');
  const players = page.locator('[data-wish="size"]');
  await expect(players.locator('option')).toHaveText(['сколько угодно', 'один', 'трое', 'четверо']);
  await players.selectOption('1');
  await expect(page.locator('.boards .stand')).toHaveCount(1);
  await expect(stand).toBeVisible();
  // For four it stands behind the books written for four: one of them brings a hero of their own.
  await players.selectOption('4');
  await expect(page.locator('.boards .stand').last()).toHaveAttribute('href', '#start-ravenford');
  await expect(page.locator('.case-note')).toContainText('на меньший стол');
  await players.selectOption('3');
  await stand.click();
  await expect(page.locator('.title-leaf')).toContainText('3 вечера по 2 часа');

  // Three at the table: two men and a woman.
  const errors = await openBook(page, 'ravenford');
  const count = (n: number) => page.locator(`.seat-count [data-size="${String(n)}"]`);
  await expect(count(3)).toHaveAttribute('aria-pressed', 'true');
  await expect(playing(page)).toHaveCount(3);
  await expect(heroes(page, 'Тобин Нокс')).toHaveAttribute('aria-pressed', 'true');

  // One player, with a companion or alone: the man the book is written for stays.
  await press(page, '.seat-count [data-size="1"]');
  await expect(playing(page)).toHaveCount(1);
  await press(page, '.gather [data-act="party"][data-size="2"]');
  await expect(playing(page)).toHaveCount(2);
  await expect(count(1)).toHaveAttribute('aria-pressed', 'true');
  await expect(heroes(page, 'Бранн Айронвейл')).toHaveAttribute('aria-pressed', 'true');
  await press(page, '.gather p [data-act="party"][data-size="1"]');
  await expect(playing(page)).toHaveCount(1);
  await expect(heroes(page, 'Бранн Айронвейл')).toHaveAttribute('aria-pressed', 'true');

  // The other hero alone: in first, then the one who leaves out.
  await heroes(page, 'Эловен').click();
  await expect(playing(page)).toHaveCount(2);
  await heroes(page, 'Бранн').click();
  await expect(playing(page)).toHaveCount(1);
  await expect(heroes(page, 'Эловен Старвиспер')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('.gather-phones li')).toHaveCount(1);

  // The ambush is counted for one hero, and the board has that hero and two foes.
  await tool(page, 'fight');
  const card = page.locator('.leaf.r');
  await expect(card.locator('h2')).toHaveText('Засада на дороге');
  await expect(card).toContainText('Расчёт для 1 героя 3-го уровня');
  await press(page, '[data-act="g-war"]');
  await expect(page.locator('.bk .tents li')).toHaveCount(3);
  await expect(page.locator('.bk .tents .side-hostile')).toHaveCount(2);
  expect(errors).toEqual([]);
});

test('the title page says the book is for one player or for three', async ({ page }) => {
  await putOnShelf(page, packFile('ravenford'));
  await page.goto('/#start-ravenford');
  const title = page.locator('.title-leaf');
  await expect(title).toContainText('3 вечера по 2 часа');
  await expect(title).not.toContainText('игроков 1–3');
  await expect(title).toContainText(/для одного или трёх игроков/);
});

test('one player is asked about the companion, and the book says who leads them', async ({
  page,
}) => {
  await putOnShelf(page, packFile('ravenford'));
  await openBook(page, 'ravenford');
  const who = page.locator('.gather > li').first();
  await expect(who).not.toContainText(/спутник/i);
  await press(page, '.seat-count [data-size="1"]');
  await expect(who).toContainText(/спутник/i);
  await expect(who).toContainText(/ведёт мастер/i);
});
