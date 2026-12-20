import { expect, test } from '@playwright/test';

import { waitForLinkedPhone } from './linked-phone.ts';

/**
 * Offline Stage 1400 (ADR 0084): a condition the DM puts on a hero in the fight reaches the hero's
 * phone over the relay — marked as the DM's, counted in the card's rolls — and goes when the DM
 * takes it off.
 */
test('the DM’s condition on a hero reaches the hero’s phone and leaves it', async ({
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

  await page.locator('.bookmark[data-part="fights"]').click();
  await page.getByRole('button', { name: 'Начать бой' }).click();
  await page
    .locator('.pip [data-act="pip-close"]')
    .click({ timeout: 2000 })
    .catch(() => null);
  await page.locator(`.faces .face[aria-label^="${name}"]`).click();
  await page.locator('[data-act="fight-conditions"]').click();
  await page.locator('[data-rounds="2"]').click();
  await page.locator('[data-condition="poisoned"]').click();

  const tag = phone.locator('.cond-tag.is-dm');
  await expect(tag).toHaveText('Отравлен · 2 р.', { timeout: 10_000 });
  await expect(phone.locator('.cond-effect')).toContainText('атаки с помехой');
  await phone.locator('.weapon .roll-pill:not(.is-damage)').first().click();
  await expect(phone.locator('.throw-receipt .fine')).toContainText('с помехой');
  await phone.getByRole('button', { name: 'Закрыть результат' }).click();

  // The player cannot take the DM's off; the DM can.
  await phone.locator('.cond-open').click();
  await expect(phone.locator('.card-cond.is-dm')).toBeDisabled();
  await phone.keyboard.press('Escape');
  // The phone's attack waits on the DM's slip for its target: back to the hero first.
  await page.locator('.slip-back').click();
  await page.locator(`.faces .face[aria-label^="${name}"]`).click();
  await page.locator('[data-act="fight-uncondition"][data-condition="poisoned"]').click();
  await expect(tag).toHaveCount(0, { timeout: 10_000 });
  await expect(phone.locator('.cond-none')).toBeVisible();
  await phoneContext.close();
});
