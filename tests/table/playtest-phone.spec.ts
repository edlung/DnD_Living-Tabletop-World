import { expect, test } from '@playwright/test';

import { heroWithPhone, sheetPage } from './hero-phone.ts';
import { fight, openBook, press, tab } from './the-book.ts';

/**
 * The phone at a table in play: a throw goes by itself and leaves its result in the sheet's head;
 * damage of the master's fight reaches the hero's phone, where the player takes it; a call for a
 * pause stands above a slip the master has open.
 */
test.describe('on a phone', () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test('a throw goes by itself and the result stays in the head', async ({ page }) => {
    await page.goto('/#player-lighthouse');
    await page.locator('.choose li a').first().click();
    const last = page.locator('.last-roll');
    await expect(last).toBeHidden();
    await sheetPage(page, 'skills');
    const skills = page.locator('.p-page[data-of="skills"] .skills button');
    await skills.first().click();
    const total = page.locator('.throw.is-done [data-roll-result]');
    await expect(total).toHaveText(/\d/);
    const rolled = (await total.textContent()) ?? '';
    // Nobody presses «Закрыть»: the sheet comes back and can be pressed again.
    await expect(page.locator('.throw')).toHaveCount(0, { timeout: 8_000 });
    await expect(last.locator('b')).toHaveText(rolled);
    await expect(page.locator('.player-scroll')).not.toHaveAttribute('inert', '');
    await skills.nth(1).click();
    await expect(page.locator('.throw.is-done')).toBeVisible();
    await page.getByRole('button', { name: 'Закрыть результат' }).click();
    await expect(page.locator('.throw')).toHaveCount(0);
  });
});

test('damage of the master’s fight reaches the hero’s phone and is taken there', async ({
  page,
  browser,
}) => {
  const errors = await openBook(page);
  const phone = await heroWithPhone(page, browser);
  const before = Number(await phone.locator('.hp-now').textContent());

  await tab(page, 'story');
  await fight(page);
  await press(page, '.bk .tents button[aria-label^="Финн"]');
  // The phone keeps this hero's hit points: the master's number is sent there.
  const kept = page.locator('.slip-hp.is-phone');
  await expect(kept).toContainText('с телефона', { timeout: 10_000 });
  for (const amount of ['7', '2']) {
    await press(page, '[data-act="fight-keypad"][data-purpose="damage"]');
    await press(page, `[data-act="fight-key"][data-key="${amount}"]`);
    await press(page, '[data-act="fight-key"][data-key="ok"]');
  }

  const notice = phone.locator('.hurt-notice');
  await expect(notice).toContainText('−7 хитов', { timeout: 10_000 });
  await expect(notice).toContainText('Потом ещё: 1');
  await notice.getByRole('button', { name: 'Принять −7' }).click();
  await expect(phone.locator('.hp-now')).toHaveText(String(before - 7));
  await expect(notice).toContainText('−2 хита');
  // «Другое число»: the sheet's own page of hit points, for a resistance or a mistake.
  await notice.getByRole('button', { name: 'Другое число' }).click();
  const hits = phone.getByRole('dialog', { name: /Хиты/ });
  await expect(hits).toBeVisible();
  await expect(notice).toBeHidden();
  // The book hears the phone's number.
  await expect(kept.locator('b').first()).toContainText(String(before - 7), { timeout: 10_000 });
  // The master withdraws the second request while it is being written: the page closes, and the
  // next one still hears the keys.
  await press(page, '[data-act="fight-undo"]');
  await expect(hits).toBeHidden({ timeout: 10_000 });
  await phone.locator('.vial').click();
  await phone.keyboard.press('1');
  await expect(phone.locator('[data-p="hp-apply"][data-kind="damage"]')).toBeEnabled();
  await phone.keyboard.press('Escape');
  await expect(hits).toBeHidden();
  await expect(phone.locator('.hp-now')).toHaveText(String(before - 7));
  await phone.context().close();
  expect(errors).toEqual([]);
});

test('a call for a pause stands above a slip the master has open', async ({ page, browser }) => {
  await openBook(page);
  const phone = await heroWithPhone(page, browser);
  await press(page, '[data-act="hero-hand"]');
  await expect(page.getByRole('dialog', { name: 'Передать игроку' })).toBeVisible();
  await sheetPage(phone, 'diary');
  await phone.getByRole('button', { name: 'Попросить паузу' }).click();
  const asking = phone.getByRole('dialog', { name: 'Попросить паузу' });
  await asking.getByRole('button', { name: 'Попросить паузу' }).click();
  const call = page.locator('.pause-call');
  const ok = call.getByRole('button');
  await expect(ok).toBeVisible({ timeout: 10_000 });
  // Whose call it is stays with the phone.
  await expect(call).not.toContainText('Финн');
  // The button is the topmost thing where it is drawn: the slip does not cover it.
  const onTop = await ok.evaluate((button) => {
    const box = button.getBoundingClientRect();
    const at = document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2);
    return at !== null && button.contains(at);
  });
  expect(onTop).toBe(true);
  await ok.click();
  await expect(call).toHaveCount(0);
  // The one who asked learns that the master has seen it.
  await expect(phone.locator('.hand-notice')).toContainText('Мастер увидел просьбу о паузе', {
    timeout: 10_000,
  });
  await phone.context().close();
});
