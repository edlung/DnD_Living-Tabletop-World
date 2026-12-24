import { expect, test, type Page } from '@playwright/test';

import { heroCode, openBook, phoneAt, tab } from './the-book.ts';
import { waitForLinkedPhone } from './linked-phone.ts';
import { landed, leaf } from './phone-sheet.ts';

/**
 * The purse and the things found on the hero's sheet, the conditions the player marks and what they
 * do to the rolls (ADR 0080), and a call for a pause from a phone that reaches the master's book
 * without a name.
 */
test.use({ viewport: { width: 390, height: 844 } });

async function coins(page: Page, coin: string, digits: string, act: 'Получить' | 'Потратить') {
  await page.locator(`.coin-${coin}`).click();
  const sheet = page.locator('.player-sheet');
  for (const d of digits) await sheet.locator(`[data-key="${d}"]`).click();
  await sheet.getByRole('button', { name: act, exact: true }).click();
}

test('the purse and the things found stay on the sheet', async ({ page }) => {
  await page.goto('/#player-lighthouse-finn');
  await leaf(page, 'bag');
  const gold = page.locator('.coin-gp b');
  await expect(gold).toHaveText('0');
  await coins(page, 'gp', '15', 'Получить');
  await expect(gold).toHaveText('15');
  await coins(page, 'sp', '5', 'Получить');
  await expect(page.locator('.purse-worth')).toHaveText('≈ 15,5 зм');

  // More than the purse holds: said, nothing spent.
  await coins(page, 'gp', '20', 'Потратить');
  await expect(page.locator('.player-sheet .sheet-warn')).toHaveText('В кошельке только 15');
  await page.keyboard.press('Escape');
  await coins(page, 'gp', '5', 'Потратить');
  await expect(gold).toHaveText('10');

  await page.getByRole('button', { name: 'Записать находку' }).click();
  const sheet = page.getByRole('dialog', { name: 'Записать находку' });
  await expect(sheet.locator('.found-name')).toBeFocused();
  // No name: the field says so and nothing is written.
  await sheet.getByRole('button', { name: 'Записать', exact: true }).click();
  await expect(sheet.locator('.found-name')).toHaveAttribute('aria-invalid', 'true');
  await sheet.locator('.found-name').fill('Ключ от маяка');
  await sheet.locator('.found-note').fill('латунный, с птицей');
  await sheet.getByRole('button', { name: 'Записать', exact: true }).click();
  const item = page.locator('.found-item');
  await expect(item).toContainText('Ключ от маяка');
  await expect(item).toContainText('латунный, с птицей');

  await page.reload();
  await leaf(page, 'bag');
  await expect(gold).toHaveText('10');
  await item.click();
  await page
    .getByRole('dialog', { name: 'Находка' })
    .getByRole('button', { name: 'Убрать' })
    .click();
  await expect(item).toHaveCount(0);
});

test('marked conditions change the sheet’s rolls and a Long Rest eases Exhaustion', async ({
  page,
}) => {
  await page.goto('/#player-lighthouse-finn');
  const speed = page.locator('.speed-now');
  await expect(speed).toHaveText('30');
  await page.locator('.cond-open').click();
  const sheet = page.getByRole('dialog', { name: 'Состояния' });
  await sheet.getByRole('button', { name: 'Отравлен' }).click();
  await sheet.getByRole('button', { name: 'Истощение больше' }).click();
  await expect(sheet.locator('.cond-step')).toContainText('к20 −2, скорость −5 фт');
  await sheet.getByRole('button', { name: 'Готово' }).click();

  await expect(page.locator('.cond-tag')).toHaveText(['Отравлен', 'Истощение 1']);
  await expect(page.locator('.cond-effect')).toHaveText(
    'Карточка учитывает: атаки с помехой, проверки с помехой, к20 −2.',
  );
  await expect(speed).toHaveText('25');

  // An attack: with disadvantage and 2 less.
  const attack = page.locator('.weapon .roll-pill:not(.is-damage)').first();
  const bonus = Number(
    ((await attack.textContent()) ?? '').replace(/[^\d−-]/g, '').replace('−', '-'),
  );
  await attack.click();
  await expect(page.locator('.throw-receipt .fine')).toHaveText(
    `к20 ${bonus - 2 < 0 ? '−' : '+'} ${String(Math.abs(bonus - 2))} с помехой`,
  );
  await landed(page);

  await page.getByRole('button', { name: 'Долгий отдых', exact: true }).click();
  await page.getByRole('button', { name: 'Отдохнуть' }).click();
  await expect(page.locator('.cond-tag')).toHaveText(['Отравлен']);
  await expect(speed).toHaveText('30');
});

test('a call for a pause reaches the book without a name', async ({ page, context, browser }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  const errors = await openBook(page);
  const code = await heroCode(page);
  const name = await page.locator('.leaf.r .hero-page h2').innerText();
  const tv = await context.newPage();
  await tv.goto('/#tv-lighthouse');
  await expect(tv.locator('.tv-words')).toContainText('Маяк');

  const phone = await phoneAt(browser, code);
  await waitForLinkedPhone(phone);
  // It is asked for with any page of the book open.
  await tab(page, 'people');
  await leaf(phone, 'diary');
  await phone.getByRole('button', { name: 'Попросить паузу' }).click();
  const sheet = phone.getByRole('dialog', { name: 'Попросить паузу' });
  await sheet.getByRole('button', { name: 'Попросить паузу' }).click();
  // The call went; the sheet says «Мастер увидел» only when the master pressed «Понятно».
  await expect(sheet.locator('.sheet-warn')).toContainText('Просьба ушла мастеру');

  const call = page.locator('.pause-call');
  await expect(call).toBeVisible();
  await expect(call).toContainText('Кто-то за столом просит паузу');
  await expect(call).not.toContainText(name.split(' ')[0] ?? name);
  await expect(tv.locator('body')).not.toContainText(/пауз/i);
  await expect(phone.locator('.hand-notice')).toBeHidden();
  await call.getByRole('button', { name: 'Понятно' }).click();
  await expect(call).toHaveCount(0);
  // The sheet the player asked from is still open: its own line says it, and the notice after it.
  await expect(sheet.locator('.sheet-warn')).toHaveText('Мастер увидел просьбу о паузе.', {
    timeout: 10_000,
  });
  await sheet.locator('.sheet-actions').getByRole('button', { name: 'Закрыть' }).click();
  await expect(phone.locator('.hand-notice').first()).toContainText('Мастер увидел просьбу');
  expect(errors).toEqual([]);
  await phone.context().close();
});

test('a call for a pause is at hand on every page of the sheet', async ({ page, browser }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await openBook(page);
  const phone = await phoneAt(browser, await heroCode(page));
  await waitForLinkedPhone(phone);
  for (const name of ['deeds', 'skills', 'bag', 'diary'] as const) {
    await leaf(phone, name);
    await expect(phone.getByRole('button', { name: 'Попросить паузу' })).toBeInViewport();
  }
  await phone.context().close();
});
