import { expect, test, type Page } from '@playwright/test';

import { missingBookFiles, missingDress, onDemandBook } from './offline-book.ts';
import { press, seen } from './the-book.ts';

/**
 * The library in the bookcase: a full case stands by its families, narrows by a word, the number of
 * players and the youngest one's age, says each book's age, and keeps a book with its dress for play
 * without a network by one press. The journeys' build carries one book, so the library here is that
 * book's entry under other names.
 */
const GENRES = [
  'Детективный нуар',
  'Готический хоррор',
  'Научная фантастика',
  'Семейное путешествие между островами',
  'Эпическое военное фэнтези',
  'Политический шпионский триллер',
  'Тёмное фэнтези',
  'Комическое фэнтези',
  'Морская авантюра',
];

const AGES = ['21+', '21+', '16+', '8+', '16+', '21+', '18+', '12+', '14+'];

const standing = (page: Page) => page.locator('.boards .stand');

async function asLibrary(page: Page, count = GENRES.length): Promise<void> {
  await page.route('**/packs/index.json', async (route) => {
    const answer = await route.fetch();
    const [first] = (await answer.json()) as Record<string, unknown>[];
    const books = Array.from({ length: count }, (_, i) => ({
      ...first,
      id: i === 0 ? first?.['id'] : `book-${String(i)}`,
      title: i === 0 ? first?.['title'] : `Книга ${String(i)}`,
      genre: GENRES[i % GENRES.length],
      sizes: i % 2 ? [3, 4, 5] : [4, 5, 6, 7, 8],
      audience: AGES[i % AGES.length],
    }));
    await route.fulfill({ json: books });
  });
  await page.goto('/');
  await expect(standing(page)).toHaveCount(count);
}

test('a full case stands by families, and narrows by name, genre and party size', async ({
  page,
}) => {
  await asLibrary(page, 18);
  const rows = page.locator('.case-row:not(.is-editions)');
  await expect(rows.locator('h2')).toHaveText([
    'Детективы и нуар',
    'Тёмное и готика',
    'Фантастика',
    'Лёгкие и добрые',
    'Фэнтези и приключения',
  ]);
  for (const [family, count] of [4, 4, 2, 4, 4].entries())
    await expect(rows.nth(family).locator('.stand')).toHaveCount(count);

  const players = page.locator('[data-wish="size"]');
  // Written for eight, and those for fewer, where whoever is over sits down with a hero of their own.
  await players.selectOption('8');
  await expect(standing(page)).toHaveCount(18);
  await expect(page.locator('.case-note')).toContainText('со своим');
  await players.selectOption('3');
  await expect(standing(page)).toHaveCount(9);
  await expect(page.locator('.case-note')).toHaveCount(0);
  await players.selectOption('0');
  await expect(standing(page)).toHaveCount(18);

  const field = page.getByRole('searchbox', { name: 'Найти книгу' });
  await field.fill('книга 3');
  await expect(standing(page)).toHaveCount(1);
  await expect(standing(page)).toContainText('Книга 3');
  // A mood's word finds its whole board, as a title's does; both wishes hold together.
  await field.fill('детективы');
  await expect(standing(page)).toHaveCount(4);
  await players.selectOption('3');
  const both = await standing(page).count();
  expect(both).toBeGreaterThan(0);
  expect(both).toBeLessThan(4);
});

test('the case narrows to what suits the youngest player', async ({ page }) => {
  await asLibrary(page);
  const youngest = page.locator('[data-wish="age"]');
  await youngest.selectOption('8');
  await expect(standing(page)).toHaveCount(1);
  await expect(standing(page)).toContainText('Книга 3');
  await youngest.selectOption('12');
  await expect(standing(page)).toHaveCount(2);
  await youngest.selectOption('16');
  await expect(standing(page)).toHaveCount(5);
  // «Сколько угодно» lets every book back.
  await youngest.selectOption('0');
  await expect(standing(page)).toHaveCount(9);
});

test('each book in the case says the age it is for', async ({ page }) => {
  await asLibrary(page);
  const age = page.locator('.stand[href="#start-book-3"] small');
  await expect(age).toHaveText('8+');
  await expect(age).toHaveCSS('opacity', '1');
});

test('a book is kept for play without a network with one press', async ({ page, request }) => {
  const book = await onDemandBook(page, request);
  await page.goto(`/#start-${book.id}`);
  await press(page, '[data-act="keep"]');
  const said = page.locator('.title-keep');
  await expect(said).toContainText('Открывается и без интернета', { timeout: 45_000 });
  const files = (await (await request.get(`/packs/${book.id}/files.json`)).json()) as string[];
  expect(files.length).toBeGreaterThan(0);
  expect(await missingBookFiles(page, book.id, files)).toEqual([]);
  // The book's own dress is kept with it.
  expect(await missingDress(page, book.id)).toEqual([]);

  await page.reload();
  await expect(said).toContainText('Открывается и без интернета');
  await expect(seen(page, '[data-act="keep"]')).toHaveCount(0);

  // The page closed before the dress followed the book: the title page keeps the rest by itself.
  await page.evaluate(async () => {
    await (await caches.open('ltw-grimoire')).delete('grimoire/marks');
  });
  await page.reload();
  await expect(said).toContainText('Открывается и без интернета', { timeout: 45_000 });
  // The drawer lists what opens without a network.
  await page.goto('/#start-drawer');
  await expect(page.locator(`.drawer-books a[href="#start-${book.id}"]`)).toBeVisible();
});
