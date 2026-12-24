import { expect, test, type Page } from '@playwright/test';

import { fight, openBook, still, tab } from './the-book.ts';

/**
 * Who sits at the table (offline Stage 1300): the book carries every party size its campaign is
 * written for and every hero it has. The master picks how many and who on «Сбор»; the heroes, the
 * fights and the TV follow, and the choice stays.
 */
const size = (page: Page, n: number) =>
  page.locator(`.seat-count [data-act="party"][data-size="${String(n)}"]`);
const hero = (page: Page, name: string) => page.locator(`.who-list button[aria-label^="${name},"]`);
const chosen = (page: Page) => page.locator('.who-list button[aria-pressed="true"]');
const names = async (page: Page): Promise<string[]> => {
  await tab(page, 'heroes');
  return page.locator('.leaf.l .facesl button > span:not(.face) > b').allInnerTexts();
};

test('the master picks the party size and the book follows', async ({ page }) => {
  const errors = await openBook(page);
  await expect(page.locator('.seat-count button')).toHaveText(['3', '4']);
  await expect(size(page, 4)).toHaveAttribute('aria-pressed', 'true');
  expect(await names(page)).toContain('Мика Переплёт');

  await tab(page, 'gather');
  await size(page, 3).click();
  await expect(size(page, 3)).toHaveAttribute('aria-pressed', 'true');
  // Three: two men and a woman (offline Stage 1630) — the gnome stays, the healer steps aside.
  expect(await names(page)).toEqual(['Финн Меднолист', 'Тэс Быстрый Стежок', 'Мика Переплёт']);

  await page.reload();
  await tab(page, 'gather');
  await expect(size(page, 3)).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('.gather-phones li')).toHaveCount(3);
  expect(errors).toEqual([]);
});

test('the master picks who plays from every hero the book has', async ({ page }) => {
  const errors = await openBook(page);
  await expect(page.locator('.who-list button')).toHaveCount(4);
  // Four play: everyone is in, and nobody else can come.
  await expect(chosen(page)).toHaveCount(4);

  // One steps aside: three play, and the number follows.
  await hero(page, 'Финн Меднолист').click();
  await expect(hero(page, 'Финн Меднолист')).toHaveAttribute('aria-pressed', 'false');
  await expect(size(page, 3)).toHaveAttribute('aria-pressed', 'true');
  // Three is the book's least: nobody of the three can leave before another comes.
  await expect(hero(page, 'Ася Вереск')).toBeDisabled();
  await expect(hero(page, 'Финн Меднолист')).toBeEnabled();
  expect((await names(page))[0]).toBe('Тэс Быстрый Стежок');

  // The pick stays after the page is opened again; another number brings the book's own heroes.
  await page.reload();
  await tab(page, 'gather');
  await expect(hero(page, 'Финн Меднолист')).toHaveAttribute('aria-pressed', 'false');
  await expect(chosen(page)).toHaveCount(3);
  await size(page, 4).click();
  await expect(chosen(page)).toHaveCount(4);
  await size(page, 3).click();
  await expect(hero(page, 'Ася Вереск')).toHaveAttribute('aria-pressed', 'false');
  await expect(hero(page, 'Мика Переплёт')).toHaveAttribute('aria-pressed', 'true');
  expect(errors).toEqual([]);
});

test('a fight seats the heroes who play, not the ones the book wrote it with', async ({ page }) => {
  const errors = await openBook(page);
  await size(page, 3).click();
  await still(page);
  await fight(page);
  const party = page.locator('.bk .tents li.side-party button');
  await expect(party).toHaveCount(3);
  // Three: Финн, Тэс and Мика (two men and a woman) — each a hero with a face, none a bare key.
  for (const name of ['Финн Меднолист', 'Тэс Быстрый Стежок', 'Мика Переплёт'])
    await expect(page.locator(`.bk .tents button[aria-label^="${name},"] img`)).toHaveCount(1);
  await expect(page.locator('.bk .tents button[aria-label^="asya"]')).toHaveCount(0);
  await expect(page.locator('.bk .tents button[aria-label^="Ася"]')).toHaveCount(0);
  expect(errors).toEqual([]);
});
