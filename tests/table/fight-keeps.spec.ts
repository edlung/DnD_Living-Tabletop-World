import { expect, test } from '@playwright/test';

import {
  acting,
  endFight,
  figure,
  hitPoints,
  nameOf,
  named,
  next,
  slip,
  startFight,
  type,
  typed,
} from './fight-hand.ts';
import { openBook, press, seen, tab, tool } from './the-book.ts';

/**
 * Offline Stage 1440: the evening holds when something is missing. The master keeps the hit points
 * of a hero with no phone, from fight to fight; and where the book is held one page at a time, what
 * was pressed comes into view.
 */
test('the master keeps the hit points of a hero with no phone, from fight to fight', async ({
  page,
}) => {
  const errors = await startFight(page);
  const name = await nameOf(figure(page, 'party'));
  await figure(page, 'party').click();
  const hp = slip(page).locator('.slip-hp');
  // No phone ever spoke for the hero: the book keeps the hit points from the fight's start
  // (playtest 2026-12-09, finding 10), with no press per hero.
  await expect(hp).toContainText('ведёт мастер');
  await expect(slip(page).locator('[data-act="fight-hero-keep"]')).toHaveCount(0);
  const [now, max] = (await hitPoints(page).innerText()).split('/').map(Number);
  expect(now).toBe(max);
  await typed(page, 'damage', '7');
  const left = `${String((max ?? 0) - 7)}/${String(max)}`;
  await expect(hitPoints(page)).toHaveText(left);

  // The next fight of the evening: the hero comes as it left.
  await endFight(page);
  await press(page, '[data-act="fight-close"]');
  await tool(page, 'fight');
  await press(page, '[data-act="g-war"]');
  await named(page, `${name},`).click();
  await expect(hitPoints(page)).toHaveText(left);
  await expect(hp).toContainText('ведёт мастер');
  expect(errors).toEqual([]);
});

test('every new slip opens at its head', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  await startFight(page);
  const toFoot = () => slip(page).locator('[data-act="fight-leave"]').scrollIntoViewIfNeeded();
  const head = page.locator('.leaf.l .tool h2');
  await named(page, 'Мика').click();
  await toFoot();
  await figure(page, 'hostile').click();
  await expect(head).toBeInViewport({ ratio: 1 });
  await named(page, 'Мика').click();
  await toFoot();
  await press(page, '[data-act="fight-join-open"]');
  await expect(slip(page).locator('h3')).toBeInViewport({ ratio: 1 });
  await named(page, 'Мика').click();
  await toFoot();
  await next(page);
  await expect(head).toBeInViewport({ ratio: 1 });
});

test.describe('a book held one page at a time', () => {
  test.use({ viewport: { width: 600, height: 799 } });
  const board = '.leaf.r .board';
  const toBoard = '.leaf.l .only1[data-side="r"]';

  test('a figure’s slip comes into view, and whose turn it is stands on both pages', async ({
    page,
  }) => {
    await openBook(page);
    await tab(page, 'story');
    await tool(page, 'fight');
    await press(page, '[data-act="g-war"]');
    await expect(slip(page)).toBeInViewport();
    await press(page, toBoard);
    await expect(page.locator(board)).toBeInViewport();
    await expect(slip(page)).toBeHidden();
    await figure(page, 'hostile').click();
    await expect(page.locator('.leaf.l h2')).toBeInViewport();
    await expect(slip(page).locator('.slip-stats')).toBeInViewport();
    // A press in the slip: the page stays, with the step at its head.
    await slip(page).locator('[data-act="fight-conditions"]').click();
    await expect(slip(page).locator('h3')).toHaveText('Состояние');
    await expect(slip(page).locator('h3')).toBeInViewport();
    // The next turn is given from either page, and both say whose it is.
    await next(page);
    await expect(page.locator('.leaf.l h2')).toContainText('Ходит');
    await expect(page.locator('.leaf.l h2')).toBeInViewport();
    await press(page, toBoard);
    await expect(acting(page)).toBeInViewport();
    await expect(page.locator(board)).toBeInViewport();
  });

  test('what is pressed on the board’s page answers in view', async ({ page }) => {
    await openBook(page);
    await tab(page, 'story');
    await tool(page, 'fight');
    await press(page, '[data-act="g-war"]');
    const deeds = [
      `${board} .token.side-hostile`,
      ...['fight-area', 'fight-join-open', 'fight-end-ask', 'fight-notes', 'fight-log'].map(
        (act) => `.leaf.r [data-act="${act}"]`,
      ),
    ];
    for (const deed of deeds) {
      await press(page, toBoard);
      await press(page, deed);
      await expect(slip(page), deed).toBeInViewport();
    }
    // A turn that waits for damage says so where the turn was given.
    await press(page, toBoard);
    await figure(page, 'party').click();
    await slip(page).locator('[data-act="fight-hero-damage"]').click();
    await type(page, '4');
    await press(page, toBoard);
    await seen(page, '[data-act="fight-next"]').click();
    await expect(slip(page).locator('.is-owed')).toBeInViewport();
  });
});
