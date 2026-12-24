import { expect, test } from '@playwright/test';

import { deeds } from './fight-hand.ts';
import { fight, heroCode, openBook, phoneAt } from './the-book.ts';
import { waitForLinkedPhone } from './linked-phone.ts';
import { closeThrow, trade } from './phone-sheet.ts';

/**
 * The SRD subclass of every hero from the 3rd level (ADR 0085): named on the sheet, its features
 * among the class's, and what it does to the rolls — a Champion's initiative with advantage, a
 * Champion's 19 a critical hit on the phone and in the master's fight, a Life cleric's Healing Word
 * with Disciple of Life.
 */
test.describe('on a phone', () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test('a Champion’s sheet: the subclass, its features and initiative with advantage', async ({
    page,
  }) => {
    await page.goto('/#player-lighthouse-finn');
    await expect(trade(page)).toHaveText('Воин, 3 уровень. Чемпион');
    const features = page.getByRole('region', { name: 'Умения класса и подкласса' });
    await expect(features.locator('[data-feature="improved-critical"] .feature-from')).toHaveText(
      'Чемпион',
    );
    await expect(features.locator('[data-feature="remarkable-athlete"]')).toBeVisible();
    await page.getByRole('button', { name: /Инициатива/ }).click();
    await expect(page.locator('.throw-receipt .fine')).toContainText('с преимуществом');
    await closeThrow(page);
  });

  test('a Life cleric’s Healing Word heals 2к4 + Wisdom + 3', async ({ page }) => {
    await page.goto('/#player-lighthouse-asya');
    await expect(trade(page)).toHaveText('Жрец, 3 уровень. Домен Жизни');
    await expect(page.locator('[data-feature="preserve-life"]')).toContainText('15 хитов');
    // Wisdom's 3 and Disciple of Life's 2 + 1 for a slot of the 1st circle.
    await expect(page.locator('.spell').filter({ hasText: 'Лечащее слово' })).toContainText(
      'Лечение 2к4+6',
    );
  });
});

test('a Champion’s 19 is a critical hit on the phone and in the master’s fight', async ({
  page,
  browser,
}) => {
  const errors = await openBook(page);
  // The heroes' page opens at the first of them: Finn, a Champion.
  const code = await heroCode(page);
  await expect(page.locator('.leaf.r .hero-page')).toContainText('Чемпион');
  const phone = await phoneAt(browser, code);
  await waitForLinkedPhone(phone);

  // On the hero's own turn the phone opens the field by itself; the sword is a page away.
  await fight(page);
  await deeds(phone);

  // The phone's dice fall as asked: every d20 shows 19 for this one throw.
  await phone.evaluate(() => {
    const real = crypto.getRandomValues.bind(crypto);
    Object.defineProperty(crypto, 'getRandomValues', {
      configurable: true,
      value: (array: Uint32Array<ArrayBuffer>) =>
        array instanceof Uint32Array ? array.fill(18) : real(array),
    });
  });
  await phone.locator('.weapon .roll-pill:not(.is-damage)').first().click();
  await expect(phone.locator('.throw.is-done [data-roll-result]')).toHaveAttribute(
    'data-crit',
    'yes',
    { timeout: 20_000 },
  );
  await expect(phone.locator('.throw-note')).toContainText('Критическое попадание: 19');

  // The book heard the attack and waits for its target: a foe, further than the blow reaches.
  await page.locator('.bk .tents li.side-hostile button').first().click();
  await expect(page.locator('.slip-warn')).toContainText('35 фт');
  await page.locator('[data-act="fight-target-anyway"]').click();
  const verdict = page.locator('.verdict');
  await expect(verdict).toHaveClass(/is-critical/, { timeout: 10_000 });
  await expect(verdict).toContainText('19 на к20, Чемпион');
  expect(errors).toEqual([]);
  await phone.context().close();
});
