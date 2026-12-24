import { expect, test, type Page } from '@playwright/test';

import { fight, heroCode, openBook, phoneAt, press } from './the-book.ts';
import { waitForLinkedPhone } from './linked-phone.ts';
import { landed, leaf } from './phone-sheet.ts';

/**
 * The fight's turn reaches the players' phones over the relay (ADR 0095) — who acts and the round,
 * «Вы следующий» for the hero right after, «Ваш ход!» for the hero whose turn it is — and leaves them
 * when the fight ends. A finger that is down when the line comes still presses what it was on.
 */
/** The order of turns in the book: who acts now, and who is after. */
async function turnOf(page: Page, name: string): Promise<'yours' | 'next' | 'other'> {
  const labels = await page
    .locator('.bk .tents button')
    .evaluateAll((tents) => tents.map((tent) => tent.getAttribute('aria-label') ?? ''));
  const at = labels.findIndex((label) => label.endsWith(', ходит'));
  expect(at).toBeGreaterThanOrEqual(0);
  if (labels[at]?.startsWith(name)) return 'yours';
  return labels[(at + 1) % labels.length]?.startsWith(name) ? 'next' : 'other';
}

async function endFight(page: Page): Promise<void> {
  await press(page, '[data-act="fight-end-ask"]');
  await press(page, '[data-act="fight-end"]');
}

test('a hero’s phone says whose turn it is, and when it is the hero’s own', async ({
  page,
  browser,
}) => {
  const errors = await openBook(page);
  const code = await heroCode(page);
  const name = await page.locator('.leaf.r .hero-page h2').innerText();
  const phone = await phoneAt(browser, code);
  await waitForLinkedPhone(phone);
  const line = phone.locator('.turn-line');
  await expect(line).toBeHidden();

  await fight(page);

  // The fight goes on: the line names who acts and the round; no number of the fight is on it.
  await expect(line).toBeVisible({ timeout: 10_000 });
  await expect(line.locator('.turn-round')).toHaveText('Раунд 1');
  await expect(line).not.toContainText(/КД|хит/i);

  // Turn by turn until it is this hero's: the turn before says «Вы следующий», then «Ваш ход!».
  const words: string[] = [];
  for (let step = 0; step < 8; step += 1) {
    const word = await turnOf(page, name);
    await expect(line).toHaveAttribute('data-turn', word, { timeout: 10_000 });
    words.push(word);
    if (word === 'yours') break;
    const now = page.locator('.bk .tents .now');
    const was = (await now.getAttribute('data-k')) ?? '';
    await press(page, '[data-act="fight-next"]');
    await expect(now).not.toHaveAttribute('data-k', was);
  }
  expect(words.at(-1)).toBe('yours');
  await expect(line.locator('b')).toHaveText('Ваш ход!');
  if (words.length > 1) expect(words.at(-2)).toBe('next');

  // The fight ends: the line leaves the phone.
  await endFight(page);
  await expect(line).toBeHidden({ timeout: 10_000 });
  expect(errors).toEqual([]);
  await phone.context().close();
});

/** A fight begun on a phone whose sheet lies open at a button, with a finger already on it. */
async function fingerDown(page: Page, phone: Page, selector: string) {
  await waitForLinkedPhone(phone);
  // The book's first word to the sheet (the level it leads) is in: the sheet is drawn as it stays.
  await leaf(phone, 'diary');
  await expect(phone.locator('.player-level')).toContainText('ведёт мастер', {
    timeout: 10_000,
  });
  await leaf(phone, 'deeds');
  await expect(phone.locator('.turn-line')).toBeHidden();
  const button = phone.locator(selector).first();
  await button.scrollIntoViewIfNeeded();
  const at = await button.boundingBox();
  if (!at) throw new Error(`${selector} was not drawn`);
  await phone.mouse.move(at.x + at.width / 2, at.y + at.height / 2);
  await phone.mouse.down();
  await fight(page);
  await expect(phone.locator('.turn-line')).toBeVisible({ timeout: 10_000 });
  return { button, at };
}

test('a press that is down when the turn’s line comes still lands on its button', async ({
  page,
  browser,
}) => {
  await openBook(page);
  const phone = await phoneAt(browser, await heroCode(page));
  // Even dice in the book: Tess is the quickest, so the fight does not begin with this hero's turn
  // (that one opens the board on the phone by itself).
  await page.evaluate(() => {
    const real = crypto.getRandomValues.bind(crypto);
    Object.defineProperty(crypto, 'getRandomValues', {
      configurable: true,
      value: (array: Uint32Array<ArrayBuffer>) =>
        array instanceof Uint32Array ? array.fill(9) : real(array),
    });
  });
  const { button, at } = await fingerDown(page, phone, '.stats [data-p="roll"]');
  // The line is there and the button is still under the finger: the press throws the check.
  const after = await button.boundingBox();
  expect(Math.abs((after?.y ?? 0) - at.y)).toBeLessThanOrEqual(1);
  await phone.mouse.up();
  await expect(phone.locator('.throw')).toHaveAttribute('aria-label', 'Бросок: Сила');
  await landed(phone);

  // Further down the sheet the line leaves with the fight, and the sheet stays there too.
  await phone.locator('.sheet').evaluate((sheet) => {
    sheet.scrollTop = 400;
  });
  const features = phone.locator('.panel.features');
  const down = (await features.boundingBox())?.y ?? 0;
  await endFight(page);
  await expect(phone.locator('.turn-line')).toBeHidden({ timeout: 10_000 });
  // A scroll is set in whole points: two lines that left leave a point of difference at most each.
  expect(Math.abs(((await features.boundingBox())?.y ?? 0) - down)).toBeLessThanOrEqual(2);
  await phone.context().close();
});
