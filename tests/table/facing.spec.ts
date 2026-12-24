import { expect, test } from '@playwright/test';

import { calm } from './fight-hand.ts';
import { fight, heroCode, openBook, phoneAt, tab } from './the-book.ts';
import { waitForLinkedPhone } from './linked-phone.ts';

/**
 * Opponents look at each other (the owner, 2026-12-24). The miniatures of the lighthouse are painted
 * turned to the right, so the keepers, who stand on the right of the party, are turned over: on the
 * board in the book, and on the board a player holds.
 */
test.use(calm);

test('those who stand against each other look at each other', async ({ page, browser }) => {
  const errors = await openBook(page);
  const phone = await phoneAt(browser, await heroCode(page), calm.contextOptions);
  await waitForLinkedPhone(phone);
  await tab(page, 'story');
  await fight(page);
  const foes = page.locator('.bk .board .token.side-hostile');
  await expect(foes).toHaveCount(2);
  await expect(foes.locator('img.turned')).toHaveCount(2);
  await expect(page.locator('.bk .board .token.side-party img.turned')).toHaveCount(0);

  await phone.locator('.p-tabs [data-page="field"]').click();
  await expect(phone.locator('.f-board .side-hostile img.turned')).toHaveCount(2);
  await expect(phone.locator('.f-board .side-party img.turned')).toHaveCount(0);

  // Somebody walks round behind them: the keepers turn to whoever is near now.
  const tess = page.locator('.bk .board .token[data-token="tess"]');
  await tess.focus();
  for (let step = 0; step < 8; step += 1) await page.keyboard.press('ArrowRight');
  await expect(foes.locator('img.turned')).toHaveCount(0);
  await expect(phone.locator('.f-board .side-hostile img.turned')).toHaveCount(0, {
    timeout: 15_000,
  });
  expect(errors).toEqual([]);
  await phone.context().close();
});
