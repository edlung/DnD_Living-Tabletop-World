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
  return { phone, context, link };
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
  await slip.getByLabel('Записка герою').fill('Смотритель подмигнул только тебе.');
  await slip.getByLabel('Раздатка из книги').selectOption({ index: 1 });
  await slip.getByRole('button', { name: 'Передать' }).click();
  await expect(slip.locator('.hand-said')).toContainText(
    'Отправлено на один лист. Прочтение не подтверждено.',
    {
      timeout: 10_000,
    },
  );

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

test('a player who deliberately skips a request is no longer shown as pending', async ({
  page,
  browser,
}) => {
  const { phone, context } = await withPhone(page, browser);
  try {
    const name = (await page.locator('.hero-page h3').first().textContent()) ?? '';
    await page.locator('.bookmarks [data-act="contents"]').click();
    await page.locator('.dm .page.left button', { hasText: 'Вечер первый' }).click();
    await page.locator('.dm .scene-list button').nth(1).click();
    await page.locator('.dm .check-card [data-act="ask-roll"]').click();
    const slip = page.locator('.ask-slip');
    await slip.getByRole('button', { name: 'Интеллект (Анализ)' }).click();
    await slip.getByRole('button', { name }).click();
    await slip.getByRole('button', { name: 'Попросить', exact: true }).click();
    await phone.locator('.hand-notice [data-notice="later"]').click();
    const line = page.locator('.tray-log .request-list p').first();
    await expect(line).toContainText('Пропустили — ' + name, { timeout: 10000 });
    await expect(line).not.toContainText('Ждём ответа');
    await expect(phone.locator('.throw')).toHaveCount(0);
  } finally {
    await context.close();
  }
});

test('a duplicate hero blocks a personal letter and leaves the draft for the DM', async ({
  page,
  browser,
}) => {
  const { phone, context, link } = await withPhone(page, browser);
  const extra = await browser.newContext({ viewport: { width: 390, height: 844 } });
  try {
    const copy = await extra.newPage();
    await copy.goto(`/${link.slice(link.indexOf('#'))}`);
    await waitForLinkedPhone(copy);
    await expect(phone.locator('.hand-notice')).toContainText('ещё один телефон', {
      timeout: 10000,
    });
    await page.locator('.hero-page .hand-open').first().click();
    const slip = page.getByRole('dialog', { name: 'Передать игроку' });
    const note = slip.getByLabel('Записка герою');
    await note.fill('Примета на двери');
    const send = slip.getByRole('button', { name: 'Передать' });
    await send.click();
    await expect(slip.locator('.hand-said')).toContainText('несколько копий');
    await expect(note).toHaveValue('Примета на двери');
    await expect(send).toBeEnabled();
    for (const card of [phone, copy]) await expect(card.locator('.from-dm li')).toHaveCount(0);
    await copy.close();
    await expect(async () => {
      if (await send.isVisible()) await send.click();
      await expect(slip.locator('.hand-said')).toContainText('Отправлено на один лист', {
        timeout: 1000,
      });
    }).toPass({ timeout: 10000 });
    await expect(phone.locator('.from-dm li')).toHaveCount(1);
    await expect(note).toHaveValue('');
  } finally {
    await extra.close();
    await context.close();
  }
});

// WebKit sends the page's requests through the service worker, where page.route cannot see them.
test.describe(() => {
  test.use({ serviceWorkers: 'block' });
  test('a lost reply and a retry do not credit a gift twice', async ({ page, browser }) => {
    const { phone, context } = await withPhone(page, browser);
    try {
      await page.locator('.hero-page .hand-open').first().click();
      const slip = page.getByRole('dialog', { name: 'Передать игроку' });
      const coins = slip.getByLabel('Монеты', { exact: true });
      const send = slip.getByRole('button', { name: 'Передать' });
      await coins.fill('5');
      const ids: string[] = [];
      await page.route('**/rooms/*/tell', async (route) => {
        const message = route.request().postDataJSON() as { kind: string; body: { id: string } };
        if (message.kind === 'gift') {
          ids.push(message.body.id);
          if (ids.length === 1) {
            await route.fetch();
            await route.abort();
            return;
          }
        }
        await route.continue();
      });
      await send.click();
      await expect(slip.locator('.hand-said')).toContainText('Нет подтверждения');
      await expect(coins).toHaveValue('5');
      await expect(phone.locator('.coin-gp b')).toHaveText('5');
      await send.click();
      await expect(slip.locator('.hand-said')).toContainText('Отправлено на один лист');
      await expect(coins).toHaveValue('');
      expect(ids).toHaveLength(2);
      expect(ids[1]).toBe(ids[0]);
      await coins.fill('5');
      await send.click();
      await expect(phone.locator('.coin-gp b')).toHaveText('10');
      expect(ids).toHaveLength(3);
      expect(ids[2]).not.toBe(ids[0]);
    } finally {
      await context.close();
    }
  });
});
