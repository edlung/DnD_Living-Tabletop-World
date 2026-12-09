import { expect, test, type Page } from '@playwright/test';

import { waitForLinkedPhone } from './linked-phone.ts';

/**
 * The playtest of 2026-12-09, findings 5, 6, 9 and 11: a scene's last step keeps «Дальше» in view;
 * the book leads back to the scene from a clue, from «История» and from a fight's summary, and
 * marks the played scenes; the «Бросок» step carries the check's buttons; a player's roll is said
 * to the DM with the scene's difficulty.
 */
async function openScene(page: Page, n: number): Promise<void> {
  await page.goto('/#dm-lighthouse');
  await page.locator('.bookmarks [data-act="contents"]').click();
  await page.locator('.dm .page.left button', { hasText: 'Вечер первый' }).click();
  await page.locator('.dm .scene-list button').nth(n).click();
}

test('the DM keeps the place: «Дальше», the way back, the played scenes', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await openScene(page, 1);
  const dm = page.locator('.dm');
  await expect(dm.locator('.scene-title')).toHaveText('Три одинаковых звона');

  // The «Бросок» step has the check's own buttons: each way calls the table on the TV.
  const roll = dm.locator('.script .step.is-roll .step-roll');
  await expect(roll.locator('.check-way')).toHaveCount(2);
  await expect(roll.getByRole('button', { name: 'Бросить себе к20' })).toBeVisible();
  await roll.locator('.check-way').first().click();
  await expect(dm.locator('.pip')).toBeVisible();
  await dm.locator('.pip [data-act="pip-close"]').click();

  // The last step ticked: its way on stays.
  await dm.locator('.script .step.is-end .step-n').click();
  await expect(dm.locator('.script .step.is-end')).toHaveClass(/is-done/);
  const onward = dm.locator('.script .step.is-end .step-next');
  await expect(onward).toBeVisible();
  await expect(onward).toContainText('Дальше: Пристань и маленький выбор');

  // A clue opens «Улики»; the way back is at the top of the page.
  await dm.locator('.script .step.is-clue [data-act="clue"]').first().click();
  await expect(dm.locator('.page-title').first()).toHaveText('Что можно найти');
  const back = dm.locator('.page.left .back-to-story');
  await expect(back).toHaveText('К сцене «Три одинаковых звона»');
  await back.click();
  await expect(dm.locator('.scene-title')).toHaveText('Три одинаковых звона');

  // «История» from elsewhere in the book opens the scene the table was at, not the opening.
  await page.locator('.bookmark[data-part="people"]').click();
  await page.locator('.bookmark[data-part="story"]').click();
  await expect(dm.locator('.scene-title')).toHaveText('Три одинаковых звона');
  // Inside the story it opens the evening's opening, where the scene is marked played.
  await page.locator('.bookmark[data-part="story"]').click();
  await expect(dm.locator('.chapter-title')).toBeVisible();
  await expect(dm.locator('.scene-list li.is-played')).toContainText('Три одинаковых звона');
  await expect(dm.locator('.scene-list li.is-played')).toContainText('сыграна');

  // A fight started from its scene: the summary leads back, and closing it returns to the scene.
  await dm.locator('.scene-list button').nth(2).click();
  await expect(dm.locator('.scene-title')).toHaveText('Пристань и маленький выбор');
  await dm.locator('.fight-card [data-act="start-fight"]').click();
  await expect(dm.locator('.spread.is-sheet .fsheet')).toBeVisible();
  await dm.locator('[data-act="fight-end-ask"]').click();
  await dm.locator('[data-act="fight-end"]').click();
  await expect(dm.locator('.fsheet.is-summary .back-to-story-btn')).toContainText(
    'К сцене «Пристань и маленький выбор»',
  );
  await dm.getByRole('button', { name: 'Закрыть итог' }).click();
  await expect(dm.locator('.scene-title')).toHaveText('Пристань и маленький выбор');
  await page.locator('.bookmark[data-part="story"]').click();
  await expect(dm.locator('.scene-list li.is-here')).toContainText('остановились здесь');
});

test('a player’s roll is said to the DM with the scene’s difficulty', async ({ page, browser }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/#dm-lighthouse');
  await page.locator('.bookmark[data-part="heroes"]').click();
  const link = (await page.locator('.hero-page svg.qr').first().getAttribute('data-link')) ?? '';
  const name = (await page.locator('.hero-page h3').first().textContent()) ?? '';
  const phoneContext = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const phone = await phoneContext.newPage();
  await phone.goto(`/${link.slice(link.indexOf('#'))}`);
  await waitForLinkedPhone(phone);

  await page.locator('.bookmarks [data-act="contents"]').click();
  await page.locator('.dm .page.left button', { hasText: 'Вечер первый' }).click();
  await page.locator('.dm .scene-list button').nth(1).click();
  await expect(page.locator('.dm .scene-title')).toHaveText('Три одинаковых звона');

  await phone.getByRole('button', { name: /^Внимательность/ }).click();
  const total = phone.locator('.throw.is-done [data-roll-result]');
  await expect(total).toHaveText(/^-?\d+$/, { timeout: 25_000 });
  const rolled = Number(await total.innerText());
  const words = `${name} · Внимательность: ${String(rolled)} против Сл 10 — ${rolled >= 10 ? 'успех' : 'провал'}`;

  // On the «Бросок» step the DM reads from, and in the tray's log with a mark on its button.
  await expect(page.locator('.dm .step-heard')).toHaveText(words, { timeout: 10_000 });
  const toggle = page.locator('.tray-log-toggle');
  await expect(toggle).toHaveAttribute('data-news', '');
  await page
    .locator('.pip [data-act="pip-close"]')
    .click({ timeout: 2000 })
    .catch(() => null);
  await toggle.click();
  await expect(page.locator('.tray-log li.player').first()).toContainText(words);
  await expect(toggle).not.toHaveAttribute('data-news', '');
  await phoneContext.close();
});
