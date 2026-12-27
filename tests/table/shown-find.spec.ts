import { expect, test } from '@playwright/test';

import { leafTo, tableOf, toPage } from './evening-steps.ts';
import { begin, openBook, press, seen, tab, tool } from './the-book.ts';

/**
 * A find is shown to the table (ADR 0129): from its step in the scene, from the list of finds, and a
 * painted thing of the story from «Вручить». The table sees the picture; the name of a find stays with
 * the master, because it may say what the find means.
 */
test.use({ contextOptions: { reducedMotion: 'reduce' }, serviceWorkers: 'block' });

const NAME = 'Квитанция';
/** The words that lie at the foot of the master's page: what everybody sees now. */
const GLANCE = '.glance-words';

test.beforeEach(async ({ page }) => {
  // The books of the journeys have no painted find yet: one is given a painting of the same book.
  await page.route('**/packs/lighthouse/book.json', async (route) => {
    const answer = await route.fetch();
    const book = (await answer.json()) as {
      cover: { src: string };
      clues: { key: string; img?: unknown }[];
    };
    for (const clue of book.clues) if (clue.key === 'festival-loop') clue.img = book.cover;
    await route.fulfill({ response: answer, json: book });
  });
});

for (const [width, height] of [
  [1440, 900],
  [390, 844],
] as const)
  test(`the master shows a find from its step and takes it back: ${width}×${height}`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height });
    const errors = await openBook(page);
    await begin(page);
    const tv = await tableOf(page);
    await page.bringToFront();
    await toPage(page, 1, 2);
    const step = `.st.k-clue:has-text("${NAME}") .open`;
    await leafTo(page, step);
    await press(page, step);
    const plate = seen(page, '.plate.of-thing');
    await expect(plate).toContainText(NAME);
    // Nothing of the picture is cut.
    expect(await plate.locator('> img').evaluate((img) => getComputedStyle(img).objectFit)).toBe(
      'contain',
    );
    await plate.locator('[data-act="cast"]').click();
    await expect(tv.locator('.tv[data-view="item"]')).toBeVisible();
    await expect(tv.locator('.tv-words')).not.toContainText(NAME);
    await expect(plate.locator('.toTable')).toHaveAttribute('aria-pressed', 'true');
    await plate.locator('[data-act="cast"]').click();
    await expect(tv.locator('.tv[data-view="item"]')).toHaveCount(0);
    expect(errors).toEqual([]);
  });

test('the list of finds shows the picture of the open one', async ({ page }) => {
  const errors = await openBook(page);
  await begin(page);
  await tab(page, 'journal');
  await press(page, '[data-act="g-tab"][data-tab="finds"]');
  await press(page, '.finds [data-act="g-find"][data-key="festival-loop"]');
  await press(page, '.leaf.r .plate.of-thing [data-act="cast"]');
  await expect(page.locator(GLANCE).first()).toContainText(NAME);
  // A find the painter was not asked for stays words.
  await press(page, '.finds [data-act="g-find"]:not([data-key="festival-loop"])');
  await expect(page.locator('.leaf.r .plate')).toHaveCount(0);
  expect(errors).toEqual([]);
});

test('a painted thing of the story is shown from «Вручить»', async ({ page }) => {
  const errors = await openBook(page);
  await begin(page);
  const tv = await tableOf(page);
  await page.bringToFront();
  await tool(page, 'give');
  await page.locator('[data-k="give-things"] summary').click();
  await press(page, '[data-k="give-things"] [data-act="g-gift"]');
  const name = await page.locator('.leaf.r .plate.of-thing figcaption').innerText();
  await press(page, '.leaf.r .plate.of-thing [data-act="cast"]');
  await expect(tv.locator('.tv-words')).toContainText(name);
  await press(page, '[data-k="give-thing"] [data-act="g-gift"]:has-text("К запискам")');
  await expect(page.locator('.leaf.r .note')).toBeVisible();
  expect(errors).toEqual([]);
});
