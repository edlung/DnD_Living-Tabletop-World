import { expect, test } from '@playwright/test';

import { begin, fight, openBook, press, seen, tab, tool } from './the-book.ts';

/**
 * The book knows where the table is, whatever the master reads meanwhile; and the table is there for
 * everybody: a hero is introduced, the whole party is called at once, a TV without a video card gets
 * the board flat, from above.
 */
test('reading ahead in the middle of an evening leaves the table where it was', async ({
  page,
}) => {
  const errors = await openBook(page);
  await begin(page);
  for (let i = 0; i < 12; i += 1) {
    if (await page.getByRole('heading', { name: 'Ваш стол на празднике' }).count()) break;
    await press(page, '.onward');
  }
  await expect(page.locator('.scenehead')).toHaveText('Ваш стол на празднике');
  await expect(page.getByText('Вернуться к игре')).toHaveCount(0);

  await tab(page, 'contents');
  await press(page, '[data-act="g-evening"][data-n="5"]');
  await press(page, '.tocs li:nth-child(2) button');
  await expect(page.locator('.leaf.r .run')).toContainText('Играем: «Ваш стол на празднике»');
  await expect(page.locator('.leaf.l .ribbon, .st.here')).toHaveCount(0);
  await expect(seen(page, '.onward').first()).toHaveText('Играть отсюда');
  await tab(page, 'contents');
  await expect(page.locator('.toc li').first()).toContainText('стол здесь');
  await expect(page.locator('.toc li').nth(4)).not.toContainText('стол здесь');
  await tab(page, 'journal');
  await press(page, '[data-act="evening-end"]');
  await expect(seen(page, '[data-act="g-begin"]').first()).toContainText(
    'Продолжить: «Ваш стол на празднике»',
  );
  expect(errors).toEqual([]);
});

test('the last page of an evening leads to the seal that closes it', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  await openBook(page);
  await begin(page);
  await tab(page, 'contents');
  await press(page, '.tocs li:last-child button');
  await press(page, '[data-act="g-to-close"]');
  await expect(page.locator('.close-evening [data-act="evening-end"]')).toBeInViewport();
  // No phone was there: nobody is said to have heard.
  await press(page, '.close-evening [data-act="evening-end"]');
  await expect(page.locator('.closing')).toBeVisible();
  await expect(page.locator('.closing')).not.toContainText('на телефоны пришло');
});

test('a hero is introduced to the table, and the whole party is called at once', async ({
  page,
  context,
}) => {
  const errors = await openBook(page);
  const tv = await context.newPage();
  await tv.goto('/#tv-lighthouse');
  await tab(page, 'heroes');
  await press(page, '.hero-page [data-act="cast"]');
  await expect(tv.locator('.tv-words .slip.who')).toContainText('Финн Меднолист');
  await tab(page, 'story');
  await tool(page, 'check');
  await press(page, '[data-act="g-who"][data-key="*"]');
  await expect(page.locator('.who4 .on')).toHaveCount(4);
  await press(page, '[data-act="g-ask"]');
  await expect(page.locator('.rolls li')).toHaveCount(4);
  await expect(tv.locator('.tv-words')).toContainText('Берут кости');
  expect(errors).toEqual([]);
});

test('a TV without a video card lays the board flat, with everybody on it', async ({
  page,
  context,
}) => {
  const tv = await context.newPage();
  await tv.addInitScript(() => {
    // eslint-disable-next-line @typescript-eslint/unbound-method -- called with the canvas itself below.
    const real = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (
      this: HTMLCanvasElement,
      kind: string,
      ...more: unknown[]
    ) {
      return /webgl/.test(kind) ? null : real.apply(this, [kind, ...more] as never);
    } as typeof real;
  });
  await tv.goto('/#tv-lighthouse');
  const errors = await openBook(page);
  await tab(page, 'story');
  await fight(page);
  const figures = tv.locator('.t-flat span');
  await expect(figures).toHaveCount(await page.locator('.bk .tents li').count());
  await expect(tv.locator('.t-flat .now')).toHaveCount(1);
  await expect(tv.locator('.tv')).not.toContainText(/\d+\s*(из|\/)\s*\d+/);
  expect(errors).toEqual([]);
});
