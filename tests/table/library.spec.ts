import { expect, test, type Page } from '@playwright/test';

import { missingBookFiles, onDemandBook } from './offline-book.ts';

/**
 * Offline Stage 1330: the library on the shelf. A library build ships every book; the shelf narrows
 * it by name, family of genres and party size, and in a browser keeps a book for play without a
 * network with one press. The journeys' build carries one starter book, so the library here is that
 * book's entry under nine names (the filter needs more than six books).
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

async function asLibrary(page: Page): Promise<void> {
  await page.route('**/packs/index.json', async (route) => {
    const answer = await route.fetch();
    const [first] = (await answer.json()) as Record<string, unknown>[];
    const books = GENRES.map((genre, i) => ({
      ...first,
      id: i === 0 ? first?.['id'] : `book-${String(i)}`,
      title: i === 0 ? first?.['title'] : `Книга ${String(i)}`,
      genre,
      sizes: i % 2 ? [3, 4, 5] : [4, 5, 6, 7, 8],
      audience: AGES[i],
    }));
    await route.fulfill({ json: books });
  });
}

test('the library narrows by name, family and party size', async ({ page }) => {
  await asLibrary(page);
  await page.goto('/');
  const tiles = page.locator('.shelf-book:not([hidden])');
  await expect(tiles).toHaveCount(9);
  await page
    .getByRole('group', { name: 'Жанр' })
    .getByRole('button', { name: 'Детективы и нуар' })
    .click();
  await expect(tiles).toHaveCount(2);
  await expect(page.locator('.find-count')).toHaveText('Книг: 2 из 9');
  await page.getByRole('group', { name: 'Жанр' }).getByRole('button', { name: 'Все' }).click();
  await page
    .getByRole('group', { name: 'Сколько игроков' })
    .getByRole('button', { name: '8' })
    .click();
  await expect(tiles).toHaveCount(5);
  await page
    .getByRole('group', { name: 'Сколько игроков' })
    .getByRole('button', { name: '8' })
    .click();
  await page.getByRole('searchbox', { name: 'Найти книгу' }).fill('книга 3');
  await expect(tiles).toHaveCount(1);
  await expect(tiles.first()).toContainText('Книга 3');
});

test('the shelf shows each book’s age and narrows to what suits the youngest player', async ({
  page,
}) => {
  await asLibrary(page);
  await page.goto('/');
  const tiles = page.locator('.shelf-book:not([hidden])');
  await expect(tiles).toHaveCount(9);
  await expect(page.locator('.shelf-book[data-book="book-3"] .shelf-age')).toHaveText('8+');
  const ages = page.getByRole('group', { name: 'Возраст младшего игрока' });
  await ages.getByRole('button', { name: '8 лет' }).click();
  await expect(tiles).toHaveCount(1);
  await expect(tiles.first()).toContainText('Книга 3');
  await ages.getByRole('button', { name: '12 лет' }).click();
  await expect(tiles).toHaveCount(2);
  await expect(page.locator('.find-count')).toHaveText('Книг: 2 из 9');
  await ages.getByRole('button', { name: '16 лет' }).click();
  await expect(tiles).toHaveCount(5);
  // The same chip again lets every book back.
  await ages.getByRole('button', { name: '16 лет' }).click();
  await expect(tiles).toHaveCount(9);
});

test('a book is kept for play without a network with one press', async ({ page, request }) => {
  const book = await onDemandBook(page, request);
  await page.goto('/');
  const tile = page.locator(`.shelf-book[data-book="${book.id}"]`);
  await tile.getByRole('button', { name: 'Сохранить для игры без сети' }).click();
  await expect(tile.locator('.is-kept')).toHaveText('Сохранена для игры без сети', {
    timeout: 45_000,
  });
  const files = (await (await request.get(`/packs/${book.id}/files.json`)).json()) as string[];
  expect(await missingBookFiles(page, book.id, files)).toEqual([]);
  await page.reload();
  await expect(tile.locator('.is-kept')).toBeVisible();
});
