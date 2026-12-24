import { expect, test } from '@playwright/test';

import { heroWithPhone, openHero, sheetPage } from './hero-phone.ts';
import { heroCode, openBook, phoneAt } from './the-book.ts';

/**
 * Players' rolls on the table (ADR 0077): the master's book puts its room into a hero's code; a
 * phone (another browser, no shared storage) opens the code, rolls, and the throw lands on the TV
 * with the hero's name. With «На стол» off the roll stays on the phone.
 */
test('a player’s roll from the phone lands on the table with the hero’s name', async ({
  page,
  context,
  browser,
}) => {
  test.slow();
  const tv = await context.newPage();
  await tv.setViewportSize({ width: 1280, height: 720 });
  await tv.goto('/#tv-lighthouse');
  await expect(tv.locator('.tv-words h1')).toHaveText('Маяк Между Ветрами');

  const errors = await openBook(page);
  await openHero(page, 'finn');
  expect(await heroCode(page)).toMatch(/~[A-Za-z0-9_-]{22}$/);
  const phone = await heroWithPhone(page, browser);
  await expect(phone.locator('.p-name h1')).toHaveText('Финн Меднолист');
  await sheetPage(phone, 'diary');
  const toTv = phone.getByRole('button', { name: 'На стол' });
  await expect(toTv).toHaveAttribute('aria-pressed', 'true');

  await sheetPage(phone, 'skills');
  const total = phone.locator('.throw.is-done [data-roll-result]');
  const onTv = tv.locator('.tv-words .slip.num');
  await phone.getByRole('button', { name: /^Атлетика/ }).click();
  // The TV puts its result away by itself: watched while the phone's dice still fall, and read in one
  // look, or a busy machine finds it gone between two.
  const said = { total: '', words: '' };
  await expect
    .poll(
      async () => {
        const [slip] = await onTv.evaluateAll((slips) =>
          slips.map((x) => ({
            total: x.querySelector('h2')?.textContent ?? '',
            words: x.querySelector('p')?.textContent ?? '',
          })),
        );
        if (slip) Object.assign(said, slip);
        return said.total;
      },
      { timeout: 25_000, intervals: [100] },
    )
    .toMatch(/^-?\d+$/);
  expect(said.words).toBe('Финн Меднолист: Атлетика');
  await expect(phone.locator('.last-roll b')).toHaveText(said.total, { timeout: 15_000 });
  await expect(phone.locator('.tv-heard')).toBeEmpty();

  // A secret roll: «На стол» off, the table stays quiet.
  await expect(onTv).toHaveCount(0, { timeout: 15_000 });
  await expect(phone.locator('.throw')).toHaveCount(0, { timeout: 8_000 });
  await sheetPage(phone, 'diary');
  await toTv.click();
  await expect(toTv).toHaveAttribute('aria-pressed', 'false');
  const posted: string[] = [];
  phone.on('request', (req) => {
    if (req.method() === 'POST' && new URL(req.url()).pathname.endsWith('/rolls'))
      posted.push(req.url());
  });
  await sheetPage(phone, 'skills');
  await phone.getByRole('button', { name: /^Скрытность/ }).click();
  await expect(total).toHaveText(/^-?\d+$/, { timeout: 20_000 });
  await expect(phone.locator('.tv-heard')).toHaveText('Броски только на этом телефоне');
  // The sheet comes back, and nothing of the throw was ever sent.
  await expect(phone.locator('.last-roll')).toContainText('Скрытность', { timeout: 15_000 });
  expect(posted).toEqual([]);
  await expect(onTv).toHaveCount(0);
  await phone.context().close();
  expect(errors).toEqual([]);
});

test('with the book closed the phone says to say the number aloud', async ({ browser, page }) => {
  await openBook(page);
  await openHero(page, 'finn');
  const code = await heroCode(page);
  await page.close();
  const phone = await phoneAt(browser, code);
  await expect(phone.locator('.p-seat')).toHaveText('мастер ещё не за столом', {
    timeout: 10_000,
  });
  await sheetPage(phone, 'skills');
  await phone.getByRole('button', { name: /^Атлетика/ }).click();
  await expect(phone.locator('.tv-heard')).toHaveText(/закрыта: называйте результаты вслух/, {
    timeout: 10_000,
  });
  await phone.context().close();
});
