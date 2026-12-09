import { expect, test, type Page } from '@playwright/test';

import { waitForLinkedPhone } from './linked-phone.ts';

/**
 * The playtest of 2026-12-09, findings 12, 19 and 25: the fight's summary counts what came off hit
 * points, a typed damage can be given to the hero who dealt it, opponents stand first among the
 * targets, a move past the speed is said, and a hero's page shows the hit points the phone has.
 */
async function startFight(page: Page): Promise<void> {
  await page.locator('.bookmark[data-part="fights"]').click();
  await page.getByRole('button', { name: 'Начать бой' }).first().click();
  await expect(page.locator('.spread.is-sheet .fsheet')).toBeVisible();
  await page
    .locator('.pip [data-act="pip-close"]')
    .click({ timeout: 2000 })
    .catch(() => null);
}

async function type(page: Page, number: string): Promise<void> {
  for (const key of number) await page.locator(`.keypad [data-key="${key}"]`).click();
  await page.locator('.keypad [data-key="ok"]').click();
}

test('a typed damage goes to opponents first and to the hero who dealt it', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/#dm-lighthouse');
  await startFight(page);
  const heroes = page.locator('.faces li.side-party .face');
  const first = ((await heroes.nth(0).getAttribute('aria-label')) ?? '').split(',')[0] ?? '';
  const second = ((await heroes.nth(1).getAttribute('aria-label')) ?? '').split(',')[0] ?? '';
  await heroes.nth(0).click();
  await page.getByRole('button', { name: 'Урон: ввести число' }).click();
  await type(page, '6');
  const slip = page.locator('.slip');
  await expect(slip.locator('h3')).toHaveText('Урон 6: по кому?');
  // Opponents first; the hero's own side stands under «Свои».
  const lists = slip.locator('.target-list');
  await expect(lists.first().locator('.target-btn.side-party')).toHaveCount(0);
  await expect(lists.first().locator('.target-btn.side-hostile').first()).toBeVisible();
  await expect(slip.locator('.target-own')).toHaveText('Свои');
  await expect(slip.locator('.target-list.is-own .target-btn.side-hostile')).toHaveCount(0);
  // The number was another hero's: one press, and the slip is that hero's.
  const chips = slip.locator('.by-row .by-chip');
  await expect(chips.first()).toHaveAttribute('aria-pressed', 'true');
  await chips.nth(1).click();
  await expect(slip.locator('.slip-head .eyebrow')).toHaveText(second);
  await expect(slip.locator('.by-row .by-chip').nth(1)).toHaveAttribute('aria-pressed', 'true');
  await slip.locator('.target-btn.side-hostile').first().click();

  await page.locator('[data-act="fight-end-ask"]').click();
  await page.locator('[data-act="fight-end"]').click();
  const rows = page.locator('.fsheet.is-summary .summary-table tbody tr');
  await expect(rows.filter({ hasText: second }).locator('td').nth(1)).toHaveText('6');
  await expect(rows.filter({ hasText: first }).locator('td').nth(1)).toHaveText('0');
});

test('the acting figure dropped past its speed is said on the slip', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/#dm-lighthouse');
  await startFight(page);
  const id = (await page.locator('.faces li.is-turn .face').getAttribute('data-id')) ?? '';
  const token = page.locator(`.fsheet .board [data-token="${id}"]`);
  const board = await page.locator('.fsheet .board').boundingBox();
  const from = await token.boundingBox();
  if (!board || !from) throw new Error('no board');
  const start = { x: from.x + from.width / 2, y: from.y + from.height / 2 };
  // To the far side of the map: farther than any walking speed.
  const farX = start.x < board.x + board.width / 2 ? board.x + board.width - 12 : board.x + 12;
  await page.mouse.move(start.x, start.y);
  await page.mouse.down();
  await page.mouse.move((start.x + farX) / 2, start.y, { steps: 4 });
  await page.mouse.move(farX, start.y, { steps: 4 });
  await page.mouse.up();
  const notice = page.locator('.slip .slip-notice');
  await expect(notice).toContainText('при скорости');
  await expect(notice).toContainText('«Отменить» вернёт фигуру');
  await page.locator('[data-act="fight-undo"]').click();
  await expect(notice).toContainText('Отменено');
});

test('a far move while a target is being chosen leaves the list in hand', async ({ page }) => {
  await page.goto('/#dm-lighthouse');
  await startFight(page);
  const turn = page.locator('.faces li.is-turn .face');
  const id = (await turn.getAttribute('data-id')) ?? '';
  await turn.click();
  await page.locator('.slip [data-act="fight-attack"]').first().click();
  await expect(page.locator('.target-list .target-btn').first()).toBeVisible();
  const token = page.locator(`.fsheet .board [data-token="${id}"]`);
  const board = await page.locator('.fsheet .board').boundingBox();
  const from = await token.boundingBox();
  if (!board || !from) throw new Error('no board');
  const start = { x: from.x + from.width / 2, y: from.y + from.height / 2 };
  const farX = start.x < board.x + board.width / 2 ? board.x + board.width - 12 : board.x + 12;
  await page.mouse.move(start.x, start.y);
  await page.mouse.down();
  await page.mouse.move((start.x + farX) / 2, start.y, { steps: 4 });
  await page.mouse.move(farX, start.y, { steps: 4 });
  await page.mouse.up();
  // The word is said, and the targets are still there to press.
  await expect(page.locator('.slip .slip-notice')).toContainText('при скорости');
  await expect(page.locator('.target-list .target-btn').first()).toBeVisible();
});

test('the summary counts what the phone took, and the hero’s page shows its hit points', async ({
  page,
  browser,
}) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/#dm-lighthouse');
  await page.locator('.bookmark[data-part="heroes"]').click();
  const link = (await page.locator('.hero-page svg.qr').first().getAttribute('data-link')) ?? '';
  const name = (await page.locator('.hero-page h3').first().textContent()) ?? '';
  const phoneContext = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const phone = await phoneContext.newPage();
  await phone.goto(`/${link.slice(link.indexOf('#'))}`);
  await waitForLinkedPhone(phone);
  const max = Number(await phone.locator('.hp-now').textContent());

  await startFight(page);
  await page.locator(`.faces .face[aria-label^="${name}"]`).click();
  await expect(page.locator('.slip-hp.is-phone')).toContainText('с телефона', { timeout: 10_000 });
  for (const amount of ['7', '5']) {
    await page.locator('[data-act="fight-keypad"][data-purpose="damage"]').click();
    await type(page, amount);
  }
  // The player takes the first number and lets the second lie.
  const notice = phone.locator('.hurt-notice');
  await notice.getByRole('button', { name: 'Принять −7' }).click();
  await expect(page.locator('.slip-hp.is-phone b').first()).toContainText(String(max - 7), {
    timeout: 10_000,
  });
  await page.locator('[data-act="fight-end-ask"]').click();
  await page.locator('[data-act="fight-end"]').click();
  const row = page.locator('.fsheet.is-summary .summary-table tbody tr').filter({ hasText: name });
  await expect(row.locator('td').nth(2)).toContainText('7');
  await expect(row.locator('.summary-said')).toHaveText('объявлено 12');
  await expect(page.locator('.fsheet.is-summary .summary-lead')).toContainText('Никто не пал');

  // The hero's page: the hit points of the copy the phone sent, not the sheet's maximum alone.
  await page.getByRole('button', { name: 'Закрыть итог' }).click();
  await page.locator('.bookmark[data-part="heroes"]').click();
  await expect(page.locator('.hero-page .hero-hp b').first()).toHaveText(
    `${String(max - 7)} / ${String(max)}`,
    { timeout: 15_000 },
  );
  await phoneContext.close();
});
