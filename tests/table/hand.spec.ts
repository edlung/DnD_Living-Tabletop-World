import { expect, test, type Page } from '@playwright/test';

import { heroWithPhone, linkedPhone, sheetPage } from './hero-phone.ts';
import { heroCode, openBook, press, seen, tab, tool } from './the-book.ts';

/**
 * From the master's hand into one player's (ADR 0096): a found thing, coins, a note and a handout
 * from the hero's page, and a roll asked of a phone from a scene's check — over the relay, as the
 * book's word to the sheets. The difficulty never leaves the book.
 */
const giving = async (page: Page) => {
  await press(page, '[data-act="hero-hand"]');
  const slip = page.getByRole('dialog', { name: 'Передать игроку' });
  await expect(slip).toBeVisible();
  return slip;
};
/** The second scene of the first evening asks for a check of two ways: the asked hero is Finn. */
const askFinn = async (page: Page): Promise<void> => {
  await tab(page, 'contents');
  await press(page, '.toc [data-act="g-evening"][data-n="1"]');
  await press(page, '.tocs li:nth-child(3) button');
  // The check's step stands some pages into the scene; how many depends on the screen.
  const step = seen(page, '.st.k-roll .open');
  for (let i = 0; i < 8 && !(await step.count()); i += 1) await press(page, '.turn.next');
  await step.first().click();
  const card = page.locator('.leaf.r');
  await expect(card).toContainText('Интеллект (Анализ), Сл 10');
  await press(page, '.leaf.r [data-act="g-way"][data-key*="investigation"]');
  await press(page, '.leaf.r [data-act="g-who"][data-key="finn"]');
  await press(page, '.leaf.r [data-act="g-ask"]');
};

test('the master hands a player a found thing, coins, a note and a handout', async ({
  page,
  browser,
}) => {
  const errors = await openBook(page);
  const phone = await heroWithPhone(page, browser);
  const slip = await giving(page);
  const said = slip.locator('.hand-said');
  // Nothing filled: nothing goes.
  await slip.getByRole('button', { name: 'Передать' }).click();
  await expect(said).toContainText('Заполните хотя бы одно');

  await slip.getByLabel('Находка', { exact: true }).fill('Ключ от маяка');
  await slip.getByLabel('Что это (необязательно)').fill('Тёплый на ощупь');
  await slip.getByLabel('Монеты', { exact: true }).fill('15');
  await slip.getByRole('button', { name: 'см' }).click();
  await slip.getByLabel('Записка герою').fill('Смотритель подмигнул только тебе.');
  await slip.getByLabel('Раздатка из книги').selectOption({ index: 1 });
  await slip.getByRole('button', { name: 'Передать' }).click();
  await expect(said).toContainText('Отправлено на один лист. Прочтение не подтверждено.', {
    timeout: 10_000,
  });

  // The phone says what came; the thing and the coins are already in their places.
  const notice = phone.locator('.hand-notice');
  await expect(notice).toContainText('Мастер передал: находку «Ключ от маяка», 15 см', {
    timeout: 10_000,
  });
  await expect(notice).toContainText('записку');
  await notice.getByRole('button', { name: 'Понятно' }).click();
  await expect(notice).toBeHidden();
  await sheetPage(phone, 'bag');
  const things = phone.locator('.panel.items-panel');
  await expect(things).toContainText('Ключ от маяка');
  await expect(things).toContainText('Тёплый на ощупь');
  await expect(phone.locator('.panel.purse')).toContainText('≈ 1,5 зм');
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
  await sheetPage(phone, 'bag');
  await expect(letters).toHaveCount(1);
  await expect(things).toContainText('Ключ от маяка');
  await phone.context().close();
  expect(errors).toEqual([]);
});

test('«Прочитать» on the phone opens the letter that came', async ({ page, browser }) => {
  await openBook(page);
  const phone = await heroWithPhone(page, browser);
  const slip = await giving(page);
  await slip.getByLabel('Записка герою').fill('Смотритель подмигнул только тебе.');
  await slip.getByRole('button', { name: 'Передать' }).click();
  await phone
    .locator('.hand-notice')
    .getByRole('button', { name: 'Прочитать' })
    .click({ timeout: 10_000 });
  await expect(phone.locator('.panel.from-dm')).toBeInViewport();
  await expect(phone.locator('.panel.from-dm')).toContainText('Смотритель подмигнул только тебе.');
});

test('a scene’s check is asked of a phone, and the sheet’s own button throws it', async ({
  page,
  browser,
}) => {
  const errors = await openBook(page);
  const phone = await heroWithPhone(page, browser);
  await askFinn(page);
  const line = page.locator('.leaf.r .rolls li');
  await expect(line).toHaveCount(1);
  await expect(line).toContainText('телефон ждёт броска');

  const notice = phone.locator('.hand-notice');
  await expect(notice).toContainText('Мастер просит бросок: Анализ.', { timeout: 10_000 });
  // No difficulty reached the phone.
  await expect(phone.locator('.player')).not.toContainText(/Сл\s?\d/);
  await notice.getByRole('button', { name: 'Бросить' }).click();
  await expect(phone.locator('.throw')).toContainText('Анализ');
  const total = phone.locator('.throw.is-done [data-roll-result]');
  await expect(total).toHaveText(/^-?\d+$/, { timeout: 20_000 });
  const rolled = (await total.textContent()) ?? '';
  // The number stands beside the hero, with what came of it against the book's own difficulty.
  await expect(line.locator('strong')).toHaveText(rolled, { timeout: 15_000 });
  await expect(page.locator('.leaf.r .fate')).toHaveText(
    Number(rolled) >= 10 ? /^Успех/ : /^Неудача/,
  );
  await phone.context().close();
  expect(errors).toEqual([]);
});

test('a player who passes a request is no longer waited for', async ({ page, browser }) => {
  await openBook(page);
  const phone = await heroWithPhone(page, browser);
  await askFinn(page);
  await phone.locator('.hand-notice [data-notice="later"]').click({ timeout: 10_000 });
  const line = page.locator('.leaf.r .rolls li');
  await expect(line).toContainText(/пропустил/i, { timeout: 10_000 });
  await expect(line).not.toContainText('ждёт');
  await expect(phone.locator('.throw')).toHaveCount(0);
  await phone.context().close();
});

test('a save the hero cannot make is said to fail, on the phone and in the book', async ({
  page,
  browser,
}) => {
  await openBook(page);
  const phone = await heroWithPhone(page, browser);
  await phone.locator('.cond-open').click();
  await phone.locator('[data-p="cond"][data-arg="paralyzed"]').click();
  await phone.locator('.sheet-actions [data-p="sheet-close"]').click();
  await tab(page, 'story');
  await tool(page, 'check');
  await page.locator('.leaf.r summary', { hasText: 'Спасбросок' }).click();
  await press(page, '.leaf.r [data-act="g-way"][data-key^="save"][data-key$="str"]');
  await press(page, '.leaf.r [data-act="g-who"][data-key="finn"]');
  await press(page, '.leaf.r [data-act="g-ask"]');
  await phone.locator('.hand-notice .is-main').click({ timeout: 10_000 });
  await expect(phone.locator('.throw')).toHaveCount(0);
  await expect(phone.getByText('автоматический провал')).toBeVisible();
  const line = page.locator('.leaf.r .rolls li');
  await expect(line).toContainText(/провал/i, { timeout: 10_000 });
  await expect(line).not.toContainText('ждёт');
  await phone.context().close();
});

test('two phones on one hero stop a personal letter and leave the draft for the master', async ({
  page,
  browser,
}) => {
  await openBook(page);
  const phone = await heroWithPhone(page, browser);
  const copy = await linkedPhone(browser, await heroCode(page));
  await expect(phone.locator('.hand-notice')).toContainText('ещё один телефон', {
    timeout: 10_000,
  });
  const slip = await giving(page);
  const said = slip.locator('.hand-said');
  const note = slip.getByLabel('Записка герою');
  await note.fill('Примета на двери');
  const send = slip.getByRole('button', { name: 'Передать' });
  await send.click();
  await expect(said).toContainText('несколько копий');
  await expect(note).toHaveValue('Примета на двери');
  await expect(send).toBeEnabled();
  for (const sheet of [phone, copy]) await expect(sheet.locator('.from-dm li')).toHaveCount(0);
  await copy.close();
  await expect(async () => {
    if (await send.isVisible()) await send.click();
    await expect(said).toContainText('Отправлено на один лист', { timeout: 1000 });
  }).toPass({ timeout: 10_000 });
  await expect(phone.locator('.from-dm li')).toHaveCount(1);
  await expect(note).toHaveValue('');
  await copy.context().close();
  await phone.context().close();
});

test('a handout goes to one phone from the seal at the foot, and the book says so', async ({
  page,
  browser,
}) => {
  await openBook(page);
  const phone = await heroWithPhone(page, browser);
  await tab(page, 'story');
  await tool(page, 'give');
  const title = await page.locator('.leaf.r .note h3').innerText();
  await press(page, '.leaf.r [data-act="g-hand"][data-hero="finn"]');
  await expect(page.locator('.toasts')).toContainText(`«${title}» теперь у героя Финн`, {
    timeout: 10_000,
  });
  await sheetPage(phone, 'bag');
  await expect(phone.locator('.from-dm li h3')).toHaveText(title);
  // A hero without a phone is told apart before and after the press.
  await expect(page.locator('.leaf.r [data-act="g-hand"][data-hero="tess"]')).toContainText(
    'не на связи',
  );
  await phone.context().close();
});

// WebKit sends the page's requests through the service worker, where page.route cannot see them.
test.describe(() => {
  test.use({ serviceWorkers: 'block' });
  test('a lost reply and a retry do not credit a gift twice', async ({ page, browser }) => {
    await openBook(page);
    const phone = await heroWithPhone(page, browser);
    const slip = await giving(page);
    const said = slip.locator('.hand-said');
    const coins = slip.getByLabel('Монеты', { exact: true });
    const send = slip.getByRole('button', { name: 'Передать' });
    const gold = phone.locator('.coin-gp b');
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
    await expect(said).toContainText('Нет подтверждения');
    await expect(coins).toHaveValue('5');
    await expect(gold).toHaveText('5');
    await send.click();
    await expect(said).toContainText('Отправлено на один лист');
    await expect(coins).toHaveValue('');
    expect(ids).toHaveLength(2);
    expect(ids[1]).toBe(ids[0]);
    await coins.fill('5');
    await send.click();
    await expect(gold).toHaveText('10');
    expect(ids).toHaveLength(3);
    expect(ids[2]).not.toBe(ids[0]);
    await phone.context().close();
  });
});
