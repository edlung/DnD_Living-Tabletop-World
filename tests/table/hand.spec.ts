import { expect, test, type Browser, type Page } from '@playwright/test';

import { waitForLinkedPhone } from './linked-phone.ts';

/**
 * Offline Stage 1570 (ADR 0096): the DM hands one player a found thing, coins, a note and a handout
 * from the hero's page, and asks a phone for a roll from a scene's check — over the relay, as the
 * book's word to the cards.
 */
const withPhone = async (page: Page, browser: Browser) => {
  await page.goto('/#dm-lighthouse');
  await page.locator('.bookmark[data-part="heroes"]').click();
  const link = (await page.locator('.hero-page svg.qr').first().getAttribute('data-link')) ?? '';
  const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const phone = await context.newPage();
  await phone.goto(`/${link.slice(link.indexOf('#'))}`);
  await waitForLinkedPhone(phone);
  return { phone, context };
};

test('the DM hands a player a found thing, coins, a note and a handout', async ({
  page,
  browser,
}) => {
  const { phone, context } = await withPhone(page, browser);
  await page.locator('.hero-page .hand-open').first().click();
  const slip = page.getByRole('dialog', { name: 'Передать игроку' });
  // Nothing filled: nothing goes.
  await slip.getByRole('button', { name: 'Передать' }).click();
  await expect(slip.locator('.hand-said')).toContainText('Заполните хотя бы одно');

  await slip.getByLabel('Находка', { exact: true }).fill('Ключ от маяка');
  await slip.getByLabel('Что это (необязательно)').fill('Тёплый на ощупь');
  await slip.getByLabel('Монеты', { exact: true }).fill('15');
  await slip.getByRole('button', { name: 'см' }).click();
  await slip.getByLabel('Записка только этому игроку').fill('Смотритель подмигнул только тебе.');
  await slip.getByLabel('Раздатка из книги').selectOption({ index: 1 });
  await slip.getByRole('button', { name: 'Передать' }).click();
  await expect(slip.locator('.hand-said')).toContainText('Телефонов на связи: 1', {
    timeout: 10_000,
  });

  // The phone says what came; the thing and the coins are already in their places.
  const notice = phone.locator('.hand-notice');
  await expect(notice).toContainText('Мастер передал: находку «Ключ от маяка», 15 см', {
    timeout: 10_000,
  });
  await expect(notice).toContainText('записку');
  await expect(phone.locator('.panel.items-panel')).toContainText('Ключ от маяка');
  await expect(phone.locator('.panel.items-panel')).toContainText('Тёплый на ощупь');
  await expect(phone.locator('.panel.purse')).toContainText('≈ 1,5 зм');
  await notice.getByRole('button', { name: 'Прочитать' }).click();
  await expect(notice).toBeHidden();
  const letters = phone.locator('.panel.from-dm li');
  await expect(letters).toHaveCount(2);
  await expect(phone.locator('.panel.from-dm')).toContainText('Смотритель подмигнул только тебе.');

  // The player throws a letter away; the rest stays through a reload.
  await letters
    .last()
    .getByRole('button', { name: /^Выбросить/ })
    .click();
  await expect(letters).toHaveCount(1);
  await phone.reload();
  await expect(phone.locator('.panel.from-dm li')).toHaveCount(1);
  await expect(phone.locator('.panel.items-panel')).toContainText('Ключ от маяка');
  await context.close();
});

test('the DM asks a phone for a roll, and the card’s own button throws it', async ({
  page,
  browser,
}) => {
  const { phone, context } = await withPhone(page, browser);
  const name = (await page.locator('.hero-page h3').first().textContent()) ?? '';
  await page.locator('.bookmarks [data-act="contents"]').click();
  await page.locator('.dm .page.left button', { hasText: 'Вечер первый' }).click();
  await page.locator('.dm .scene-list button').nth(1).click();
  await page.locator('.dm .check-card [data-act="ask-roll"]').click();
  const slip = page.getByRole('dialog', { name: 'Попросить бросок на телефоне' });
  await slip.getByRole('button', { name: 'Интеллект (Анализ)' }).click();
  await slip.getByRole('button', { name }).click();
  await slip.getByRole('button', { name: 'Попросить' }).click();
  await expect(slip.locator('.hand-said')).toContainText('Телефонов на связи: 1', {
    timeout: 10_000,
  });

  const notice = phone.locator('.hand-notice');
  await expect(notice).toContainText('Мастер просит бросок: Анализ.', { timeout: 10_000 });
  // No difficulty reached the phone.
  await expect(notice).not.toContainText(/Сл\s?\d/);
  await notice.getByRole('button', { name: 'Бросить' }).click();
  await expect(phone.locator('.throw')).toBeVisible();
  await expect(phone.locator('.throw')).toContainText('Анализ');
  await context.close();
});
