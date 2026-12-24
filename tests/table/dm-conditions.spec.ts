import { expect, test } from '@playwright/test';

import { heroWithPhone, sheetPage } from './hero-phone.ts';
import { fight, openBook, press, tab } from './the-book.ts';

/**
 * A condition the master puts on a hero in the fight (ADR 0084) reaches the hero's phone over the
 * relay — marked as the master's, counted in the sheet's rolls — and goes when the master takes it
 * off.
 */
test('the master’s condition on a hero reaches the hero’s phone and leaves it', async ({
  page,
  browser,
}) => {
  const errors = await openBook(page);
  const phone = await heroWithPhone(page, browser);
  await tab(page, 'story');
  await fight(page);
  // The hero's turn opens the board on the phone: whose turn it is does not hang on the dice here.
  const now = page.locator('.bk .tents .now');
  for (let i = 0; i < 12 && (await now.locator('b').textContent()) !== 'Финн'; i += 1) {
    const was = await now.getAttribute('data-k');
    await press(page, '[data-act="fight-next"]');
    await expect(now).not.toHaveAttribute('data-k', was ?? '');
  }
  await expect(phone.locator('.p-tabs [data-page="field"]')).toHaveClass(/on/, {
    timeout: 15_000,
  });
  const hero = '.bk .tents button[aria-label^="Финн"]';
  await press(page, hero);
  await press(page, '[data-act="fight-conditions"]');
  await press(page, '[data-rounds="2"]');
  await press(page, '[data-condition="poisoned"]');

  const tag = phone.locator('.cond-tag.is-dm');
  await expect(tag).toHaveText('Отравлен · 2 р.', { timeout: 10_000 });
  await expect(phone.locator('.cond-effect')).toContainText('атаки с помехой');
  // Counted wherever the player strikes from: beside the board, and on the first page.
  for (const attack of ['.p-field [data-combat]', '.weapon .roll-pill:not(.is-damage)']) {
    if (attack.startsWith('.weapon')) await sheetPage(phone, 'deeds');
    await phone.locator(attack).first().click();
    await expect(phone.locator('.throw-receipt .fine')).toContainText('с помехой');
    await phone.getByRole('button', { name: 'Закрыть результат' }).click();
  }
  await expect(tag).toBeVisible();

  // The player cannot take the master's off; the master can.
  await phone.locator('.cond-open').click();
  await expect(phone.locator('.card-cond.is-dm')).toBeDisabled();
  await phone.keyboard.press('Escape');
  // The phone's attack waits on the master's page for its target: back to the hero first.
  await press(page, '.slip-back');
  await press(page, hero);
  await press(page, '[data-act="fight-uncondition"][data-condition="poisoned"]');
  await expect(tag).toHaveCount(0, { timeout: 10_000 });
  await expect(phone.locator('.cond-none')).toBeVisible();
  await phone.context().close();
  expect(errors).toEqual([]);
});
