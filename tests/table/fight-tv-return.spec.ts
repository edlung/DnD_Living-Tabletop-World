import { expect, test, type Page } from '@playwright/test';

import {
  acting,
  calm,
  endFight,
  figure,
  hitPoints,
  named,
  nameOf,
  next,
  round,
  slip,
  startFight,
  turns,
  tvWindow,
  typed,
} from './fight-hand.ts';
import { press, seen, tab, tool } from './the-book.ts';

/**
 * A fight is not lost by looking elsewhere: the master shows the world's map in the middle of it,
 * plays on, reloads the book, and brings the same encounter back to the TV; ended, its table of
 * blows waits until it is put away.
 */
test.use(calm);

const storedFight = (book: Page) =>
  book.evaluate(() => {
    const key = Object.keys(localStorage).find((key) => key.startsWith('ltw-table:fight:'));
    if (!key) throw new Error('No saved encounter');
    return localStorage.getItem(key);
  });
const showMap = async (book: Page): Promise<void> => {
  await tab(book, 'table');
  await press(book, '.plates [data-act="cast"][data-view*=\'"map"\']');
};
const fieldToTable = (book: Page) => press(book, '.leaf.r .run [data-act="cast"]');

test('the master shows the world map, plays on, reloads and returns the same fight to the TV', async ({
  page: book,
  context,
}) => {
  const tv = await tvWindow(context);
  const errors = await startFight(book);
  const screen = tv.locator('.tv');
  const order = tv.locator('.tv-words .tents li');
  const initial = await turns(book).count();
  expect(initial).toBeGreaterThan(2);
  await expect(order).toHaveCount(initial);

  const foe = await nameOf(figure(book, 'hostile'));
  await figure(book, 'hostile').click();
  const full = await hitPoints(book).innerText();
  await typed(book, 'damage', '2');
  await expect(hitPoints(book)).not.toHaveText(full);
  const hurt = await hitPoints(book).innerText();
  await slip(book).locator('[data-act="fight-conditions"]').click();
  await slip(book).locator('[data-rounds="none"]').click();
  await slip(book).locator('[data-condition="prone"]').click();
  await expect(book.locator('.board .ails')).toContainText('Сбит с ног');

  await showMap(book);
  await expect(screen).toHaveAttribute('data-view', 'map');
  await tab(book, 'story');
  await press(book, '[data-act="fight-join-open"]');
  await slip(book).locator('[data-act="fight-join"][data-kind="foe"]').first().click();
  await expect(turns(book)).toHaveCount(initial + 1);
  while ((await round(book)) < 2) await next(book);
  await next(book);
  expect(await round(book)).toBe(2);
  await expect(screen).toHaveAttribute('data-view', 'map');
  const saved = await storedFight(book);
  const names = () =>
    turns(book)
      .locator('button')
      .evaluateAll((all) => all.map((x) => x.getAttribute('aria-label')));
  const initiative = await names();
  const active = await acting(book).getAttribute('data-id');

  // The book closed and opened again: the fight where it was, the map still on the TV.
  await book.reload();
  await expect(turns(book)).toHaveCount(initial + 1);
  await expect(screen).toHaveAttribute('data-view', 'map');
  await fieldToTable(book);
  await expect(order).toHaveCount(initial + 1);
  await expect(tv.locator('.tv-words')).toContainText('аунд 2');
  await showMap(book);
  await expect(screen).toHaveAttribute('data-view', 'map');

  await tab(book, 'story');
  await fieldToTable(book);
  await expect(screen).toHaveAttribute('data-view', 'fight');
  expect(await round(book)).toBe(2);
  expect(await names()).toEqual(initiative);
  expect(await storedFight(book)).toBe(saved);
  await expect(acting(book)).toHaveAttribute('data-id', active ?? '');
  await expect(order).toHaveCount(initial + 1);
  await expect(tv.locator('.tv-words .tents .now')).toHaveAttribute('data-k', active ?? '');
  // The one who joined carries the same name with a number, and may act before the first.
  await named(book, `${foe},`).click();
  await expect(hitPoints(book)).toHaveText(hurt);
  await expect(slip(book).locator('.cond-chip')).toContainText('Сбит с ног');
  await expect(screen).not.toContainText(/\d+\s*(?:\/|из)\s*\d+/);

  // Ended, the table of blows waits: after a reload it is found where the fight was begun.
  await endFight(book);
  await book.reload();
  await tab(book, 'story');
  await tool(book, 'fight');
  await expect(seen(book, '[data-act="g-war"]')).toHaveText('Итог боя');
  await press(book, '[data-act="g-war"]');
  await expect(book.locator('.leaf.l .tool')).toContainText('Раундов: 2');
  await expect(book.locator('.sum-table tbody tr')).toHaveCount(initial + 1);
  await press(book, '[data-act="fight-close"]');
  await tool(book, 'fight');
  await expect(seen(book, '[data-act="g-war"]')).toHaveText('Разложить поле');
  expect(errors).toEqual([]);
});

test('a scene is read in the middle of a fight, and leads back to the same fight', async ({
  page: book,
}) => {
  await startFight(book);
  await next(book);
  const active = await acting(book).getAttribute('data-id');
  await tab(book, 'contents');
  await press(book, '.tocs button:has-text("Пристань и маленький выбор")');
  await expect(book.locator('.leaf.l .scenehead')).toHaveText('Пристань и маленький выбор');
  // One press from the page's head, and the seal leads there as well.
  await press(book, '.leaf.r [data-act="g-to-war"]');
  await expect(acting(book)).toHaveAttribute('data-id', active ?? '');
  await tab(book, 'contents');
  await press(book, '.tocs button:has-text("Пристань и маленький выбор")');
  await tool(book, 'fight');
  await expect(acting(book)).toHaveAttribute('data-id', active ?? '');
});
