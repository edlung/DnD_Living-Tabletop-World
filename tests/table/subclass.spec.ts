import { expect, test } from '@playwright/test';

import { waitForLinkedPhone } from './linked-phone.ts';

/**
 * Offline Stage 1410 (ADR 0085): the SRD subclass of every hero from the 3rd level — named on the
 * card, its features among the class's, and what it does to the rolls: a Champion's initiative with
 * advantage, a Champion's 19 a critical hit on the phone and in the DM's fight, a Life cleric's
 * Healing Word with Disciple of Life.
 */
test('a Champion’s card: the subclass, its features and initiative with advantage', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/#player-lighthouse-finn');
  await expect(page.locator('.hero-name-plate .eyebrow')).toContainText('· Чемпион');
  const features = page.getByRole('region', { name: 'Умения класса и подкласса' });
  await expect(features.locator('[data-feature="improved-critical"] .feature-from')).toHaveText(
    'Чемпион',
  );
  await expect(features.locator('[data-feature="remarkable-athlete"]')).toBeVisible();
  await page.getByRole('button', { name: /Инициатива/ }).click();
  await expect(page.locator('.throw-receipt .fine')).toContainText('с преимуществом');
  await page.getByRole('button', { name: 'Закрыть результат' }).click();
});

test('a Life cleric’s Healing Word heals 2к4 + Wisdom + 3', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/#player-lighthouse-asya');
  await expect(page.locator('.hero-name-plate .eyebrow')).toContainText('· Домен Жизни');
  await expect(page.locator('[data-feature="preserve-life"]')).toContainText('15 хитов');
  await expect(page.locator('.spell').filter({ hasText: 'Лечащее слово' })).toContainText(
    /Лечение 2к4\+\d+/,
  );
});

test('a Champion’s 19 is a critical hit on the phone and in the DM’s fight', async ({
  page,
  browser,
}) => {
  await page.goto('/#dm-lighthouse');
  await page.locator('.bookmark[data-part="heroes"]').click();
  const pages = page.locator('.hero-page');
  const count = await pages.count();
  let link = '';
  let name = '';
  for (let i = 0; i < count; i += 1) {
    if ((await pages.nth(i).locator('.eyebrow').first().textContent())?.includes('Чемпион')) {
      link = (await pages.nth(i).locator('svg.qr').getAttribute('data-link')) ?? '';
      name = (await pages.nth(i).locator('h3').first().textContent()) ?? '';
      break;
    }
  }
  expect(name).not.toBe('');

  const phoneContext = await browser.newContext({ viewport: { width: 390, height: 844 } });
  // The phone's dice fall as asked: every d20 shows 19 once `forceD20` is on.
  await phoneContext.addInitScript(() => {
    const real = crypto.getRandomValues.bind(crypto);
    const fake = (array: Uint32Array<ArrayBuffer>) => {
      const forced = (window as unknown as { forceD20?: boolean }).forceD20;
      if (forced && array instanceof Uint32Array) return array.fill(18);
      return real(array);
    };
    Object.defineProperty(crypto, 'getRandomValues', { value: fake });
  });
  const phone = await phoneContext.newPage();
  await phone.goto(`/${link.slice(link.indexOf('#'))}`);
  await waitForLinkedPhone(phone);

  await page.locator('.bookmark[data-part="fights"]').click();
  await page.getByRole('button', { name: 'Начать бой' }).click();
  await page
    .locator('.pip [data-act="pip-close"]')
    .click({ timeout: 2000 })
    .catch(() => null);

  await phone.evaluate(() => {
    (window as unknown as { forceD20?: boolean }).forceD20 = true;
  });
  await phone.locator('.weapon .roll-pill:not(.is-damage)').first().click();
  await expect(phone.locator('.throw.is-done [data-roll-result]')).toHaveAttribute(
    'data-crit',
    'yes',
    { timeout: 20_000 },
  );
  await expect(phone.locator('.throw-note')).toContainText('Критическое попадание: 19');
  await phone.evaluate(() => {
    (window as unknown as { forceD20?: boolean }).forceD20 = false;
  });

  // The book heard the attack and waits for its target: a foe.
  const foe = page.locator('.faces li.side-hostile .face');
  await foe.first().click();
  await expect(page.locator('.slip-warn')).toContainText('35 фт');
  await page.getByRole('button', { name: 'Всё равно засчитать бросок' }).click();
  const verdict = page.locator('.verdict');
  await expect(verdict).toHaveClass(/is-critical/, { timeout: 10_000 });
  await expect(verdict).toContainText('19 на к20, Чемпион');
  await phoneContext.close();
});
