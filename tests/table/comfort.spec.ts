import { expect, test, type Page } from '@playwright/test';

import { waitForLinkedPhone } from './linked-phone.ts';

/**
 * Offline Stage 1350, the hero's card at the table: hit points by a number with temporary ones,
 * the class features with their uses and rolls, both rests with Hit Point Dice, Heroic
 * Inspiration, and the table's link in words on the phone and on the DM's TV miniature.
 */
test.use({ viewport: { width: 390, height: 844 } });

const hpNow = async (page: Page) => Number(await page.locator('.hp-now').textContent());

/** Throws whatever the press throws and returns the total once the dice have landed. */
async function landed(page: Page): Promise<number> {
  const total = page.locator('.throw.is-done [data-roll-result]');
  await expect(total).toHaveText(/^-?\d+$/, { timeout: 20_000 });
  const value = Number(await total.textContent());
  await page.getByRole('button', { name: 'Закрыть результат' }).click();
  return value;
}

async function typeHp(page: Page, digits: string, kind: 'Урон' | 'Лечение' | 'Временные') {
  await page.locator('.hp-open').click();
  const sheet = page.getByRole('dialog', { name: 'Хиты' });
  await expect(sheet).toBeVisible();
  for (const d of digits) await sheet.locator(`[data-key="${d}"]`).click();
  await expect(sheet.locator('.keypad-value')).toHaveText(digits);
  await sheet.getByRole('button', { name: kind, exact: true }).click();
  await expect(sheet).toHaveCount(0);
}

test('a Fighter’s card: hit points by a number, Second Wind and both rests', async ({ page }) => {
  await page.goto('/#player-lighthouse-finn');
  await expect(page.locator('.hero-name-plate h1')).toBeVisible();
  const max = await hpNow(page);

  await typeHp(page, '12', 'Урон');
  expect(await hpNow(page)).toBe(max - 12);
  await typeHp(page, '5', 'Временные');
  await expect(page.locator('.hp-temp')).toHaveText('+5 врем.');
  // Temporary hit points take the damage first; a smaller number does not replace them.
  await typeHp(page, '3', 'Временные');
  await expect(page.locator('.hp-temp')).toHaveText('+5 врем.');
  await typeHp(page, '7', 'Урон');
  await expect(page.locator('.hp-temp')).toHaveCount(0);
  expect(await hpNow(page)).toBe(max - 14);

  // Second Wind: one press rolls, heals and spends a use.
  const wind = page.locator('[data-feature="second-wind"]');
  await expect(wind.locator('.feature-uses')).toContainText('осталось 2 из 2');
  const before = await hpNow(page);
  await wind.getByRole('button', { name: /^Второе дыхание: 1к10\+3$/ }).click();
  const healed = await landed(page);
  expect(await hpNow(page)).toBe(Math.min(max, before + healed));
  await expect(wind.locator('.feature-uses')).toContainText('осталось 1 из 2');

  // A Short Rest: a Hit Point Die, then one Second Wind back.
  await typeHp(page, '9', 'Урон');
  await page.getByRole('button', { name: 'Короткий отдых', exact: true }).click();
  const rest = page.getByRole('dialog', { name: 'Короткий отдых' });
  await expect(rest).toContainText('Кости хитов: 3 из 3');
  const hurt = await hpNow(page);
  await rest.getByRole('button', { name: 'Бросить кость хитов' }).click();
  const die = await landed(page);
  expect(await hpNow(page)).toBe(Math.min(max, hurt + Math.max(1, die)));
  await expect(rest).toContainText('Кости хитов: 2 из 3');
  await rest.getByRole('button', { name: 'Отдых окончен' }).click();
  await expect(wind.locator('.feature-uses')).toContainText('осталось 2 из 2');
  await expect(page.locator('.dice-left')).toContainText('кости хитов: 2 из 3');

  // Heroic Inspiration stays through a Long Rest and a reload; the rest gives everything back.
  const inspiration = page.getByRole('button', { name: 'Вдохновение' });
  await inspiration.click();
  await expect(inspiration).toHaveAttribute('aria-pressed', 'true');
  await page.getByRole('button', { name: 'Долгий отдых', exact: true }).click();
  const long = page.getByRole('dialog', { name: 'Долгий отдых' });
  await expect(long).toContainText('все кости хитов');
  await long.getByRole('button', { name: 'Отдохнуть' }).click();
  expect(await hpNow(page)).toBe(max);
  await expect(page.locator('.dice-left')).toContainText('кости хитов: 3 из 3');
  await page.reload();
  await expect(page.getByRole('button', { name: 'Вдохновение' })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
});

test('the hit points’ sheet answers the keyboard and gives the focus back', async ({ page }) => {
  await page.goto('/#player-lighthouse-finn');
  const open = page.locator('.hp-open');
  await open.click();
  const sheet = page.getByRole('dialog', { name: 'Хиты' });
  await expect(sheet.getByRole('button', { name: 'Урон', exact: true })).toBeDisabled();
  await page.keyboard.press('4');
  await page.keyboard.press('2');
  await page.keyboard.press('Backspace');
  await expect(sheet.locator('.keypad-value')).toHaveText('4');
  await page.keyboard.press('Escape');
  await expect(sheet).toHaveCount(0);
  await expect(open).toBeFocused();
});

test('a Rogue’s Sneak Attack, a Cleric’s Channel Divinity and a Wizard’s recovery', async ({
  page,
}) => {
  await page.goto('/#player-lighthouse-tess');
  await page.getByRole('button', { name: /^Скрытая атака: \d+к6$/ }).click();
  expect(await landed(page)).toBeGreaterThan(0);

  await page.goto('/#player-lighthouse-asya');
  const channel = page.locator('[data-feature="channel-divinity"] .feature-uses');
  await expect(channel).toContainText('осталось 2 из 2');
  const spark = page.getByRole('button', { name: /^Божественная искра: / });
  await spark.click();
  await landed(page);
  await spark.click();
  await landed(page);
  await expect(channel).toContainText('осталось 0 из 2');
  await expect(spark).toBeDisabled();
  // A mark pressed again gives the use back.
  await channel.getByRole('button', { name: 'Вернуть использование' }).first().click();
  await expect(channel).toContainText('осталось 1 из 2');
  await expect(spark).toBeEnabled();

  await page.goto('/#player-lighthouse-mika');
  await expect(page.locator('[data-feature="arcane-recovery"]')).toContainText('до 2 кругов');
  await page.getByRole('button', { name: 'Уровень выше' }).click();
  await page.getByRole('button', { name: 'Уровень выше' }).click();
  await expect(page.locator('[data-feature="memorize-spell"]')).toBeVisible();
  await expect(page.locator('[data-feature="arcane-recovery"]')).toContainText('до 3 кругов');
});

test('the phone and the book say whether they hear each other', async ({ page, browser }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/#dm-lighthouse');
  await page.locator('.bookmark[data-part="heroes"]').click();
  const link = (await page.locator('.hero-page svg.qr').first().getAttribute('data-link')) ?? '';
  const badge = page.locator('.monitor-phones');
  await expect(badge).toHaveAttribute('data-state', 'quiet');

  const phoneContext = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const phone = await phoneContext.newPage();
  await phone.goto(`/${link.slice(link.indexOf('#'))}`);
  await waitForLinkedPhone(phone);
  await expect(phone.locator('.tv-heard')).toBeHidden();
  await expect(badge).toHaveAttribute('data-state', 'ok', { timeout: 10_000 });
  await expect(badge).toHaveAttribute('aria-label', /слышно героев — 1 из 4/);

  // The phone loses the network: it says so and keeps saying it. (Offline rather than a route:
  // WebKit lets the built app's service worker carry the post past a route.)
  await phoneContext.setOffline(true);
  await phone.getByRole('button', { name: /^Атлетика/ }).click();
  await landed(phone);
  await expect(phone.locator('.player')).toHaveAttribute('data-link', 'down');
  await expect(phone.locator('.tv-heard')).toHaveText(
    'Нет связи со столом: называйте результаты вслух',
  );
  await phoneContext.close();
});
