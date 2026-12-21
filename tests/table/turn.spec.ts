import { expect, test } from '@playwright/test';

import { waitForLinkedPhone } from './linked-phone.ts';

/**
 * Offline Stage 1550 (ADR 0095): the fight's turn reaches the players' phones over the relay — who
 * acts and the round, «Вы следующий» for the hero right after, «Ваш ход!» for the hero whose turn
 * it is — and leaves them when the fight ends.
 */
test('a hero’s phone says whose turn it is, and when it is the hero’s own', async ({
  page,
  browser,
}) => {
  await page.goto('/#dm-lighthouse');
  await page.locator('.bookmark[data-part="heroes"]').click();
  const link = (await page.locator('.hero-page svg.qr').first().getAttribute('data-link')) ?? '';
  const name = (await page.locator('.hero-page h3').first().textContent()) ?? '';

  const phoneContext = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const phone = await phoneContext.newPage();
  await phone.goto(`/${link.slice(link.indexOf('#'))}`);
  await waitForLinkedPhone(phone);
  const line = phone.locator('.turn-line');
  await expect(line).toBeHidden();

  await page.locator('.bookmark[data-part="fights"]').click();
  await page.getByRole('button', { name: 'Начать бой' }).first().click();
  await page
    .locator('.pip [data-act="pip-close"]')
    .click({ timeout: 2000 })
    .catch(() => null);

  // The fight goes on: the line names who acts and the round; no number of the fight is on it.
  await expect(line).toBeVisible({ timeout: 10_000 });
  await expect(line.locator('.turn-round')).toHaveText('Раунд 1');
  await expect(line).not.toContainText(/КД|хит/i);

  // Turn by turn until it is this hero's: the turn before says «Вы следующий», then «Ваш ход!».
  const words: string[] = [];
  for (let step = 0; step < 8; step += 1) {
    const labels = await page
      .locator('.faces .face')
      .evaluateAll((faces) => faces.map((face) => face.getAttribute('aria-label') ?? ''));
    const at = labels.findIndex((label) => label.endsWith(', ходит'));
    const mine = labels[at]?.startsWith(name) ?? false;
    const after = labels[(at + 1) % labels.length]?.startsWith(name) ?? false;
    const word = mine ? 'yours' : after ? 'next' : 'other';
    await expect(line).toHaveAttribute('data-turn', word, { timeout: 10_000 });
    words.push(word);
    if (mine) break;
    await page.getByRole('button', { name: 'Следующий ход' }).click();
  }
  expect(words.at(-1)).toBe('yours');
  await expect(line.locator('b')).toHaveText('Ваш ход!');
  if (words.length > 1) expect(words.at(-2)).toBe('next');

  // The fight ends: the line leaves the phone.
  await page.getByRole('button', { name: 'Закончить бой' }).click();
  await page.locator('[data-act="fight-end"]').click();
  await expect(line).toBeHidden({ timeout: 10_000 });
  await phoneContext.close();
});

/**
 * 2026-12-21: the turn's line comes into the card's head, and the head stands in the page's flow.
 * The card used to go down with it: a press whose finger was down when the line came was up on
 * another place, and the press was lost (`player/card-steady.ts`). The card stays where it is.
 */
test('a press that is down when the turn’s line comes still lands on its button', async ({
  page,
  browser,
}) => {
  await page.goto('/#dm-lighthouse');
  await page.locator('.bookmark[data-part="heroes"]').click();
  const link = (await page.locator('.hero-page svg.qr').first().getAttribute('data-link')) ?? '';

  const phoneContext = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const phone = await phoneContext.newPage();
  await phone.goto(`/${link.slice(link.indexOf('#'))}`);
  await waitForLinkedPhone(phone);
  // The book's first word to the card (the level it leads) is in: the card is drawn as it stays.
  await expect(phone.locator('.level-led')).toBeVisible({ timeout: 10_000 });
  const line = phone.locator('.turn-line');
  await expect(line).toBeHidden();
  const hp = Number(await phone.locator('.hp-now').textContent());
  const minus = phone.getByRole('button', { name: 'Минус хит' });
  const at = await minus.boundingBox();
  if (!at) throw new Error('«Минус хит» was not drawn');

  // The finger goes down on «−», and while it is down the fight starts in the DM's book.
  await phone.mouse.move(at.x + at.width / 2, at.y + at.height / 2);
  await phone.mouse.down();
  await page.locator('.bookmark[data-part="fights"]').click();
  await page.getByRole('button', { name: 'Начать бой' }).first().click();
  await expect(line).toBeVisible({ timeout: 10_000 });

  // The line is there and the button is still under the finger: the press takes one hit point.
  const after = await minus.boundingBox();
  expect(Math.abs((after?.y ?? 0) - at.y)).toBeLessThanOrEqual(1);
  await phone.mouse.up();
  await expect(phone.locator('.hp-now')).toHaveText(String(hp - 1));

  // Further down the card the line leaves with the fight, and the card stays there too (a browser
  // that anchors the scroll by itself is not helped a second time).
  await phone.evaluate(() => {
    window.scrollTo(0, 400);
  });
  const attacks = phone.locator('.panel.attacks');
  const down = (await attacks.boundingBox())?.y ?? 0;
  await page.getByRole('button', { name: 'Закончить бой' }).click();
  await page.locator('[data-act="fight-end"]').click();
  await expect(line).toBeHidden({ timeout: 10_000 });
  expect(Math.abs(((await attacks.boundingBox())?.y ?? 0) - down)).toBeLessThanOrEqual(1);
  await phoneContext.close();
});
