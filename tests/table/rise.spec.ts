import { expect, test, type Page } from '@playwright/test';

import { calm } from './fight-hand.ts';
import { waitForLinkedPhone } from './linked-phone.ts';
import { leaf } from './phone-sheet.ts';
import { heroCode, openBook, phoneAt, press, still, tab } from './the-book.ts';

/**
 * How a hero grows by choice (ADR 0123): at the fourth level the phone asks its player and the sheet
 * follows; the master chooses for whoever has no phone; and the two never disagree.
 */
test.use(calm);

const bonus = (sheet: Page, name: string) =>
  sheet.getByRole('button', { name: `Проверка: ${name}` });

/** The table at the fourth level, the first hero's page open. */
async function fourth(page: Page): Promise<void> {
  await tab(page, 'heroes');
  await press(page, '[data-act="level"][data-delta="1"]');
  await expect(page.locator('.leaf.l .level-row strong')).toHaveText('4');
  await still(page);
}

test('the phone asks what the hero grew by, and the book knows the answer', async ({
  page,
  browser,
}) => {
  const errors = await openBook(page);
  await tab(page, 'heroes');
  const phone = await phoneAt(browser, await heroCode(page), calm.contextOptions);
  await waitForLinkedPhone(phone);
  await expect(phone.locator('.rise-call')).toHaveCount(0);
  await fourth(page);
  await expect(page.locator('.leaf.l .rise-wait button')).toHaveCount(4);

  // The level comes from the table, and the question with it.
  const call = phone.locator('.rise-call');
  await expect(call).toContainText('4-й уровень', { timeout: 20_000 });
  await expect(bonus(phone, 'Сила')).toContainText('+3');
  await call.getByRole('button', { name: 'Выбрать' }).click();
  const slip = phone.getByRole('dialog', { name: 'Чем вырос герой' });
  await expect(slip.locator('.rise-kinds [aria-pressed="true"]')).toBeFocused();
  // The class's main ability stands there already; what it gives is said in numbers.
  await expect(slip.getByRole('button', { name: 'Сила 16, станет 18' })).toBeVisible();
  await expect(slip.locator('.rise-gain')).toContainText('бонус +3 → +4');
  await slip.getByRole('button', { name: 'Одарённый' }).click();
  await expect(slip.getByRole('button', { name: 'Записать' })).toBeDisabled();
  await slip.getByRole('button', { name: 'Характеристики' }).click();
  await slip.getByRole('button', { name: 'Записать' }).click();
  await expect(phone.locator('.keep-note')).toContainText('Записано: Сила +2');
  await expect(bonus(phone, 'Сила')).toContainText('+4');
  await expect(phone.locator('.rise-call')).toHaveCount(0);
  await expect(page.locator('.hero-page .rise-list')).toContainText('Сила +2', { timeout: 20_000 });
  await expect(page.locator('.hero-page .stats6')).toContainText('+4');
  await expect(page.locator('.leaf.l .rise-wait button')).toHaveCount(3);

  // The player thinks again: a level has one answer, and the book follows.
  await leaf(phone, 'diary');
  await phone.getByRole('button', { name: 'Передумать: 4-й уровень' }).click();
  await slip.getByRole('button', { name: 'Бдительный' }).click();
  await expect(slip.locator('.rise-gain')).toContainText('инициатива +1 → +3');
  await slip.getByRole('button', { name: 'Записать' }).click();
  await expect(phone.locator('.p-name')).toContainText('Инициатива +3');
  await expect(page.locator('.hero-page .rise-list')).toContainText('Бдительный', {
    timeout: 20_000,
  });
  expect(errors).toEqual([]);
  await phone.context().close();
});

test('the master chooses for a hero without a phone, and the phone that comes later has it', async ({
  page,
  browser,
}) => {
  const errors = await openBook(page);
  await fourth(page);
  const hp = page.locator('.hero-page .mend-row:not(.purse-row) b');
  const before = Number(/\d+/.exec(await hp.innerText())?.[0]);
  await press(page, '.hero-page [data-act="hero-rise"]');
  const slip = page.getByRole('dialog', { name: 'Герой вырос' });
  await slip.getByRole('button', { name: 'Телосложение 16' }).click();
  await slip.getByRole('button', { name: 'Телосложение 16, станет 17' }).click();
  await expect(slip.locator('.rise-gain')).toContainText(`хиты ${before} → ${before + 4}`);
  await page.keyboard.press('Escape');
  await expect(slip).toHaveCount(0);
  await expect(page.locator('.hero-page [data-act="hero-rise"]')).toBeFocused();
  await expect(hp).toContainText(`Хиты ${before} из ${before}`);

  await page.locator('.hero-page [data-act="hero-rise"]').click();
  await slip.getByRole('button', { name: 'Телосложение 16' }).click();
  await slip.getByRole('button', { name: 'Телосложение 16, станет 17' }).click();
  await slip.getByRole('button', { name: 'Записать' }).click();
  await expect(hp).toContainText(`Хиты ${before + 4} из ${before + 4}`);
  await expect(page.locator('.hero-page .rise-list')).toContainText('Телосложение +2');

  const phone = await phoneAt(browser, await heroCode(page), calm.contextOptions);
  await waitForLinkedPhone(phone);
  await expect(phone.locator('.hp-now')).toHaveText(String(before + 4), { timeout: 20_000 });
  await expect(phone.locator('.rise-call')).toHaveCount(0);

  // The master's later word reaches a sheet that is open, and says so there.
  await press(page, '.hero-page [data-act="hero-rise"]');
  await slip.getByRole('button', { name: 'Борец' }).click();
  await slip.getByRole('button', { name: 'Записать' }).click();
  await expect(phone.locator('.keep-note')).toContainText(
    'Мастер записал, чем вырос герой: Борец',
    {
      timeout: 20_000,
    },
  );
  await expect(phone.locator('.hp-now')).toHaveText(String(before));
  await expect(phone.locator('.features')).toContainText('Борец');
  expect(errors).toEqual([]);
  await phone.context().close();
});

test('a lower level sets the choice aside, and paper asks for one that is not made', async ({
  page,
}) => {
  await openBook(page);
  await fourth(page);
  await press(page, '.hero-page [data-act="hero-rise"]');
  await page.locator('.rise-editor [data-rise="keep"]').click();
  await expect(page.locator('.hero-page .stats6')).toContainText('+4');
  await press(page, '[data-act="level"][data-delta="-1"]');
  await expect(page.locator('.hero-page .stats6')).not.toContainText('+4');
  await expect(page.locator('.hero-page .rise-list')).toHaveCount(0);
  await press(page, '[data-act="level"][data-delta="1"]');
  await expect(page.locator('.hero-page .rise-list')).toContainText('Сила +2');

  await page.goto('/#print-lighthouse');
  const sheets = page.locator('.hero-sheet');
  await expect(sheets.first()).toContainText('18');
  await expect(sheets.first().locator('.ps-rise')).toHaveCount(0);
  await expect(sheets.nth(1).locator('.ps-rise')).toContainText('4-й уровень, на выбор');
});

test('the book’s word waits while the player writes, and nothing written is lost', async ({
  page,
  browser,
}) => {
  await openBook(page);
  await tab(page, 'heroes');
  const phone = await phoneAt(browser, await heroCode(page), calm.contextOptions);
  await waitForLinkedPhone(phone);
  await leaf(phone, 'bag');
  await phone.getByRole('button', { name: 'Записать находку' }).click();
  const slip = phone.locator('.player-sheet');
  await slip.locator('.found-name').fill('Ключ от башни');
  await fourth(page);
  // The level has come, and the slip lies where it lay.
  await phone.waitForTimeout(4_000);
  await expect(slip.locator('.found-name')).toHaveValue('Ключ от башни');
  await slip.locator('.is-primary').click();
  await expect(phone.locator('.p-name')).toContainText('4 уровень', { timeout: 15_000 });
  await expect(phone.locator('.items-panel')).toContainText('Ключ от башни');
  await phone.context().close();
});
