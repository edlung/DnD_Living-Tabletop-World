import { expect, test, type Page } from '@playwright/test';

import {
  acting,
  codeOf,
  drag,
  endFight,
  figure,
  named,
  nameOf,
  slip,
  startFight,
  type,
  typed,
} from './fight-hand.ts';
import { waitForLinkedPhone } from './linked-phone.ts';
import { fight, openBook, phoneAt, press, seen, tab } from './the-book.ts';

/**
 * The playtest of 2026-12-09, findings 12, 19 and 25: the fight's table of blows counts what came
 * off hit points, a typed damage can be given to the hero who dealt it, opponents stand first among
 * the targets, a move past the speed is said, and a hero's page shows the hit points the phone has.
 */
/** The acting figure led to the far side of the map: farther than any walking speed. */
async function farAway(page: Page): Promise<void> {
  const id = (await acting(page).getAttribute('data-id')) ?? '';
  const token = page.locator(`.board [data-token="${id}"]`);
  const [board, from] = [await page.locator('.board').boundingBox(), await token.boundingBox()];
  if (!board || !from) throw new Error('no board');
  const y = from.y + from.height / 2;
  const left = from.x + from.width / 2 < board.x + board.width / 2;
  await drag(page, token, { x: left ? board.x + board.width - 12 : board.x + 12, y });
}

test('a typed damage goes to opponents first and to the hero who dealt it', async ({ page }) => {
  await startFight(page);
  const first = await nameOf(figure(page, 'party', 0));
  const second = await nameOf(figure(page, 'party', 1));
  await figure(page, 'party', 0).click();
  await slip(page).locator('[data-act="fight-hero-damage"]').click();
  await type(page, '6');
  await expect(slip(page).locator('h3')).toHaveText('Урон 6: по кому?');
  // Opponents first; the hero's own side stands under «Свои».
  const lists = slip(page).locator('.target-list');
  await expect(lists.first().locator('.target-btn.side-party')).toHaveCount(0);
  await expect(lists.first().locator('.target-btn.side-hostile').first()).toBeVisible();
  await expect(slip(page).locator('.target-own')).toHaveText('Свои');
  await expect(slip(page).locator('.target-list.is-own .target-btn.side-hostile')).toHaveCount(0);
  // The number was another hero's: one press, and the slip is that hero's.
  const chips = slip(page).locator('.by-row .by-chip');
  await expect(chips.first()).toHaveAttribute('aria-pressed', 'true');
  await chips.nth(1).click();
  await expect(slip(page).locator('.slip-head .eyebrow')).toHaveText(second);
  await expect(chips.nth(1)).toHaveAttribute('aria-pressed', 'true');
  await slip(page).locator('.target-btn.side-hostile').first().click();

  const rows = await endFight(page);
  await expect(rows.filter({ hasText: second }).locator('td').nth(1)).toHaveText('6');
  await expect(rows.filter({ hasText: first }).locator('td').nth(1)).toHaveText('0');
});

test('the acting figure dropped past its speed is said on the slip', async ({ page }) => {
  await startFight(page);
  await farAway(page);
  const notice = page.locator('.leaf.l .slip-notice');
  await expect(notice).toContainText('при скорости');
  await expect(notice).toContainText('«Шаг назад» вернёт фигуру');
  await press(page, '[data-act="fight-undo"]');
  await expect(notice).toContainText('Отменено');
});

test('a far move while a target is being chosen leaves the list in hand', async ({ page }) => {
  await startFight(page);
  await acting(page).click();
  await slip(page).locator('[data-act="fight-attack"]').first().click();
  await expect(slip(page).locator('.target-list .target-btn').first()).toBeVisible();
  await farAway(page);
  // The word is said, and the targets are still there to press.
  await expect(page.locator('.leaf.l .slip-notice')).toContainText('при скорости');
  await expect(slip(page).locator('.target-list .target-btn').first()).toBeVisible();
});

/** The master names two numbers for a hero with a phone; the player takes the first of them. */
async function twoNumbers(book: Page, phone: Page, name: string): Promise<number> {
  await waitForLinkedPhone(phone);
  const max = Number(await phone.locator('.hp-now').textContent());
  await fight(book);
  await named(book, name).click();
  await expect(slip(book).locator('.slip-hp.is-phone')).toContainText('с телефона', {
    timeout: 10_000,
  });
  await typed(book, 'damage', '7');
  await typed(book, 'damage', '5');
  await phone.locator('.hurt-notice').getByRole('button', { name: 'Принять −7' }).click();
  await expect(slip(book).locator('.slip-hp.is-phone b')).toContainText(String(max - 7), {
    timeout: 10_000,
  });
  return max;
}

test('the table of blows counts what the phone took, and the hero’s page shows its hit points', async ({
  page,
  browser,
}) => {
  await openBook(page);
  const phone = await phoneAt(browser, await codeOf(page, 'Финн'));
  const name = 'Финн';
  const max = await twoNumbers(page, phone, name);
  const row = (await endFight(page)).filter({ hasText: name });
  await expect(row.locator('td').nth(2)).toHaveText(/^\s*7\b/);
  // What the hero walks away with, and nothing about a fall.
  await expect(row.locator('td').nth(3)).toHaveText(`${String(max - 7)} / ${String(max)}`);
  await expect(row.locator('td').nth(4)).toHaveText('');

  // The heroes' page: the hit points of the copy the phone sent, not the sheet's maximum alone.
  await press(page, '[data-act="fight-close"]');
  await tab(page, 'heroes');
  await expect(
    seen(page, '.leaf.l [data-act="g-hero"]').filter({ hasText: name }).locator('strong b'),
  ).toHaveText(`${String(max - 7)} / ${String(max)}`, { timeout: 15_000 });
  await phone.context().close();
});

test('the table of blows says what was named to a phone, and that nobody fell', async ({
  page,
  browser,
}) => {
  await openBook(page);
  const phone = await phoneAt(browser, await codeOf(page, 'Финн'));
  await twoNumbers(page, phone, 'Финн');
  const row = (await endFight(page)).filter({ hasText: 'Финн' });
  await expect(row.locator('td').nth(2)).toContainText('объявлено 12');
  await expect(page.locator('.leaf.l .card')).toContainText('Никто не пал');
  await phone.context().close();
});
