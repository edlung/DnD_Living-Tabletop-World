import { expect, test } from '@playwright/test';

import { leafTo, playHere, sceneName, tableOf, toPage } from './evening-steps.ts';
import { waitForLinkedPhone } from './linked-phone.ts';
import { begin, heroCode, openBook, phoneAt, press, seen, still, tab, tool } from './the-book.ts';

/**
 * The playtest of 2026-12-09, findings 5, 6, 9 and 11: a «Проверка» step calls the table by either
 * of its ways; the scene's last step keeps the way on; the book leads back to the scene from another
 * bookmark, from a find and from a fight's summary, and marks the played scenes; a player's roll is
 * said to the master with the scene's difficulty.
 */
// Several screens drawn by one machine: with less motion the table draws only what changes.
test.use({ contextOptions: { reducedMotion: 'reduce' } });

test('the master keeps the place: the way on, the way back, the played scenes', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  const errors = await openBook(page);
  const tv = await tableOf(page);
  await begin(page);
  await toPage(page, 1, 2);
  await expect(sceneName(page)).toHaveText('Три одинаковых звона');

  // The «Проверка» step has the scene's own two ways: the chosen one calls the table on the TV.
  await leafTo(page, '.st.k-roll');
  await page.locator('.st.k-roll .open').click();
  const ways = page.locator('.leaf.r [data-act="g-way"]');
  await expect(ways).toHaveCount(2);
  await expect(ways.nth(0)).toHaveText(/^Мудрость \(Внимательность\), Сл\s10$/);
  await expect(ways.nth(1)).toHaveText(/^Интеллект \(Анализ\), Сл\s10$/);
  await ways.nth(1).click();
  await page.locator('.leaf.r [data-act="g-who"]').first().click();
  await press(page, '[data-act="g-ask"]');
  await expect(tv.locator('.tv-words .slip h2')).toHaveText('Анализ');
  await expect(tv.locator('body')).not.toContainText(/Сл\s?\d|сложност/i);
  await press(page, '[data-act="g-ask-done"]');
  await tv.close();

  // The scene's last step ticked: its way on stays.
  await leafTo(page, '.st.k-end');
  await page.locator('.st.k-end .open').click();
  await playHere(page);
  await expect(seen(page, '.onward')).toContainText('К сцене «Пристань и маленький выбор»');

  // Another bookmark, then the scene's own again: the book lies open where the table was.
  await tab(page, 'people');
  await tab(page, 'story');
  await expect(page.locator('.st.k-end')).toHaveClass(/\bon\b/);
  await press(page, '.onward');
  await expect(sceneName(page)).toHaveText('Пристань и маленький выбор');
  await tab(page, 'contents');
  await expect(page.locator('.tocs li:nth-child(3)')).toContainText('сыграна');
  await expect(page.locator('.tocs li:nth-child(2)')).not.toContainText('сыграна');
  await expect(page.locator('.tocs button.on')).toContainText('Пристань и маленький выбор');

  // A find opened from the search leads back to the scene by its bookmark.
  await page.keyboard.press('/');
  await page.getByRole('searchbox').fill('журнал пристани');
  await page.locator('.find-hit', { hasText: 'Улика' }).first().click();
  await still(page);
  await expect(page.locator('.finds')).toBeVisible();
  await tab(page, 'story');
  await expect(sceneName(page)).toHaveText('Пристань и маленький выбор');

  // A fight begun from its scene: putting its summary away returns to the scene.
  await press(page, '.fights [data-act="g-war"]');
  await expect(page.locator('.tents li').first()).toBeVisible();
  await page.locator('[data-act="fight-end-ask"]').filter({ visible: true }).first().click();
  await page.locator('[data-act="fight-end"]').filter({ visible: true }).first().click();
  await press(page, '[data-act="fight-close"]');
  await expect(sceneName(page)).toHaveText('Пристань и маленький выбор');
  expect(errors).toEqual([]);
});

test('a player’s roll is said to the master with the scene’s difficulty', async ({
  page,
  browser,
}) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  const errors = await openBook(page);
  const phone = await phoneAt(browser, await heroCode(page), { reducedMotion: 'reduce' });
  await waitForLinkedPhone(phone);
  const name = (await page.locator('.leaf.r .hero-page h2').textContent()) ?? '';
  await toPage(page, 1, 2);
  await expect(sceneName(page)).toHaveText('Три одинаковых звона');

  await phone.locator('.p-tabs [data-page="skills"]').click();
  await phone.getByRole('button', { name: /^Внимательность/ }).click();
  const total = phone.locator('.throw.is-done [data-roll-result]');
  await expect(total).toHaveText(/^-?\d+$/, { timeout: 25_000 });
  const rolled = Number(await total.innerText());
  const words = `${name} · Внимательность: ${String(rolled)} против Сл 10 — ${rolled >= 10 ? 'успех' : 'провал'}`;

  // Said once over the page, and kept among the last throws with a mark until they are opened.
  await expect(page.locator('.toast').filter({ hasText: words })).toBeVisible({ timeout: 10_000 });
  await tool(page, 'dice');
  const toggle = page.locator('.tray-log-toggle');
  await expect(toggle).toHaveAttribute('data-news', '');
  await toggle.click();
  await expect(page.locator('.tray-log li.player').first()).toContainText(words);
  await expect(toggle).not.toHaveAttribute('data-news', '');
  expect(errors).toEqual([]);
  await phone.context().close();
});

test('a throw that answers the open «Проверка» step stands on its page', async ({
  page,
  browser,
}) => {
  await openBook(page);
  const phone = await phoneAt(browser, await heroCode(page), { reducedMotion: 'reduce' });
  await waitForLinkedPhone(phone);
  await toPage(page, 1, 2);
  await leafTo(page, '.st.k-roll');
  await page.locator('.st.k-roll .open').click();
  await phone.locator('.p-tabs [data-page="skills"]').click();
  await phone.getByRole('button', { name: /^Внимательность/ }).click();
  const total = phone.locator('.throw.is-done [data-roll-result]');
  await expect(total).toHaveText(/^-?\d+$/, { timeout: 25_000 });
  const rolled = Number(await total.innerText());
  const card = page.locator('.leaf.r .card');
  await expect(card.locator('h2')).toHaveText('Внимательность');
  await expect(card).toContainText('Сложность 10');
  await expect(card.locator('.rolls strong')).toHaveText(String(rolled));
  await expect(card.locator('.fate')).toHaveText(rolled >= 10 ? /^Успех/ : /^Неудача/);
  await phone.context().close();
});
