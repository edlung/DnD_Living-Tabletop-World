import { expect, type BrowserContext, type Locator, type Page } from '@playwright/test';

import { fight, heroCode, openBook, press, seen, tab } from './the-book.ts';

/** What a master's hand does in a fight, for the journeys of the fight: the turns, numbers, blows. */

/**
 * For the journeys that keep a TV beside the book and read its words: the table is drawn when it
 * changes and pages do not turn, so a machine without a graphics card keeps up with the fight.
 */
export const calm = { contextOptions: { reducedMotion: 'reduce' } } as const;

/** Opens the book and lays out the first fight of its chapter; answers what the page threw. */
export async function startFight(page: Page, id = 'lighthouse'): Promise<string[]> {
  const errors = await openBook(page, id);
  await fight(page);
  return errors;
}

/** The table on a TV beside the book. */
export async function tvWindow(context: BrowserContext, id = 'lighthouse'): Promise<Page> {
  const tv = await context.newPage();
  await tv.setViewportSize({ width: 800, height: 450 });
  await tv.goto(`/#tv-${id}`);
  await expect(tv.locator('.tv-words')).toBeAttached();
  return tv;
}

/** Everyone in the order of turns, under the board. */
export const turns = (page: Page): Locator => page.locator('.bk .tents li');
export const figure = (page: Page, side: 'party' | 'hostile', n = 0): Locator =>
  page.locator(`.bk .tents li.side-${side} button`).nth(n);
/** A figure by the beginning of its name. */
export const named = (page: Page, name: string): Locator =>
  page.locator(`.bk .tents button[aria-label^="${name}"]`);
export const acting = (page: Page): Locator => page.locator('.bk .tents li.now button');
export const nameOf = async (who: Locator): Promise<string> =>
  ((await who.getAttribute('aria-label')) ?? '').split(',')[0] ?? '';

export const slip = (page: Page): Locator => page.locator('.leaf.l .slip');
export const hitPoints = (page: Page): Locator => slip(page).locator('.slip-hp b');
/** The hit points on the open slip as a number. */
export const hpOf = async (page: Page): Promise<number> =>
  Number((await hitPoints(page).innerText()).split('/')[0]);

/** A number on the slip's keys. */
export async function type(page: Page, number: string): Promise<void> {
  for (const key of number) await page.locator(`.keypad [data-key="${key}"]`).click();
  await page.locator('.keypad [data-key="ok"]').click();
}
/** One of the slip's numbers: damage, heal, temp, attack, hit, init. */
export async function typed(page: Page, purpose: string, number: string): Promise<void> {
  await slip(page).locator(`[data-act="fight-keypad"][data-purpose="${purpose}"]`).click();
  await type(page, number);
}

/** The round the page speaks of. */
export const round = async (page: Page): Promise<number> =>
  Number(/Раунд (\d+)/.exec(await page.locator('.leaf.l .tool p').first().innerText())?.[1]);

/** The next turn, once the page shows it is another's. */
export async function next(page: Page): Promise<void> {
  const was = await acting(page).getAttribute('data-id');
  await press(page, '[data-act="fight-next"]');
  await expect(acting(page)).not.toHaveAttribute('data-id', was ?? '');
}

/** The master's own dice close by themselves; a test does not wait for them. */
export async function closeThrow(page: Page): Promise<void> {
  const close = page.getByRole('button', { name: 'Закрыть результат' });
  if (await close.isVisible().catch(() => false))
    await close.click({ timeout: 2000 }).catch(() => null);
  await expect(page.locator('.throw')).toHaveCount(0, { timeout: 15_000 });
}

/** A blow the book throws itself, at a figure of the list, near enough or not. */
export async function strike(page: Page, target: Locator): Promise<void> {
  await target.click();
  const anyway = slip(page).locator('[data-act="fight-target-anyway"]');
  if (await anyway.isVisible()) await anyway.click();
  await closeThrow(page);
  await expect(slip(page).locator('.verdict b')).toHaveText(
    /Попадание|Промах|Критическое попадание/,
  );
}

/** The fight is over: its table of who dealt and took what. */
export async function endFight(page: Page): Promise<Locator> {
  await press(page, '[data-act="fight-end-ask"]');
  await press(page, '[data-act="fight-end"]');
  await expect(page.locator('.sum-table')).toBeVisible();
  return page.locator('.sum-table tbody tr');
}

/** Drags a figure of the board by a hand, to a point of the screen. */
export async function drag(page: Page, token: Locator, to: { x: number; y: number }) {
  await token.scrollIntoViewIfNeeded();
  const from = await token.boundingBox();
  if (!from) throw new Error('The figure is not on the board');
  await page.mouse.move(from.x + from.width / 2, from.y + from.height / 2);
  await page.mouse.down();
  await page.mouse.move(to.x, to.y, { steps: 16 });
  await expect(token).toHaveClass(/is-dragging/);
  await page.mouse.up();
}

/** The address in a hero's code, for a hero of the party by the beginning of the name. */
export async function codeOf(page: Page, name: string): Promise<string> {
  await tab(page, 'heroes');
  await press(page, `.leaf.l [data-act="g-hero"]:has-text("${name}")`);
  await expect(page.locator('.leaf.r .hero-page h2')).toContainText(name);
  return heroCode(page);
}

/** On the phone: damage, healing or temporary hit points typed under the vial. */
export async function phoneHp(
  phone: Page,
  kind: 'damage' | 'heal' | 'temp',
  amount: number,
): Promise<void> {
  await phone.locator('.hp-open').click();
  const sheet = phone.getByRole('dialog', { name: 'Хиты' });
  for (const key of String(amount)) await sheet.locator(`[data-key="${key}"]`).click();
  await sheet.locator(`[data-p="hp-apply"][data-kind="${kind}"]`).click();
  await expect(sheet).toHaveCount(0);
}

/** On the phone: the page of deeds, where the arms are; a turn that begins opens the board's. */
export async function deeds(phone: Page): Promise<void> {
  await expect(phone.locator('.p-tabs [data-page="field"]')).toBeVisible({ timeout: 15_000 });
  await seen(phone, '.p-tabs [data-page="deeds"]').click();
  await expect(phone.locator('.weapon').first()).toBeVisible();
}
