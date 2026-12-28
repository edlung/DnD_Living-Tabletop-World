import { expect, test } from '@playwright/test';

import { openBook, press, seen, tab, tool } from './the-book.ts';

/**
 * A TV on another device (ADR 0092): the master turns it on and gets the screen's address; another
 * device opens it and follows the book over the relay — a picture, a fight without a number of
 * hit points — until it is turned off.
 */
// Several screens drawn by one machine: with less motion the table draws only what changes.
test.use({ contextOptions: { reducedMotion: 'reduce' } });

test('another device opens the screen’s address and follows the book', async ({
  page,
  browser,
}) => {
  const errors = await openBook(page);
  await tab(page, 'table');
  await page.locator('.leaf.l [data-act="g-far"]').click();
  const slip = page.getByRole('dialog', { name: 'Телевизор на другом устройстве' });
  await expect(slip).toContainText('Сейчас выключено');
  await slip.locator('[data-far="toggle"]').click();
  const address = (await slip.locator('.far-address').innerText()).trim();
  expect(address).toMatch(/#tv-lighthouse~[A-Za-z0-9_-]{22}$/);
  await expect(slip.getByRole('status')).toHaveText('Пока ни один экран не открыл этот адрес.', {
    timeout: 20_000,
  });

  // Another device: its own browser, nothing shared with the master's.
  const other = await browser.newContext({
    viewport: { width: 1280, height: 720 },
    reducedMotion: 'reduce',
  });
  const far = await other.newPage();
  await far.goto(address.slice(address.indexOf('/#')));
  const table = far.locator('.tv[data-view]');
  await expect(table).toBeVisible();
  await expect(slip.getByRole('status')).toHaveText('Экранов на связи: 1.', { timeout: 20_000 });
  await slip.locator('[data-far="close"]').first().click();

  // What the master lays on the table: the screen goes dark, then shows the book's cover again.
  await expect(table).toHaveAttribute('data-view', 'cover', { timeout: 15_000 });
  await page.locator('.leaf.r .words [data-act="cast"]', { hasText: 'Погасить свечи' }).click();
  await expect(table).toHaveAttribute('data-view', 'black', { timeout: 15_000 });
  await page.locator('.plates [data-view*="cover"]').click();
  await expect(table).toHaveAttribute('data-view', 'cover', { timeout: 15_000 });
  await expect(far.locator('.tv-words h1')).toHaveText('Маяк Между Ветрами');
  // The book knows that the table is seen, though no window of this device shows it.
  await tab(page, 'journal');
  await expect(seen(page, '.glance').first()).not.toHaveClass(/is-shut/, { timeout: 20_000 });

  // It keeps nothing of this table, and yet calls everyone as the table does: a name the master gave,
  // and a hero the book does not know (ADR 0122).
  await tab(page, 'heroes');
  await press(page, '.hero-page [data-act="hero-rename"]');
  await page.locator('.name-editor input').fill('Большой Финн');
  await page.locator('.name-editor [data-name="save"]').click();
  await expect(page.locator('.hero-page h2')).toHaveText('Большой Финн');
  await press(page, '[data-act="g-guest"]');
  await page.locator('[data-guest="name"]').fill('Рыжая Соня');
  await press(page, '[data-act="g-guest-keep"]');
  await expect(page.locator('.hero-page h2')).toHaveText('Рыжая Соня');
  await press(page, '.hero-page [data-act="cast"]');
  await expect(far.locator('.tv-words')).toContainText('Рыжая Соня', { timeout: 15_000 });
  await press(page, '.leaf.l [data-act="g-hero"] >> nth=0');
  await press(page, '.hero-page [data-act="cast"]');
  await expect(far.locator('.tv-words')).toContainText('Большой Финн', { timeout: 15_000 });

  // A fight: everyone stands in the order of turns on the far screen, and no hit points are there.
  await tool(page, 'fight');
  await press(page, '[data-act="g-war"]');
  await expect(page.locator('.bk .tents li').first()).toBeVisible();
  const figures = await page.locator('.bk .tents li').count();
  await expect(far.locator('.tents li')).toHaveCount(figures, { timeout: 15_000 });
  await expect(far.locator('.tv')).not.toContainText(/\d+\s*(\/|из)\s*\d+/);
  await expect(far.locator('.tv')).not.toContainText(/хит/i);
  await other.close();

  // Turned off: the book sends nothing more.
  await tab(page, 'table');
  await page.locator('.leaf.l [data-act="g-far"]').click();
  await slip.locator('[data-far="toggle"]').click();
  await expect(slip).toContainText('Сейчас выключено');
  expect(errors).toEqual([]);
});
