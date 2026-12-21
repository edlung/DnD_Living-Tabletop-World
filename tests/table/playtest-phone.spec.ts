import { expect, test } from '@playwright/test';

import { waitForLinkedPhone } from './linked-phone.ts';

/**
 * The playtest of 2026-12-09, findings 1, 3 and 4: the card's throw goes by itself and leaves its
 * result in the head; damage the DM's fight deals a hero reaches the hero's phone, where the player
 * takes it; a call for a pause stands above a slip the DM has open.
 */
test.use({ viewport: { width: 390, height: 844 } });

test('the card’s throw goes by itself and the result stays in the head', async ({ page }) => {
  await page.goto('/#player-lighthouse');
  await page.locator('.picker-hero').first().click();
  const last = page.locator('.last-roll');
  await expect(last).toBeHidden();
  await page.locator('.skills button').first().click();
  const total = page.locator('.throw.is-done [data-roll-result]');
  await expect(total).toHaveText(/\d/);
  const rolled = (await total.textContent()) ?? '';
  // Nobody presses «Закрыть»: the card comes back and can be pressed again.
  await expect(page.locator('.throw')).toHaveCount(0, { timeout: 8_000 });
  await expect(last.locator('b')).toHaveText(rolled);
  await expect(page.locator('.player-scroll')).not.toHaveAttribute('inert', '');
  await page.locator('.skills button').nth(1).click();
  await expect(page.locator('.throw.is-done')).toBeVisible();
  await page.getByRole('button', { name: 'Закрыть результат' }).click();
  await expect(page.locator('.throw')).toHaveCount(0);
});

test('damage from the DM’s fight reaches the hero’s phone and is taken there', async ({
  page,
  browser,
}) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/#dm-lighthouse');
  await page.locator('.bookmark[data-part="heroes"]').click();
  const link = (await page.locator('.hero-page svg.qr').first().getAttribute('data-link')) ?? '';
  const name = (await page.locator('.hero-page h3').first().textContent()) ?? '';

  const phoneContext = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const phone = await phoneContext.newPage();
  await phone.goto(`/${link.slice(link.indexOf('#'))}`);
  await waitForLinkedPhone(phone);
  const before = Number(await phone.locator('.hp-now').textContent());

  await page.locator('.bookmark[data-part="fights"]').click();
  await page.getByRole('button', { name: 'Начать бой' }).first().click();
  await page
    .locator('.pip [data-act="pip-close"]')
    .click({ timeout: 2000 })
    .catch(() => null);
  await page.locator(`.faces .face[aria-label^="${name}"]`).click();
  // The phone keeps this hero's hit points: the DM's number is sent there.
  await expect(page.locator('.slip-hp.is-phone')).toContainText('с телефона', { timeout: 10_000 });
  for (const amount of ['7', '2']) {
    await page.locator('[data-act="fight-keypad"][data-purpose="damage"]').click();
    await page.locator(`[data-act="fight-key"][data-key="${amount}"]`).click();
    await page.locator('[data-act="fight-key"][data-key="ok"]').click();
  }

  const notice = phone.locator('.hurt-notice');
  await expect(notice).toContainText('−7 хитов', { timeout: 10_000 });
  await expect(notice).toContainText('Потом ещё: 1');
  await notice.getByRole('button', { name: 'Принять −7' }).click();
  await expect(phone.locator('.hp-now')).toHaveText(String(before - 7));
  await expect(notice).toContainText('−2 хита');
  // «Другое число»: the card's own sheet of hit points, for a resistance or a mistake.
  await notice.getByRole('button', { name: 'Другое число' }).click();
  await expect(phone.getByRole('dialog', { name: /Хиты/ })).toBeVisible();
  await expect(notice).toBeHidden();
  // The book hears the phone's number.
  await expect(page.locator('.slip-hp.is-phone b').first()).toContainText(String(before - 7), {
    timeout: 10_000,
  });
  // The DM withdraws the second request during editing. Future HP sheets still accept keys.
  await page.locator('[data-act="fight-undo"]').click();
  await expect(phone.getByRole('dialog', { name: /Хиты/ })).toBeHidden({ timeout: 10000 });
  await phone.locator('.hp-open').click();
  await phone.keyboard.press('1');
  await expect(phone.locator('[data-p="hp-apply"][data-kind="damage"]')).toBeEnabled();
  await phone.keyboard.press('Escape');
  await expect(phone.getByRole('dialog', { name: /Хиты/ })).toBeHidden();
  await expect(phone.locator('.hp-now')).toHaveText(String(before - 7));
  await phoneContext.close();
});

test('a call for a pause stands above a slip the DM has open', async ({ page, browser }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/#dm-lighthouse');
  await page.locator('.bookmark[data-part="heroes"]').click();
  const link = (await page.locator('.hero-page svg.qr').first().getAttribute('data-link')) ?? '';
  const phoneContext = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const phone = await phoneContext.newPage();
  await phone.goto(`/${link.slice(link.indexOf('#'))}`);
  await waitForLinkedPhone(phone);

  await page.locator('.hero-page .hand-open').first().click();
  await expect(page.getByRole('dialog', { name: 'Передать игроку' })).toBeVisible();
  await phone.getByRole('button', { name: 'Попросить паузу' }).click();
  await phone
    .getByRole('dialog', { name: 'Попросить паузу' })
    .getByRole('button', { name: 'Попросить паузу' })
    .click();
  const ok = page.locator('.pause-call button');
  await expect(ok).toBeVisible({ timeout: 10_000 });
  // The button is the topmost thing where it is drawn: the slip does not cover it.
  const onTop = await ok.evaluate((button) => {
    const box = button.getBoundingClientRect();
    const at = document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2);
    return at !== null && button.contains(at);
  });
  expect(onTop).toBe(true);
  await ok.click();
  await expect(page.locator('.pause-call')).toHaveCount(0);
  await phoneContext.close();
});
