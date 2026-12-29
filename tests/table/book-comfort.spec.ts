import { expect, test, type Page } from '@playwright/test';
import { tableOf } from './evening-steps.ts';
import { atLeast, begin, openBook, press, seen, still, tab, tool } from './the-book.ts';

/**
 * What a master's hand asks of the book besides leafing (the study of 2026-12-28, proposals 5–11): an
 * evening begins and ends by his word alone and either can be taken back, whatever was laid on the
 * table is taken away at the same place, a table without phones lacks nothing, and the way on, the
 * search and the way back each have one place.
 */
const toast = (page: Page) => page.locator('.toast');
const views = (page: Page) =>
  page.evaluate(() =>
    (
      JSON.parse(localStorage.getItem('ltw-table:journal:lighthouse') ?? '[]') as {
        kind: string;
        text: string;
      }[]
    ).map((line) => `${line.kind}: ${line.text}`),
  );

test('a picture begins no evening, and an evening closed by a slip goes on', async ({ page }) => {
  const errors = await openBook(page);
  await tab(page, 'story');
  await press(page, '.leaf.r .toTable');
  await expect(toast(page).last()).toContainText('Вечер ещё не начат');
  expect(await views(page)).toEqual([]);
  await toast(page).last().getByRole('button', { name: 'Начать вечер' }).click();
  await still(page);
  await expect(page.locator('.leaf.r .run')).toContainText('Вечер идёт');

  await tab(page, 'gather');
  await press(page, '[data-act="evening-end"]');
  await expect(page.locator('.leaf.r h2')).toHaveText('Вечер закончен');
  await press(page, '[data-act="g-reopen"]');
  await expect(page.locator('.leaf.r')).toContainText('Вечер идёт');
  expect((await views(page)).filter((line) => line.startsWith('end:'))).toEqual([]);

  // One that was only tried leaves the chronicle, and comes back while the word of it stands.
  await press(page, '[data-act="evening-end"]');
  await press(page, '[data-act="g-drop"]');
  expect(await views(page)).toEqual([]);
  await toast(page).last().getByRole('button', { name: 'Вернуть' }).click();
  await expect.poll(async () => (await views(page)).length).toBeGreaterThan(0);
  expect(errors).toEqual([]);
});

test('the evening can begin at the page that lies open', async ({ page }) => {
  await openBook(page);
  await tab(page, 'contents');
  await press(page, '.toc [data-act="g-evening"][data-n="2"]');
  await press(page, '.tocs li:first-child button');
  await tab(page, 'gather');
  await expect(page.locator('.leaf.r .begin')).toContainText('Начать вечер первый');
  await press(page, '.leaf.r [data-act="g-begin"][data-at]');
  await expect(page.locator('.leaf.l .scenehead')).toHaveText('Дом, который выбрал дорогу');
  await expect(page.locator('.leaf.l .ribbon')).toHaveCount(1);
});

test('what lies on the table is taken away where it was laid, and leaves nobody behind', async ({
  page,
}) => {
  const errors = await openBook(page);
  const tv = await tableOf(page);
  // The evening's name lies there from its first word.
  await begin(page);
  await expect(tv.locator('.tv')).toHaveAttribute('data-view', 'title');

  await tab(page, 'people');
  const show = page.locator('.leaf.r .shrine [data-act="cast"]');
  await expect(show).toContainText('Показать столу');
  await show.click();
  await expect(show).toContainText('Убрать со стола');
  await expect(tv.locator('.tv')).toHaveAttribute('data-view', 'portrait');
  await show.click();
  await expect(show).toContainText('Показать столу');
  await expect(tv.locator('.tv')).toHaveAttribute('data-view', 'title');

  // A long letter is turned by the same seal and has its own way off the table.
  await tab(page, 'story');
  await tool(page, 'give');
  await press(page, '.leaf.r .words [data-act="g-gift"]:has-text("Билет")');
  const lay = page.locator('.leaf.r .act [data-act="cast"]');
  await lay.click();
  await expect(lay).toContainText('Показать лист 2 из 2');
  await lay.click();
  await expect(tv.locator('.t-letter-page')).toHaveText('2 / 2');
  await press(page, '.leaf.r .act [data-act="g-back-view"]');
  await expect(lay).toContainText('Положить на стол');
  await expect(tv.locator('.tv')).toHaveAttribute('data-view', 'title');

  // The page of the table has the light out at its head, and one step back.
  await tab(page, 'table');
  await press(page, '.leaf.r .words [data-act="cast"]:has-text("Погасить свечи")');
  await expect(tv.locator('.tv')).toHaveAttribute('data-view', 'black');
  await press(page, '.leaf.r [data-act="g-back-view"]:has-text("Вернуть, как было")');
  await expect(tv.locator('.tv')).toHaveAttribute('data-view', 'title');
  expect(errors).toEqual([]);
});

test('a table without phones: the die, the purse, a hit die, a night taken back', async ({
  page,
}) => {
  const errors = await openBook(page);
  await begin(page);
  await tool(page, 'check');
  await press(page, '[data-act="g-who"][data-key="finn"]');
  await press(page, '[data-act="g-ask"]');
  // The number on the die: the book adds what the hero is good at.
  await page.locator('[data-told="finn"]').fill('14');
  await page.locator('[data-told="finn"]').press('Enter');
  await expect(page.locator('.leaf.r .rolls strong')).toHaveText('17');
  await expect(page.locator('.leaf.r .rolls small')).toContainText('14 на кости, +3');
  await press(page, '[data-act="g-ask-done"]');

  await tab(page, 'heroes');
  await page.locator('.mend-row [name="by"]').fill('9');
  await press(page, '[data-act="g-mend"][data-by="-1"]');
  await page.locator('.purse-row [name="coins"]').fill('15');
  await press(page, '[data-act="g-coins"][data-by="1"]');
  await expect(page.locator('.purse-row b')).toHaveText('Кошелёк: 15 зм.');
  await press(page, '.hero-page [data-act="hero-hand"]');
  await page.locator('.hand-slip [name="found"]').fill('Ключ от склада');
  await page.locator('.hand-slip [data-hand="send"]').click();
  await expect(page.locator('.hand-slip')).toHaveCount(0);
  await expect(toast(page).last()).toContainText('Записано на странице героя');
  await expect(page.locator('.bag-list')).toContainText('Ключ от склада');
  await page.locator('.purse-row [name="coins"]').fill('40');
  await press(page, '[data-act="g-coins"][data-by="-1"]');
  await expect(toast(page).last()).toContainText('в кошельке только 15');

  // An hour by the fire: the player's own die is typed; a number it does not have spends nothing.
  await tab(page, 'story');
  await tool(page, 'rest');
  const finn = page.locator('.resting [data-k="finn"]');
  const hits = finn.locator('.hits');
  await expect(hits).toContainText('22');
  const own = finn.locator('[data-hitdie]');
  await own.fill('14');
  await own.press('Enter');
  await expect(toast(page).last()).toContainText('на этой кости числа от 1 до 10');
  await expect(hits).toContainText('22');
  await own.fill('1');
  await own.press('Enter');
  await expect(hits).not.toContainText('22');
  const before = await hits.innerText();
  // A night called by mistake gives the wounds back.
  await press(page, '[data-act="g-rest"][data-long="1"]');
  await expect(hits).toContainText('31');
  await toast(page).last().getByRole('button', { name: 'Вернуть, как было' }).click();
  await expect.poll(() => hits.innerText()).toBe(before);
  // Or the book throws it.
  await press(page, '.resting [data-k="finn"] [data-act="g-hitdie"]');
  await expect.poll(() => hits.innerText()).not.toBe(before);
  expect(errors).toEqual([]);
});

test('«Дальше» stands at one place, the search on every page, and the browser’s back leads to the scene', async ({
  page,
}) => {
  atLeast(90_000);
  const errors = await openBook(page);
  await begin(page);
  const at = async () => {
    const box = await seen(page, '.fore .onward').first().boundingBox();
    return [Math.round((box?.x ?? 0) + (box?.width ?? 0)), Math.round(box?.y ?? 0)];
  };
  const first = await at();
  for (let i = 0; i < 8; i += 1) {
    await press(page, '.onward');
    expect(await at()).toEqual(first);
  }
  const story = await page.locator('.leaf.l .story').getAttribute('data-k');
  for (const name of ['people', 'heroes', 'rules']) {
    await tab(page, name);
    await expect(page.locator('.leaf.l .run-find')).toBeVisible();
  }
  await page.goBack();
  await expect(page.locator('.leaf.l .story')).toHaveAttribute('data-k', story ?? '');
  await expect(page).toHaveURL(/#dm-lighthouse$/);
  await press(page, '.leaf.l .run-find');
  await expect(page.getByRole('dialog', { name: 'Поиск по книге' })).toBeVisible();
  expect(errors).toEqual([]);
});

test('the truth comes first, notes stand in one list, a find is read on the left', async ({
  page,
}) => {
  const errors = await openBook(page);
  await tab(page, 'gather');
  await press(page, '[data-act="g-tab"][data-tab="truth"]');
  await expect(page.locator('.leaf.l .how > .hush, .leaf.l .how h3').first()).toBeVisible();
  await expect(page.locator('.leaf.l .how')).toContainText('Семь лет назад, в день праздника');
  await press(page, '.leaf.l [data-act="g-sheet-pick"]');
  await expect(page.locator('.loose h2')).toContainText('Лист мастера');
  await press(page, '.loose [data-act="g-sheet"]');

  await tab(page, 'people');
  await page.locator('.leaf.r [data-note]').fill('Обещала карту');
  await page.locator('.leaf.r [data-note]').blur();
  await tab(page, 'contents');
  await page.locator('.my-notes summary').click();
  await expect(page.locator('.my-notes')).toContainText('Обещала карту');
  await press(page, '.my-notes [data-act="g-person"]');
  await expect(page.locator('.leaf.r .shrine h2')).toContainText('Руна');
  expect(errors).toEqual([]);
});
