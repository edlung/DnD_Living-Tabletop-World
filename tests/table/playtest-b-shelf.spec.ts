import { expect, test, type Page } from '@playwright/test';

import { packFile, putOnShelf } from './imported-book.ts';
import { openBook, press, seen, still, tab } from './the-book.ts';

/**
 * The playtest of 2026-12-09, findings 20, 22, 27 and 28: the shelf and the book find a word in
 * another of its forms, an empty shelf says so with the way back, a book's length is written in one
 * form; the way into the evening stands on the first screen and a page says there is more below; the
 * wording; what is laid on the table is named; a typed note is in upright type.
 */
const TITLES = ['', 'Ночь в «Сломанном колесе»', 'Зимний караван', 'Соляной меридиан'];

async function asLibrary(page: Page): Promise<void> {
  await page.route('**/packs/index.json', async (route) => {
    const answer = await route.fetch();
    const [first] = (await answer.json()) as Record<string, unknown>[];
    const books = Array.from({ length: 8 }, (_, i) => ({
      ...first,
      id: i === 0 ? first?.['id'] : `book-${String(i)}`,
      title: i === 0 ? first?.['title'] : (TITLES[i] ?? `Книга ${String(i)}`),
    }));
    await route.fulfill({ json: books });
  });
}

/** Opens the search and types into it; answers the line that counts what was found. */
async function look(page: Page, words: string) {
  const find = page.getByRole('dialog', { name: 'Поиск по книге' });
  await find.getByRole('searchbox').fill(words);
  return find.locator('.book-find-count');
}

test('the shelf finds a book by another form of its word, and says when nothing fits', async ({
  page,
}) => {
  await asLibrary(page);
  await page.goto('/');
  const standing = page.locator('.boards .stand');
  await expect(standing).toHaveCount(8);
  const field = page.getByRole('searchbox', { name: 'Найти книгу' });
  await field.fill('колесо');
  await expect(standing).toHaveCount(1);
  await expect(standing).toContainText('Сломанном колесе');
  await field.fill('караваны');
  await expect(standing).toHaveCount(1);
  await expect(standing).toContainText('Зимний караван');

  await field.fill('дракон');
  await expect(standing).toHaveCount(0);
  const none = page.locator('.case-none');
  await expect(none).toContainText('Такой книги на полке нет');
  await none.locator('[data-act="all"]').click();
  await expect(standing).toHaveCount(8);
  await expect(field).toHaveValue('');
  await expect(none).toHaveCount(0);
});

test('the one-evening book: the way in on the first screen, its length, the wording', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await putOnShelf(page, packFile('broken-wheel'));
  await page.goto('/#start-broken-wheel');
  const title = page.locator('.title-leaf');
  await expect(title).toContainText('1 вечер 3,5–4 часа, игроков 3–5, а со своими героями до 8.');
  // The way into the evening stands above the fold, on the title page and in the book.
  await expect(page.locator('[data-act="dm"]')).toBeInViewport({ ratio: 1 });
  await page.locator('[data-act="dm"]').click();
  await expect(page.locator('.gather')).toBeVisible();
  await still(page);
  await expect(seen(page, '[data-act="g-begin"]')).toBeInViewport({ ratio: 1 });

  // A page that goes on below its edge says so, until it is read to the end.
  await press(page, '[data-act="g-tab"][data-tab="about"]');
  const left = page.locator('.leaf.l .body');
  await expect(left).toHaveAttribute('data-live-more', '');
  await left.evaluate((page) => {
    page.scrollTop = page.scrollHeight;
  });
  await expect(left).not.toHaveAttribute('data-live-more', '');

  // The pause is an agreement, not something the game leaves out; one word for the master.
  const right = page.locator('.leaf.r');
  const after = (head: string) => right.locator(`h3:has-text("${head}") + ul`);
  await expect(after('Чего не будет')).not.toContainText('Пауза');
  await expect(after('Как остановить сцену')).toContainText('Пауза, пропуск и смена описания');
  await expect(page.locator('.bk')).not.toContainText(/ведущ/i);
  await expect(left).toContainText('1 вечер 3,5–4 часа');

  // The contents open the page they name.
  await tab(page, 'contents');
  const entry = right.locator('.tocs li').nth(2).locator('button');
  const name = await entry.locator('b').innerText();
  await entry.click();
  await still(page);
  await expect(page.locator('.scenehead')).toHaveText(name);
});

test('the search finds a word in another form, and the dice are written the table’s way', async ({
  page,
}) => {
  await putOnShelf(page, packFile('broken-wheel'));
  const errors = await openBook(page, 'broken-wheel');
  await tab(page, 'contents');
  await press(page, '[data-act="search"]');
  await expect(await look(page, 'засовы')).toContainText('Найдено');
  await expect(await look(page, '1d6')).toHaveText('Ничего не нашлось.');
  await expect(await look(page, '1к6 + 3')).toContainText('Найдено');
  await expect(await look(page, 'ведущему')).toHaveText('Ничего не нашлось.');
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog', { name: 'Поиск по книге' })).toHaveCount(0);

  // Everything that can be laid on the table says what it is.
  await tab(page, 'table');
  const plates = page.locator('.leaf.r .plates button');
  await expect(plates.filter({ hasText: 'Обложка' })).toHaveCount(1);
  expect(await plates.count()).toBeGreaterThan(5);
  for (const plate of await plates.all()) await expect(plate).toHaveAccessibleName(/\S/);
  expect(errors).toEqual([]);
});

test('a typed note is in the book’s upright type', async ({ page }) => {
  await openBook(page);
  await tab(page, 'story');
  const family = await page
    .locator('[data-note]')
    .evaluate((field) => getComputedStyle(field).fontFamily);
  expect(family).not.toMatch(/Script|cursive/);
});
