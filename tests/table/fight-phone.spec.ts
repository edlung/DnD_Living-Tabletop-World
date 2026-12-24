import { expect, test } from '@playwright/test';

import { codeOf, deeds, named, phoneHp, slip } from './fight-hand.ts';
import { waitForLinkedPhone } from './linked-phone.ts';
import { fight, openBook, phoneAt } from './the-book.ts';

/**
 * ADR 0078 §4: heroes' hit points come from the players' phones over the relay. A phone (another
 * browser, no shared storage) opens a hero's code; the master's fight shows the hero's hit points
 * from it; at 0 the sheet keeps death saving throws, and the fall and the death reach the book; the
 * player's attack roll waits on the slip for its target.
 */
test('a hero’s hit points, fall, death saves and attack reach the fight from the phone', async ({
  page,
  browser,
}) => {
  const errors = await openBook(page);
  const code = await codeOf(page, 'Финн');
  await fight(page);
  const phone = await phoneAt(browser, code);
  await waitForLinkedPhone(phone);
  const name = (await phone.locator('.player h1').innerText()).trim();
  expect(name).toContain('Финн');
  const hp = Number(await phone.locator('.hp-now').textContent());

  await named(page, name).click();
  const slipHp = slip(page).locator('.slip-hp');
  await expect(slipHp).toContainText('с телефона', { timeout: 10_000 });
  await expect(slipHp.locator('b')).toContainText(String(hp));

  // Down to 0: the sheet shows death saves, the book tells of the fall.
  await phoneHp(phone, 'damage', hp);
  await expect(phone.locator('.hp-now')).toHaveText('0');
  await deeds(phone);
  const death = phone.locator('.death');
  await expect(death).toBeVisible();
  const event = page.locator('.leaf.r .event');
  await expect(event).toHaveText(`${name} падает без сознания`, { timeout: 10_000 });

  // Three failures: dead, on the sheet and in the book.
  const hurt = phone.getByRole('button', { name: 'Урон на нуле' });
  for (let i = 0; i < 3; i += 1) await hurt.click();
  await expect(death).toHaveAttribute('data-state', 'dead');
  await expect(event).toHaveText(`${name} погибает`, { timeout: 10_000 });
  await expect(slip(page).locator('.slip-death')).toHaveAttribute('data-state', 'dead');

  // Healed: the saves start again; the attack the player rolls waits for its target.
  await phoneHp(phone, 'heal', 1);
  await expect(death).toHaveCount(0);
  await expect(slipHp.locator('b')).toContainText(`1/${String(hp)}`, { timeout: 10_000 });
  await phone.locator('.weapon .roll-pill').first().click();
  await expect(slip(page).locator('h3')).toHaveText(/^Длинный меч -?\d+: по кому\?$/, {
    timeout: 10_000,
  });
  expect(errors).toEqual([]);
  await phone.context().close();
});
