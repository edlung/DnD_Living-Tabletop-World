import { expect, test, type Page } from '@playwright/test';

import { calm, startFight, tvWindow, typed, slip } from './fight-hand.ts';
import { importedBook, importedId, putOnShelf } from './imported-book.ts';
import { begin, openBook, press, seen, still, tab, tool } from './the-book.ts';

/**
 * The book's sheets at hand on every page of an evening: a paper strip among the bookmarks lays them
 * over the right page and takes them away, and the master is where he was. They hold the book's
 * secrets: neither the table nor a phone ever shows a word of them.
 */
test.use(calm);

const SECRET = 'Тайна листа: повар и есть король';
const lines = (n: number, words: string) =>
  Array.from({ length: n }, (_, i) => `${words} ${String(i + 1)}. Это правило последнего вечера.`);
const SHEETS: Readonly<Record<number, readonly { title: string; text: string }[]>> = {
  1: [
    {
      title: 'Лист мастера: тайна и часы',
      text: [`Правда. ${SECRET}.`, ...lines(40, 'Час')].join('\n'),
    },
    {
      title: 'Пир: пять вспышек, четыре ложки',
      text: ['[ ] взяты [ ] вернули — двор Кузьмы', 'ТИХО', ...lines(40, 'Вспышка')].join('\n'),
    },
  ],
  3: [
    {
      title: 'Камень: один лист на последнюю ночь',
      text: 'Цепь. Держит два раунда.\nСторож | Словом | Делом\nГедда | имя Феи | —\nСельва | — | верёвка',
    },
  ],
};

/** A book with sheets of its own on the shelf, in a browser that keeps silent. */
async function withSheets(page: Page): Promise<void> {
  await page.addInitScript(() => {
    localStorage.setItem('ltw-table:sound', 'false');
  });
  await putOnShelf(
    page,
    await importedBook(importedId, ({ chapters }) => ({
      chapters: (chapters as readonly { number: number }[]).map((x) => ({
        ...x,
        guide: SHEETS[x.number],
      })),
    })),
  );
}

const mark = '.sheet-mark';
const sheet = (page: Page) => page.locator('.loose-text');
const names = (page: Page) => page.locator('.loose-names button');
/** Scrolls a page of the book and answers how far it went. */
const scrolled = (page: Page, css: string, by: number) =>
  page.locator(css).evaluate(async (box, to) => {
    box.scrollTop = to;
    await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
    return box.scrollTop;
  }, by);
const lies = (page: Page, css: string) => page.locator(css).evaluate((box) => box.scrollTop);

test('a sheet opens over a scene and its check slip, and the master is where he was', async ({
  page,
}) => {
  await withSheets(page);
  const errors = await openBook(page, importedId);
  await begin(page);
  await press(page, '[data-act="g-next"]');
  await tool(page, 'check');
  const body = '.leaf.r > .body';
  const at = await scrolled(page, body, 60);
  // The page has a line of its own to come back to, however tall the window.
  expect(at).toBeGreaterThan(10);
  const left = await page.locator('.leaf.l').innerText();
  const right = await page.locator(body).innerText();

  // This evening's sheet lies first, then the book's own, then those of other evenings.
  await press(page, mark);
  await expect(sheet(page).locator('h2')).toHaveText('Пир: пять вспышек, четыре ложки');
  await expect(names(page)).toHaveText(['Пир', 'Лист мастера', 'Камень']);
  await expect(sheet(page)).toBeFocused();
  const read = await scrolled(page, '.loose-text', 700);
  expect(read).toBeGreaterThan(300);
  expect(await page.locator('.leaf.l').innerText()).toBe(left);

  await press(page, mark);
  await expect(sheet(page)).toHaveCount(0);
  expect(await page.locator(body).innerText()).toBe(right);
  expect(await lies(page, body)).toBe(at);
  expect(await page.locator('.leaf.l').innerText()).toBe(left);

  // Taken out again it lies at the line it was read to, after another sheet too.
  await press(page, mark);
  expect(Math.abs((await lies(page, '.loose-text')) - read)).toBeLessThanOrEqual(2);
  await names(page).filter({ hasText: 'Лист мастера' }).click();
  await expect(sheet(page)).toContainText(SECRET);
  expect(await lies(page, '.loose-text')).toBe(0);
  await names(page).filter({ hasText: 'Пир' }).click();
  expect(Math.abs((await lies(page, '.loose-text')) - read)).toBeLessThanOrEqual(2);

  // The keys of the book turn nothing under it, and Escape puts it away.
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('Enter');
  await expect(sheet(page)).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(sheet(page)).toHaveCount(0);
  expect(await page.locator(body).innerText()).toBe(right);
  expect(await lies(page, body)).toBe(at);

  // A press that asks for another page takes the sheet away with it.
  await press(page, mark);
  await tool(page, 'rest');
  await expect(sheet(page)).toHaveCount(0);
  await expect(page.locator('.leaf.r .night')).toBeVisible();
  expect(errors).toEqual([]);
});

test('the fight goes on beside an open sheet, and its board waits under it', async ({ page }) => {
  await withSheets(page);
  const errors = await startFight(page, importedId);
  const order = await page.locator('.bk .tents').innerText();
  await press(page, mark);
  await expect(sheet(page).locator('h2')).toHaveText('Пир: пять вспышек, четыре ложки');
  await scrolled(page, '.loose-text', 400);
  // The left page and the seals under the sheet are the fight's still.
  await typed(page, 'heal', '1');
  await expect(slip(page).locator('.slip-hp')).toBeVisible();
  await expect(sheet(page)).toBeVisible();
  const now = await page.locator('.leaf.l .tool h2').innerText();
  await seen(page, '[data-act="fight-next"]').first().click();
  await expect(page.locator('.leaf.l .tool h2')).not.toHaveText(now);
  await expect(sheet(page)).toBeVisible();
  expect(await lies(page, '.loose-text')).toBe(400);
  // The bookmark of the fight, too, leads back to its board.
  await tab(page, 'story');
  await expect(sheet(page)).toHaveCount(0);
  await expect(seen(page, '.board')).toBeVisible();
  expect((await page.locator('.bk .tents').innerText()).length).toBeGreaterThan(order.length / 2);
  expect(errors).toEqual([]);
});

test('a ticked box stays ticked at this table', async ({ page }) => {
  await withSheets(page);
  await openBook(page, importedId);
  await begin(page);
  await press(page, mark);
  const box = page.getByRole('checkbox', { name: 'вернули — двор Кузьмы' });
  await expect(box).not.toBeChecked();
  await box.click();
  await expect(box).toBeChecked();
  await expect(page.getByRole('checkbox', { name: 'взяты' })).not.toBeChecked();
  await page.reload();
  await expect(page.locator('.bk')).toBeVisible();
  await press(page, mark);
  await expect(box).toBeChecked();
  await box.click();
  await expect(box).not.toBeChecked();
});

test('a cell with only a dash holds its place in a table and is left out of a list', async ({
  page,
}) => {
  await withSheets(page);
  await openBook(page, importedId);
  await begin(page);
  await press(page, mark);
  await names(page).filter({ hasText: 'Камень' }).click();
  const cells = sheet(page).locator('td[data-of]');
  await expect(cells).toHaveText(['имя Феи', '—', '—', 'верёвка']);
  await expect(cells.filter({ visible: true })).toHaveCount(4);
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(cells.filter({ visible: true })).toHaveText(['имя Феи', 'верёвка']);
});

test('a word from another device draws the book anew and leaves the sheet where it lay', async ({
  page,
}) => {
  await withSheets(page);
  await openBook(page, importedId);
  await begin(page);
  await press(page, mark);
  const read = await scrolled(page, '.loose-text', 500);
  expect(read).toBe(500);
  await page.evaluate(() => {
    document.querySelector<HTMLElement>('.bk-host')?.setAttribute('data-first', 'yes');
    window.dispatchEvent(new HashChangeEvent('hashchange'));
  });
  await expect(page.locator('.bk-host[data-first]')).toHaveCount(0);
  await expect(sheet(page)).toBeVisible();
  expect(Math.abs((await lies(page, '.loose-text')) - read)).toBeLessThanOrEqual(2);
});

test('neither the table nor a phone shows a word of a sheet', async ({ page, context }) => {
  await withSheets(page);
  const tv = await tvWindow(context, importedId);
  await openBook(page, importedId);
  await begin(page);
  const phone = await context.newPage();
  const hero = await seen(page, '.party button').first().getAttribute('data-key');
  await phone.goto(`/#player-${importedId}-${hero ?? ''}`);
  await expect(phone.locator('.player')).toBeVisible();

  await press(page, mark);
  await names(page).filter({ hasText: 'Лист мастера' }).click();
  await expect(sheet(page)).toContainText(SECRET);
  await page.locator('.loose-text').evaluate((box) => {
    box.scrollTop = 300;
  });
  for (const screen of [tv, phone]) {
    await screen.waitForTimeout(400);
    expect(await screen.evaluate(() => document.body.textContent)).not.toContain('Тайна листа');
    await expect(screen.locator('.loose, .sheet-mark')).toHaveCount(0);
  }
});

test.describe('held in one hand', () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test('the sheet takes the whole page and gives it back', async ({ page }) => {
    await withSheets(page);
    await openBook(page, importedId);
    await begin(page);
    const words = await seen(page, '.leaf.l .story').innerText();
    await press(page, mark);
    await expect(page.locator('.leaf.l')).toBeHidden();
    await press(page, mark);
    expect(await seen(page, '.leaf.l .story').innerText()).toBe(words);
    await seen(page, '[data-act="g-side"]').first().click();
    await expect(seen(page, '.leaf.r .card')).toBeVisible();
    await expect(page.locator(mark)).toBeInViewport({ ratio: 1 });

    await press(page, mark);
    const room = await page.evaluate(() => {
      const box = document.querySelector('.loose')?.getBoundingClientRect();
      const text = document.querySelector('.loose-text');
      return {
        height: box?.height ?? 0,
        over: text ? text.scrollWidth - text.clientWidth : 1,
        aside: document.documentElement.scrollWidth - window.innerWidth,
        small: [...document.querySelectorAll('.loose button, .sheet-mark')].filter((x) => {
          const size = x.getBoundingClientRect();
          return Math.min(size.width, size.height) < 28;
        }).length,
      };
    });
    expect(room).toEqual({ height: expect.any(Number), over: 0, aside: 0, small: 0 });
    expect(room.height).toBeGreaterThan(700);
    await expect(seen(page, '.leaf .seals')).toHaveCount(0);

    await page.getByRole('button', { name: 'Убрать лист' }).last().click();
    await still(page);
    await expect(sheet(page)).toHaveCount(0);
    // The right page was open, and it is.
    await expect(seen(page, '.leaf.r .card')).toBeVisible();
    await expect(page.locator('.leaf.l')).toBeHidden();

    // In a fight too, whose page has another foot.
    await tool(page, 'fight');
    await press(page, '[data-act="g-war"]');
    await expect(seen(page, '.leaf.l .tool h2')).toContainText('Ходит');
    await press(page, mark);
    const box = await page.locator('.loose').boundingBox();
    expect(box?.height ?? 0).toBeGreaterThan(700);
  });
});
