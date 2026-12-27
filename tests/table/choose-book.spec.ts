import { expect, test, type Page } from '@playwright/test';

import { press } from './the-book.ts';

/**
 * A master chooses a book for the people who will sit down (ADR 0128): the sentence over the shelf
 * takes how many, how old and what they are in the mood for; the books that suit stand with their
 * words beside them, the best for such a table first; the title page says the same of one book.
 */
const fit = (best: number[], want: string[], word: string, at: Record<string, string> = {}) => ({
  ...{ best, want, at, not: `не хочется ${word}` },
  ...{ for: `Тем, кому нравятся ${word}.`, master: 'прочтите вечер заранее' },
});
const OTHERS = [
  { title: 'Осада', sizes: [4, 5, 6], fit: fit([6], ['first'], 'стены', { '4': 'двое на стене' }) },
  { title: 'Подвал', sizes: [3], fit: fit([3], ['first'], 'погреба') },
  { title: 'Шёпот', sizes: [3, 4], fit: fit([4], ['fear'], 'сквозняки') },
  { title: 'Старая книга', sizes: [3, 4] },
];

async function aShelf(page: Page): Promise<void> {
  await page.route('**/packs/index.json', async (route) => {
    const answer = await route.fetch();
    const [first] = (await answer.json()) as Record<string, unknown>[];
    const others = OTHERS.map((book, i) => ({
      ...{ ...first, fit: undefined },
      ...{ id: `book-${String(i)}`, ...book },
    }));
    await route.fulfill({ json: [first, ...others] });
  });
  await page.goto('/');
  await expect(page.locator('.boards .stand')).toHaveCount(5);
}
const size = (page: Page) => page.locator('[data-wish="size"]');
const want = (page: Page) => page.locator('[data-wish="want"]');
const row = (page: Page, name: string) =>
  page.locator('.case-row').filter({ has: page.getByRole('heading', { name, exact: true }) });

test('the shelf says which book suits such a table, and why', async ({ page }) => {
  await aShelf(page);
  await size(page).selectOption('4');
  // Every book a table of four can take: at its best, as good, and one for three.
  const best = row(page, 'Лучше всего вчетвером');
  await expect(best.locator('.stand')).toHaveCount(2);
  await expect(best).toContainText('Семье с детьми от восьми лет');
  const other = row(page, 'Тоже подойдут');
  await expect(other.locator('.stand')).toHaveCount(2);
  await expect(other).toContainText('Вчетвером: двое на стене.');
  await expect(other).toContainText('Лучше взять другую, если не хочется стены.');
  await expect(row(page, 'Со своими героями')).toContainText('готовых героев в книге 3');

  // What they are in the mood for; a book that says nothing of it is not offered.
  await want(page).selectOption('first');
  await expect(page.locator('.boards .stand')).toHaveCount(3);
  await want(page).selectOption('fear');
  await expect(page.locator('.boards .stand')).toHaveCount(1);
  await size(page).selectOption('0');
  await expect(page.locator('.told')).toContainText('Лучше всего вчетвером.');
  await expect(page.locator('.told')).toContainText('Тем, кому нравятся сквозняки.');
});

test('the sentence waits while the master looks into a book, and is over after an evening', async ({
  page,
}) => {
  await aShelf(page);
  await size(page).selectOption('4');
  await want(page).selectOption('heart');
  await page.locator('.stand[href="#start-lighthouse"]').click();
  const suits = page.locator('.title-fit');
  await expect(suits).toContainText('Семье с детьми от восьми лет');
  await expect(suits).toContainText('Вчетвером: самый удобный стол.');
  await suits.locator('summary').click();
  await expect(suits).toContainText('Мастеру:');
  await expect(suits).toContainText('Лучше взять другую, если');

  await page.locator('.back').click();
  await expect(size(page)).toHaveValue('4');
  await expect(want(page)).toHaveValue('heart');
  await expect(page.locator('.boards .stand')).toHaveCount(1);

  await page.locator('.stand[href="#start-lighthouse"]').click();
  await press(page, '[data-act="dm"]');
  await expect(page.locator('.leaf.r')).toBeVisible();
  await page.goto('/#start');
  await expect(size(page)).toHaveValue('0');
  await expect(page.locator('.boards .stand')).toHaveCount(5);
});

test('on a phone the words stand beside the book and nothing runs past the edge', async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await aShelf(page);
  await size(page).selectOption('4');
  const told = page.locator('.stand[href="#start-lighthouse"] .told');
  await expect(told).toBeVisible();
  const past = await page.locator('.case').evaluate((el) => el.scrollWidth - el.clientWidth);
  expect(past).toBeLessThanOrEqual(0);
  // Nothing of the words is cut: each stands inside its card.
  const inside = await told.evaluate((el) => {
    const card = el.closest('li')?.getBoundingClientRect();
    const own = el.getBoundingClientRect();
    return !!card && own.left >= card.left && own.right <= card.right && own.bottom <= card.bottom;
  });
  expect(inside).toBe(true);
});
