import { fileURLToPath } from 'node:url';

import { expect, test } from '@playwright/test';

import { waitForLinkedPhone } from './linked-phone.ts';

/**
 * The playtest of 2026-12-09, findings 13–17 and 23: an evening ends with one press and the cards
 * hear it; its summary tells how it ended and stays after; a reward goes to the whole table from
 * its line; a rest is called where the book offers it; a slip that sent its word says «Готово»;
 * a roll before the evening is a trial.
 */
const crown = fileURLToPath(
  new URL('../../apps/table/packs-out/marrow-crown.ltwbook', import.meta.url),
);

test('one press ends the evening: the ribbon, the mark, the summary, the cards', async ({
  page,
  browser,
}) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/#dm-lighthouse');
  await page.locator('.bookmark[data-part="heroes"]').click();
  const link = (await page.locator('.hero-page svg.qr').first().getAttribute('data-link')) ?? '';
  const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const phone = await context.newPage();
  await phone.goto(`/${link.slice(link.indexOf('#'))}`);
  await waitForLinkedPhone(phone);

  await page.getByRole('button', { name: 'Оглавление' }).click();
  await page.locator('.path-row').first().locator('.path-go').click();
  await page.getByRole('button', { name: 'Начать вечер' }).click();
  const close = page.locator('.close-evening');
  for (let i = 0; i < 12 && !(await close.isVisible()); i += 1)
    await page.keyboard.press('ArrowRight');
  await expect(close).toHaveAttribute('data-state', 'on');
  const tv = await page.context().newPage();
  await tv.goto('/#tv-lighthouse');

  // The reward's line goes to every card with one press; the slip then says «Готово».
  await page.locator('.reward-give').first().click();
  const reward = page.getByRole('dialog', { name: 'Выдать столу' });
  await expect(reward.getByLabel('Записка каждому игроку')).not.toHaveValue('');
  await reward.getByLabel('Монеты каждому').fill('50');
  await reward.getByRole('button', { name: 'Выдать всем' }).click();
  await expect(reward.locator('.hand-said')).toContainText('Выдано. Телефонов на связи: 1', {
    timeout: 10_000,
  });
  await expect(reward.getByRole('button', { name: 'Выдать всем' })).toHaveCount(0);
  await expect(reward.getByLabel('Записка каждому игроку')).toHaveValue('');
  await expect(reward.getByLabel('Монеты каждому')).toHaveValue('');
  const notice = phone.locator('.hand-notice');
  await expect(notice).toContainText('Мастер передал: 50 зм, записку', { timeout: 10_000 });
  await expect(phone.locator('.panel.purse')).toContainText('≈ 50 зм');
  // A field touched again brings the sending button back, for the next thing to hand.
  await reward.getByLabel('Монеты каждому').fill('5');
  await expect(reward.getByRole('button', { name: 'Выдать всем' })).toBeVisible();
  await reward.getByRole('button', { name: 'Закрыть' }).first().click();
  await expect(reward).toBeHidden();
  await expect(page.locator('.reward-give').first()).toContainText('Выдано');

  // A rest where the book speaks of it; the slip closes with «Готово».
  await page.locator('.evening-rest .rest-all').click();
  const rest = page.getByRole('dialog', { name: 'Объявить отдых' });
  await rest.getByRole('button', { name: 'Объявить' }).click();
  await expect(rest.locator('.hand-said')).toContainText('Телефонов на связи: 1', {
    timeout: 10_000,
  });
  await expect(rest.getByRole('button', { name: 'Объявить' })).toHaveCount(0);
  await rest.getByRole('button', { name: 'Готово' }).click();
  await expect(rest).toBeHidden();

  // How it ended, marked by the DM, and the one press.
  const outcome = page.locator('.outcome-toggle').first();
  const ended = (await page.locator('.outcomes dt').first().textContent()) ?? '';
  await outcome.click();
  await expect(page.locator('.outcome-toggle').first()).toHaveAttribute('aria-pressed', 'true');
  await close.getByRole('button', { name: 'Закончить вечер' }).click();
  await expect(close).toHaveAttribute('data-state', 'ended');
  await expect(close.locator('.close-done')).toContainText('Лента заложена здесь');
  await expect(close.locator('.close-done')).toContainText('отмечен сыгранным');
  await expect(close.locator('.close-done')).toContainText('сказано: «Вечер окончен»');
  await expect(page.locator('.ribbon-mark')).toBeVisible();
  // The summary is on the TV by itself and stays on the spread to be shown again.
  const told = tv.locator('.tv-told').last();
  await expect(told.locator('.tv-eyebrow')).toHaveText('Итог вечера', { timeout: 10_000 });
  await expect(told.locator('li').filter({ hasText: 'Чем кончилось' })).toContainText(
    ended.replace(/\.$/, ''),
  );
  await expect(close.getByRole('button', { name: 'Итог вечера на ТВ' })).toBeVisible();
  await expect(notice).toContainText('Вечер окончен', { timeout: 10_000 });
  await tv.close();
  await context.close();
});

test('a roll before the evening is a trial; a step that offers a rest has its press', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/');
  await page.locator('input[data-add]').setInputFiles(crown);
  await expect(page.locator('.shelf-book[data-book="marrow-crown"]')).toBeVisible();
  await page.goto('/#dm-marrow-crown');
  await page.locator('.bookmark[data-part="story"]').click();
  await expect(page.locator('.pace.is-idle')).toBeVisible();
  // A throw on the table while no evening goes on: the journal and the clock stay where they were.
  await page
    .locator('.tray [data-fold]')
    .click({ timeout: 1500 })
    .catch(() => null);
  await page.locator('.tray [data-die="20"]').click();
  await page.locator('.tray [data-where="table"]').click();
  await expect(page.locator('.tray-log-toggle')).toBeVisible();
  await page.waitForTimeout(600);
  await expect(page.locator('.pace.is-idle')).toBeVisible();
  await expect(page.locator('.toast').filter({ hasText: 'Вечер начат' })).toHaveCount(0);
  await page.getByRole('button', { name: 'Журнал вечеров' }).click();
  await expect(page.getByRole('dialog', { name: 'Журнал вечеров' })).toContainText('Журнал пуст');
  await page.keyboard.press('Escape');

  // The fourth scene's first step speaks of a rest: «Объявить отдых» stands under it.
  for (let i = 0; i < 4; i += 1) await page.locator('[data-act="next"]').click();
  const step = page
    .locator('.step')
    .filter({ has: page.locator('.step-rest') })
    .first();
  await expect(step.locator('.rest-all')).toBeVisible();
  await step.locator('.rest-all').click();
  const rest = page.getByRole('dialog', { name: 'Объявить отдых' });
  await expect(rest).toBeVisible();
  await rest.getByRole('button', { name: 'Закрыть' }).first().click();

  // And in the tray's menu, from any page.
  await page.locator('[data-monitor="menu"]').click();
  await page.locator('.monitor-menu').getByRole('button', { name: 'Объявить отдых' }).click();
  await expect(rest).toBeVisible();
  await expect(page.locator('.monitor-menu')).toBeHidden();
});
