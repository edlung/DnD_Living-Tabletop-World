import { expect, test } from '@playwright/test';

import { begin, openBook, press, seen, still, tab } from './the-book.ts';

/**
 * What a book cannot know the master writes: an evening's outcome in words of the own, the
 * lighthouse's three postcards. And the table without a second screen: on this very one, or laid
 * for a rehearsal that leaves no trace in the chronicle.
 */
const chapter = async (page: Parameters<typeof tab>[0], n: number, row: string): Promise<void> => {
  await tab(page, 'contents');
  await press(page, `[data-act="g-evening"][data-n="${String(n)}"]`);
  await press(page, `.tocs li${row} button`);
};

test('an evening comes out in the master’s own words, and they lie on its last page', async ({
  page,
}) => {
  const errors = await openBook(page);
  await begin(page);
  await chapter(page, 1, ':last-child');
  const field = page.locator('.own-outcome textarea');
  await field.fill('Северин сам отдал ключ Асе');
  await field.press('Enter');
  await expect(page.locator('[data-act="outcome-remove"]')).toBeVisible();
  await page.getByRole('button', { name: 'Закончить вечер', exact: true }).click();
  await still(page);
  await expect(page.locator('.t-leaf').first()).toContainText('Северин сам отдал ключ Асе');
  await tab(page, 'journal');
  await expect(page.locator('.annals')).toContainText('Чем кончилось: Северин сам отдал ключ Асе');
  expect(errors).toEqual([]);
});

test('the three postcards: written in the book, read at the table, kept', async ({
  page,
  context,
}) => {
  const errors = await openBook(page);
  const tv = await context.newPage();
  await tv.goto('/#tv-lighthouse');
  await chapter(page, 12, ':nth-child(2)');
  await page.locator('details.postcards summary').click();
  const words = page.locator('textarea[data-postcard]');
  await expect(words).toHaveCount(3);
  await expect(page.locator('.postcard [data-act="cast"]')).toHaveCount(0);
  await words.nth(1).fill('Канто пишет: первый тихий праздник удался.');
  await words.nth(1).blur();
  await press(page, '.postcard [data-act="cast"]');
  await expect(tv.locator('.tv-words')).toContainText('первый тихий праздник удался');
  await expect(tv.locator('.tv-words')).toContainText('Открытка 2 из будущего');
  await page.reload();
  await page.locator('details.postcards summary').click();
  await expect(words.nth(1)).toHaveValue('Канто пишет: первый тихий праздник удался.');
  expect(errors).toEqual([]);
});

test('the table on this very screen, and a rehearsal that writes nothing', async ({ page }) => {
  const errors = await openBook(page);
  await tab(page, 'table');
  await press(page, '[data-act="g-practice"]');
  // It begins where the evening will.
  await expect(page.locator('.leaf.l .story')).toBeVisible();
  await tab(page, 'table');
  await press(page, '.leaf.r [data-act="cast"] >> nth=3');
  await expect(page.getByText('Репетиция: ничего не пишется')).toBeVisible();
  await press(page, '[data-act="g-here"]');
  const here = page.getByRole('dialog', { name: 'Стол на этом экране' });
  await expect(here.locator('.tv-words')).not.toBeEmpty();
  await page.keyboard.press('Escape');
  await expect(here).toHaveCount(0);
  await expect(seen(page, '[data-act="g-here"]')).toBeFocused();
  // Out of the rehearsal the first thing laid on the table offers to begin the evening.
  await press(page, '[data-act="g-practice"]');
  await expect(page.getByText('Вечер не начат')).toBeVisible();
  await tab(page, 'table');
  await press(page, '.leaf.r [data-act="cast"] >> nth=4');
  await expect(page.locator('.toast').last()).toContainText('Вечер ещё не начат');
  await page.locator('.toast').last().getByRole('button', { name: 'Начать вечер' }).click();
  await still(page);
  await expect(page.locator('.leaf.r .run')).toContainText('Вечер идёт');
  expect(errors).toEqual([]);
});
