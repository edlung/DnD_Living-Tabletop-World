import { fileURLToPath } from 'node:url';

import { expect, test, type Page } from '@playwright/test';

/**
 * The playtest of 2026-12-09, findings 20, 22, 27 and 28: the shelf and the book find a word in
 * another of its forms, an empty shelf says so with the way back, a book's length is written in
 * one form; the title page opens the evening from its top and a page says there is more below;
 * the wording slips; the «На ТВ» buttons carry names, and typed fields are in upright type.
 */
const wheel = fileURLToPath(
  new URL('../../apps/table/packs-out/broken-wheel.ltwbook', import.meta.url),
);

async function asLibrary(page: Page): Promise<void> {
  await page.route('**/packs/index.json', async (route) => {
    const answer = await route.fetch();
    const [first] = (await answer.json()) as Record<string, unknown>[];
    const titles = ['', 'Ночь в «Сломанном колесе»', 'Зимний караван', 'Соляной меридиан'];
    const books = Array.from({ length: 8 }, (_, i) => ({
      ...first,
      id: i === 0 ? first?.['id'] : `book-${String(i)}`,
      title: i === 0 ? first?.['title'] : (titles[i] ?? `Книга ${String(i)}`),
    }));
    await route.fulfill({ json: books });
  });
}

test('the shelf finds a book by another form of its word, and says when nothing fits', async ({
  page,
}) => {
  await asLibrary(page);
  await page.goto('/');
  const tiles = page.locator('.shelf-book:not([hidden])');
  await expect(tiles).toHaveCount(8);
  // Who holds what is said before the books.
  expect(
    await page.evaluate(() => {
      const roles = document.querySelector('.devices');
      const shelf = document.querySelector('.shelf');
      return Boolean(
        roles && shelf && roles.compareDocumentPosition(shelf) & Node.DOCUMENT_POSITION_FOLLOWING,
      );
    }),
  ).toBe(true);
  // One form for every book's length.
  for (const line of await page.locator('.shelf-length').allInnerTexts())
    expect(line).toMatch(/^\d+ вечер\S* · (по |около )?[\d,–]+ (час\S*|ч \d+ мин)$/);

  const field = page.getByRole('searchbox', { name: 'Найти книгу' });
  await field.fill('колесо');
  await expect(tiles).toHaveCount(1);
  await expect(tiles.first()).toContainText('Сломанном колесе');
  await field.fill('караваны');
  await expect(tiles).toHaveCount(1);

  await field.fill('дракон');
  await expect(tiles).toHaveCount(0);
  const none = page.locator('.find-none');
  await expect(none).toContainText('Таких книг на полке нет');
  await none.getByRole('button', { name: 'Сбросить' }).click();
  await expect(tiles).toHaveCount(8);
  await expect(field).toHaveValue('');
  await expect(none).toBeHidden();
});

test('the one-evening book: the way in at the top, the lists, the wording, the search', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/');
  await page.locator('input[data-add]').setInputFiles(wheel);
  const tile = page.locator('.shelf-book[data-book="broken-wheel"]');
  await expect(tile.locator('.shelf-length')).toHaveText('1 вечер · 2–3 часа');
  await page.goto('/#dm-broken-wheel');

  // The way into the evening stands above the fold; the page says there is more below.
  const open = page.locator('.title-start').getByRole('button', { name: 'Открыть вечер первый' });
  await expect(open).toBeInViewport();
  const left = page.locator('.page.left');
  await expect(left).toHaveAttribute('data-more', '');
  await left.locator('.page-body').evaluate((el) => {
    el.scrollTop = el.scrollHeight;
  });
  await expect(left).not.toHaveAttribute('data-more', '');

  // The pause is an agreement, not something the game leaves out; the party in the table's words.
  const right = page.locator('.page.right');
  await expect(right.locator('.crosses')).not.toContainText('Пауза');
  await expect(right.locator('.agreed-list')).toContainText('Пауза, пропуск и смена описания');
  await expect(right.locator('.ticks')).toContainText(/\d игрок\S* и мастер/);
  await expect(right.locator('.ticks')).not.toContainText('ведущий');
  // The cover's «На ТВ» says what it shows.
  await expect(
    right.getByRole('button', { name: 'На ТВ: Заставка кампании', exact: true }),
  ).toBeVisible();

  // The contents number its entries as the pages' corners do.
  await page.locator('.bookmark[data-act="contents"]').click();
  const entry = page.locator('.toc-page').last();
  const said = Number(await entry.innerText());
  await entry.click();
  await expect(page.locator('.page.left .folio-n')).toHaveText(String(said));

  // The book's search finds a word in another form, and the dice are written the table's way.
  await page.getByRole('button', { name: 'Поиск по книге' }).click();
  const find = page.getByRole('dialog', { name: 'Поиск по книге' });
  await find.getByRole('searchbox').fill('засовы');
  await expect(find.locator('.book-find-count')).toContainText('Найдено');
  await find.getByRole('searchbox').fill('1d6');
  await expect(find.locator('.book-find-count')).toHaveText('Ничего не нашлось.');
  await find.getByRole('searchbox').fill('1к6 + 3');
  await expect(find.locator('.book-find-count')).toContainText('Найдено');
  await find.getByRole('searchbox').fill('ведущему');
  await expect(find.locator('.book-find-count')).toHaveText('Ничего не нашлось.');
  await page.keyboard.press('Escape');

  // A typed note is in the book's upright type.
  await page.locator('[data-act="note"]').click();
  const family = await page
    .locator('.note-field textarea')
    .evaluate((el) => getComputedStyle(el).fontFamily);
  expect(family).not.toContain('Bad Script');
});
