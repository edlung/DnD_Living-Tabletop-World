import { fileURLToPath } from 'node:url';

import { expect, test } from '@playwright/test';

import { leafTo, openTurn, sceneName, tableOf, toPage } from './evening-steps.ts';
import { waitForLinkedPhone } from './linked-phone.ts';
import { begin, heroCode, openBook, phoneAt, press, seen, tab, tool } from './the-book.ts';

/**
 * The playtest of 2026-12-09, findings 13–17 and 23: an evening ends with one press and the phones
 * hear it; its summary tells how it ended and stays after; a reward goes to the whole table from
 * its line; a rest is called from any page; a slip that sent its word says «Готово»; a roll before
 * the evening is a trial.
 */
// Several screens drawn by one machine: with less motion the table draws only what changes.
test.use({ contextOptions: { reducedMotion: 'reduce' } });

const crown = fileURLToPath(
  new URL('../../apps/table/packs-out/marrow-crown.ltwbook', import.meta.url),
);

test('one press ends the evening: the ribbon, the mark, the summary, the phones', async ({
  page,
  browser,
}) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  const errors = await openBook(page);
  const phone = await phoneAt(browser, await heroCode(page), { reducedMotion: 'reduce' });
  await waitForLinkedPhone(phone);
  await tab(page, 'gather');
  await begin(page);
  await toPage(page, 1, 'ending');
  const close = page.locator('.close-evening');
  await expect(close).toHaveAttribute('data-state', 'on');
  const tv = await tableOf(page);

  // The reward's line goes to every phone with one press; the slip then says «Готово».
  await page.locator('.reward-give').first().click();
  const reward = page.getByRole('dialog', { name: 'Выдать столу' });
  await expect(reward.getByLabel('Записка каждому игроку')).not.toHaveValue('');
  await reward.getByLabel('Монеты каждому').fill('50');
  await reward.locator('[data-hand="send"]').click();
  await expect(reward.locator('.hand-said')).toContainText('Выдано. Телефонов на связи: 1', {
    timeout: 10_000,
  });
  await expect(reward.getByRole('button', { name: 'Выдать всем' })).toHaveCount(0);
  await expect(reward.getByRole('button', { name: 'Готово' })).toBeVisible();
  await expect(reward.getByLabel('Записка каждому игроку')).toHaveValue('');
  await expect(reward.getByLabel('Монеты каждому')).toHaveValue('');
  const notice = phone.locator('.hand-notice');
  await expect(notice).toContainText('Мастер передал: 50 зм, записку', { timeout: 10_000 });
  await phone.locator('.p-tabs [data-page="bag"]').click();
  await expect(phone.locator('.panel.purse')).toContainText('≈ 50 зм');
  // A field touched again brings the sending button back, for the next thing to hand.
  await reward.getByLabel('Монеты каждому').fill('5');
  await expect(reward.getByRole('button', { name: 'Выдать всем' })).toBeVisible();
  await reward.locator('[data-hand="close"]').first().click();
  await expect(reward).toBeHidden();
  await expect(page.locator('.reward-give').first()).toContainText('Выдано');

  // The book says when a rest fits, and its seal under the same page calls it.
  await expect(page.locator('.ending')).toContainText('полный отдых между вечерами');
  await tool(page, 'rest');
  await press(page, '[data-act="g-rest"][data-long="1"]');
  await expect(page.locator('.toast').last()).toContainText('Телефонов на связи: 1', {
    timeout: 10_000,
  });
  await expect(notice).toContainText('отдых', { timeout: 10_000 });

  // How it ended, marked by the master, and the one press.
  await openTurn(page, 'Герои помогли смотрителям без боя');
  await press(page, '[data-act="outcome"]');
  await press(page, '.close-evening [data-act="evening-end"]');
  const closed = page.locator('.closing');
  await expect(closed).toContainText('закладка лежит здесь');
  await expect(closed).toContainText('Игрокам на телефоны пришло «Вечер окончен»');
  await expect(page.locator('.leaf.l .ribbon')).toBeVisible();
  // The summary is on the table by itself; laid away, it can be shown again from the same page.
  const leaf = tv.locator('.t-leaf');
  await expect(leaf).toHaveClass(/is-tonight/, { timeout: 10_000 });
  await expect(leaf.locator('li p').filter({ hasText: 'Чем кончилось' })).toContainText(
    'Герои помогли смотрителям без боя',
  );
  await expect(notice).toContainText('Вечер окончен', { timeout: 10_000 });
  await closed.locator('[data-act="cast"][data-view*="cover"]').click();
  await expect(leaf).toHaveCount(0);
  await closed.locator('[data-act="cast"][data-view*="tonight"]').first().click();
  await expect(leaf).toHaveClass(/is-tonight/);
  await tab(page, 'contents');
  await expect(page.locator('.toc li').first()).toContainText('сыгран');
  expect(errors).toEqual([]);
  await phone.context().close();
});

test('a roll before the evening is a trial; a rest is called from the scene that speaks of it', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/#start-drawer');
  await page.locator('input[data-x="add"]').setInputFiles(crown);
  await expect(page.locator('.drawer-parts')).toContainText('стоит на полке');
  const errors = await openBook(page, 'marrow-crown');
  await tab(page, 'story');
  await expect(page.locator('.leaf.r .run')).toContainText('Вечер не начат');
  // A throw on the table while no evening goes on: the chronicle and the clock stay where they were.
  const tv = await tableOf(page, 'marrow-crown');
  await tool(page, 'dice');
  await page.locator('.tray [data-die="20"]').click();
  await page.locator('.tray [data-where="table"]').click();
  await expect(tv.locator('.tv-words .slip.num')).toBeVisible({ timeout: 20_000 });
  await expect(page.locator('.leaf.r .run')).toContainText('Вечер не начат');
  await expect(page.locator('.toast').filter({ hasText: 'Вечер начат' })).toHaveCount(0);
  await tab(page, 'journal');
  await expect(page.locator('.annals li')).toHaveCount(0);

  // The fourth scene's first step speaks of a rest: the seal at the foot of its page calls it.
  await toPage(page, 1, 4);
  await expect(sceneName(page)).toBeVisible();
  await leafTo(page, '.spread > .leaf.l .st:has-text("отдых")');
  await tool(page, 'rest');
  await press(page, '[data-act="g-rest"][data-long="0"]');
  await expect(seen(page, '.toast').last()).toContainText('Час у огня прошёл', {
    timeout: 10_000,
  });
  // The table sees the camp, and one press brings the scene back.
  await expect(tv.locator('.tv')).toHaveAttribute('data-view', 'scene');
  await press(page, '[data-act="g-goon"]');
  await expect(page.locator('.leaf.r .night')).toHaveCount(0);
  await expect(page.locator('.spread > .leaf.l .st').first()).toBeVisible();
  expect(errors).toEqual([]);
});
