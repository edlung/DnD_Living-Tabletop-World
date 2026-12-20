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
