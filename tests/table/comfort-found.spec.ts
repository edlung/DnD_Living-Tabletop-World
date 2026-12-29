import { expect, test, type Page } from '@playwright/test';
import { tableOf, toPage } from './evening-steps.ts';
import { heroWithPhone } from './hero-phone.ts';
import { atLeast, begin, fight, openBook, press, seen, still, tab, tool } from './the-book.ts';

/**
 * What three fresh masters stumbled over on 2026-12-28, after the first mends: a rehearsal that wrote a
 * real evening, a face that stayed on the TV though the book said otherwise, a call to roll hidden
 * behind the word of a rest, a success told in the words of the failure, a check that moved the game.
 */
const lines = (page: Page): Promise<number> =>
  page.evaluate(
    () =>
      (JSON.parse(localStorage.getItem('ltw-table:journal:lighthouse') ?? '[]') as unknown[])
        .length,
  );

test('a rehearsal leaves nothing: no line, no fight, no wound', async ({ page }) => {
  const errors = await openBook(page);
  await tab(page, 'gather');
  await press(page, '[data-act="g-practice"]');
  // It begins where the evening will, and says what it is on the field too.
  await expect(page.locator('.leaf.l .scenehead')).toHaveText('Вечер, который забыл закончиться');
  await fight(page);
  await expect(page.locator('.leaf.l .run')).toContainText('Репетиция: ничего не пишется');
  await page.locator('.bk .tents li.side-party button').first().click();
  await page.locator('.leaf.l .slip [data-purpose="damage"]').click();
  await page.locator('.keypad [data-key="7"]').click();
  await page.locator('.keypad [data-key="ok"]').click();
  await expect(page.locator('.leaf.l .slip-notice, .leaf.l .standing')).toBeVisible();
  await tab(page, 'gather');
  await press(page, '[data-act="g-practice"]');
  expect(await lines(page)).toBe(0);
  await expect(page.locator('.leaf.r .run')).toContainText('Вечер не начат');
  await tab(page, 'story');
  await expect(page.locator('.bk.at-war')).toHaveCount(0);
  await expect(page.locator('[data-act="g-to-war"]')).toHaveCount(0);
  await expect(page.locator('.leaf.l .party button').first()).toHaveAttribute(
    'aria-label',
    /хиты (\d+) из \1/,
  );
  expect(errors).toEqual([]);
});

test('an evening that goes on finds the table clean, and the small table shows the large one', async ({
  page,
}) => {
  const errors = await openBook(page);
  const tv = await tableOf(page);
  await begin(page);
  await toPage(page, 1, 1);
  await press(page, '.leaf.r .toTable');
  await tab(page, 'people');
  await press(page, '.leaf.r .shrine [data-act="cast"]');
  await expect(tv.locator('.tv-words')).toContainText('Руна');
  const seenBy = (group: string) =>
    page.evaluate(
      (key) =>
        (
          JSON.parse(localStorage.getItem(key) ?? 'null') as {
            memory?: { guests?: string[] };
          } | null
        )?.memory?.guests ?? [],
      `ltw-table:meta:table:${group}`,
    );
  await expect.poll(() => seenBy('lighthouse')).toEqual(['runa']);
  await tab(page, 'gather');
  await press(page, '[data-act="evening-end"]');
  await page.reload();
  await still(page);
  await press(page, '[data-act="g-begin"]');
  await expect(tv.locator('.tv')).toHaveAttribute('data-view', 'scene');
  await expect.poll(() => seenBy('lighthouse')).toEqual([]);
  expect(errors).toEqual([]);
});

test('a call to roll stands before the word of a rest, which is said again after it', async ({
  page,
  browser,
}) => {
  atLeast(90_000);
  const errors = await openBook(page);
  await begin(page);
  const phone = await heroWithPhone(page, browser);
  await tab(page, 'story');
  await tool(page, 'rest');
  await press(page, '[data-act="g-rest"][data-long="0"]');
  const notice = phone.locator('.hand-notice');
  await expect(notice).toContainText('Мастер объявил короткий отдых', { timeout: 15_000 });
  await tool(page, 'check');
  await press(page, '[data-act="g-who"][data-key="finn"]');
  await press(page, '[data-act="g-ask"]');
  await expect(notice).toContainText('Мастер просит бросок', { timeout: 15_000 });
  await notice.locator('[data-notice="later"]').click();
  await expect(notice).toContainText('Мастер объявил короткий отдых');
  expect(errors).toEqual([]);
  await phone.context().close();
});

test('a check of the table’s own leaves the game where it is, and a success is told as one', async ({
  page,
}) => {
  const errors = await openBook(page);
  await begin(page);
  await toPage(page, 1, 3);
  await expect(page.locator('.leaf.r .run')).toContainText('Играем: начало вечера');
  await tool(page, 'check');
  await press(page, '[data-act="g-who"][data-key="finn"]');
  await press(page, '[data-act="g-ask"]');
  await press(page, '[data-act="g-ask-done"]');
  await expect(page.locator('.leaf.r .run')).toContainText('Играем: начало вечера');

  // The step's own check: only what came of it stands under the number.
  await toPage(page, 1, 2);
  for (let i = 0; i < 12 && !(await seen(page, '.st.k-roll .open').count()); i += 1)
    await press(page, '.turn.next');
  await press(page, '.st.k-roll .open');
  await press(page, '[data-act="g-who"][data-key="finn"]');
  await press(page, '[data-act="g-ask"]');
  await page.locator('[data-told="finn"]').fill('19');
  await press(page, '[data-act="g-told-set"]');
  await expect(page.locator('.leaf.r .fate')).toHaveText('Успех');
  await expect(page.locator('.leaf.r .came')).toContainText('внутри цела записка');
  await expect(page.locator('.leaf.r .came')).not.toContainText('свечка прожгла');
  // Its difficulty stays in the words of a step that was played.
  await press(page, '[data-act="g-ask-done"]');
  const played = page.locator('.leaf.l .st.told.k-roll .dc');
  if (await played.count())
    expect(await played.first().evaluate((x) => getComputedStyle(x).color)).toBe(
      await page
        .locator('.leaf.l .st.told.k-roll .open')
        .first()
        .evaluate((x) => getComputedStyle(x).color),
    );
  expect(errors).toEqual([]);
});

test('read at home, a page shows what its other steps keep, and the evening begins at the open step', async ({
  page,
}) => {
  const errors = await openBook(page);
  await toPage(page, 1, 1);
  for (let i = 0; i < 8 && !(await page.locator('.leaf.r .along section').count()); i += 1)
    await press(page, '.turn.next');
  await expect(page.locator('.leaf.r .along')).toContainText('Остальное на этой странице');
  const step = page.locator('.leaf.l .st .open').last();
  await step.click();
  await still(page);
  const words = (await page.locator('.leaf.l .st.on').innerText()).slice(0, 40);
  await press(page, '.fore [data-act="g-begin"]');
  await expect(page.locator('.leaf.r .run')).toContainText('Вечер идёт');
  expect((await page.locator('.leaf.l .st.on.here').innerText()).slice(0, 40)).toBe(words);
  // On an evening the page holds the open step alone.
  await expect(page.locator('.leaf.r .along')).toHaveCount(0);
  expect(errors).toEqual([]);
});
