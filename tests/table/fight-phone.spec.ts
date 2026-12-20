import { expect, test } from '@playwright/test';

/**
 * ADR 0078 §4: heroes' hit points come from the players' phones over the relay. A phone (another
 * browser, no shared storage) opens a hero's code; the DM's fight shows the hero's hit points from
 * it; at 0 the card keeps death saving throws, and the fall and the death reach the book; the
 * player's attack roll waits on the sheet for its target.
 */
test('a hero’s hit points, fall, death saves and attack reach the fight from the phone', async ({
  page,
  browser,
}) => {
  await page.goto('/#dm-lighthouse');
  await page.locator('.bookmark[data-part="heroes"]').click();
  const link = (await page.locator('.hero-page svg.qr').first().getAttribute('data-link')) ?? '';
  const name = (await page.locator('.hero-page h3').first().textContent()) ?? '';
  await page.locator('.bookmark[data-part="fights"]').click();
  await page.getByRole('button', { name: 'Начать бой' }).click();
  await expect(page.locator('.fsheet')).toBeVisible();

  const phoneContext = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const phone = await phoneContext.newPage();
  await phone.goto(`/${link.slice(link.indexOf('#'))}`);
  await expect(phone.locator('.hero-name-plate h1')).toHaveText(name);
  const hp = Number(await phone.locator('.hp-now').textContent());

  await page.locator(`.faces .face[aria-label^="${name}"]`).click();
  const slipHp = page.locator('.slip .slip-hp');
  await expect(slipHp).toContainText('с телефона', { timeout: 10_000 });
  await expect(slipHp.locator('b')).toContainText(String(hp));

  // Down to 0: the card shows death saves, the book tells of the fall.
  const minus = phone.getByRole('button', { name: 'Минус хит' });
  for (let i = 0; i < hp; i += 1) await minus.click();
  await expect(phone.locator('.death')).toBeVisible();
  await expect(page.locator('.fsheet-event')).toHaveText(`${name} падает без сознания`, {
    timeout: 10_000,
  });

  // Three failures: dead, on the card and in the book.
  const hurt = phone.getByRole('button', { name: 'Урон на нуле' });
  for (let i = 0; i < 3; i += 1) await hurt.click();
  await expect(phone.locator('.death')).toHaveAttribute('data-state', 'dead');
  await expect(page.locator('.fsheet-event')).toHaveText(`${name} погибает`, { timeout: 10_000 });
  await expect(page.locator('.slip .slip-death')).toHaveAttribute('data-state', 'dead');

  // Healed: the saves start again; the attack the player rolls waits for its target.
  await phone.getByRole('button', { name: 'Плюс хит' }).click();
  await expect(phone.locator('.death')).toHaveCount(0);
  await phone.locator('.weapon .roll-pill').first().click();
  await expect(page.locator('.slip h3')).toHaveText(/^Длинный меч -?\d+: по кому\?$/, {
    timeout: 10_000,
  });
  await phoneContext.close();
});
