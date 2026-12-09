import { expect, test, type Locator } from '@playwright/test';

import { waitForLinkedPhone } from './linked-phone.ts';

/**
 * Players' rolls on the TV (ADR 0077): the DM's book puts its room into a hero's QR code; a phone
 * (another browser, no shared storage) opens the code, rolls, and the throw lands on the TV with the
 * hero's name. With «На ТВ» off the roll stays on the phone.
 */
test('a player’s roll from the phone lands on the TV with the hero’s name', async ({
  page,
  context,
  browser,
}) => {
  const tv = await context.newPage();
  await tv.setViewportSize({ width: 1280, height: 720 });
  await tv.goto('/#tv-lighthouse');
  await expect(tv.locator('.tv .tv-stage > *')).toBeVisible();

  await page.goto('/#dm-lighthouse');
  await page.locator('.bookmark[data-part="heroes"]').click();
  const link = (await page.locator('.hero-page svg.qr').first().getAttribute('data-link')) ?? '';
  expect(link).toMatch(/~[A-Za-z0-9_-]{22}$/);
  const name = (await page.locator('.hero-page h3').first().textContent()) ?? '';

  const phoneContext = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const phone = await phoneContext.newPage();
  await phone.goto(`/${link.slice(link.indexOf('#'))}`);
  await expect(phone.locator('.hero-name-plate h1')).toHaveText(name);
  const toTv = phone.getByRole('button', { name: 'На ТВ' });
  await expect(toTv).toHaveAttribute('aria-pressed', 'true');

  await waitForLinkedPhone(phone);
  const total = phone.locator('.throw.is-done [data-roll-result]');
  const onTv = tv.locator('.throw');
  await phone.getByRole('button', { name: /^Атлетика/ }).click();
  // Observe the TV while the phone animates: the TV puts its result away by itself.
  const readTotal = async (result: Locator) => {
    await expect(result).toHaveText(/^-?\d+$/, { timeout: 25_000 });
    return result.innerText();
  };
  const [phoneValue, tvValue] = await Promise.all([
    readTotal(total),
    readTotal(onTv.locator('[data-roll-result]')),
    expect(onTv.locator('.throw-caption')).toContainText(name),
    expect(onTv.locator('.throw-caption h2')).toHaveText('Атлетика'),
  ]);
  expect(tvValue).toBe(phoneValue);
  await expect(phone.locator('.tv-heard')).toBeHidden();

  // A secret roll: «На ТВ» off, the TV stays quiet.
  await expect(tv.locator('.throw')).toHaveCount(0, { timeout: 15_000 });
  // The card's throw goes by itself (playtest 2026-12-09, finding 1).
  await expect(phone.locator('.throw')).toHaveCount(0, { timeout: 8_000 });
  await toTv.click();
  await expect(toTv).toHaveAttribute('aria-pressed', 'false');
  const posted: string[] = [];
  phone.on('request', (req) => {
    if (req.method() === 'POST' && new URL(req.url()).pathname.endsWith('/rolls'))
      posted.push(req.url());
  });
  await phone.getByRole('button', { name: /^Скрытность/ }).click();
  await expect(phone.locator('.throw.is-done [data-roll-result]')).toHaveText(/^-?\d+$/, {
    timeout: 20_000,
  });
  await expect(phone.locator('.tv-heard')).toHaveText('Броски только на этом телефоне');
  expect(posted).toEqual([]);
  await expect(tv.locator('.throw')).toHaveCount(0);
  await phoneContext.close();
});

test('with the book closed the phone says to say the number aloud', async ({ browser, page }) => {
  await page.goto('/#dm-lighthouse');
  await page.locator('.bookmark[data-part="heroes"]').click();
  const link = (await page.locator('.hero-page svg.qr').first().getAttribute('data-link')) ?? '';
  await page.close();
  const phoneContext = await browser.newContext();
  const phone = await phoneContext.newPage();
  await phone.goto(`/${link.slice(link.indexOf('#'))}`);
  await phone.getByRole('button', { name: /^Атлетика/ }).click();
  await expect(phone.locator('.tv-heard')).toHaveText(/закрыта: называйте результаты вслух/, {
    timeout: 10_000,
  });
  await phoneContext.close();
});
