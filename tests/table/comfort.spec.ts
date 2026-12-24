import { expect, test, type Page } from '@playwright/test';

import { heroCode, openBook, phoneAt, press, tab } from './the-book.ts';
import { waitForLinkedPhone } from './linked-phone.ts';
import { hpNow, landed, leaf, levelUp } from './phone-sheet.ts';

/**
 * The hero's sheet at the table: hit points by a number with temporary ones, the class features with
 * their uses and rolls, both rests with Hit Point Dice, Heroic Inspiration, and the table's link in
 * words on the phone and in the master's book.
 */
test.use({ viewport: { width: 390, height: 844 } });

async function typeHp(page: Page, digits: string, kind: 'Урон' | 'Лечение' | 'Временные') {
  await page.locator('.hp-open').click();
  const sheet = page.getByRole('dialog', { name: 'Хиты' });
  await expect(sheet).toBeVisible();
  for (const d of digits) await sheet.locator(`[data-key="${d}"]`).click();
  await expect(sheet.locator('.keypad-value')).toHaveText(digits);
  await sheet.getByRole('button', { name: kind, exact: true }).click();
  await expect(sheet).toHaveCount(0);
}

test('a Fighter’s sheet: hit points by a number, Second Wind and both rests', async ({ page }) => {
  await page.goto('/#player-lighthouse-finn');
  await expect(page.locator('.p-name h1')).toBeVisible();
  const max = await hpNow(page);
  const vial = () =>
    page.locator('.vial').evaluate((el: HTMLElement) => Number(el.style.getPropertyValue('--k')));
  expect(await vial()).toBe(1);

  await typeHp(page, '12', 'Урон');
  expect(await hpNow(page)).toBe(max - 12);
  // The blood in the vial stands as high as life does.
  await expect.poll(vial).toBeCloseTo((max - 12) / max, 2);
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
  await leaf(page, 'diary');
  const inspiration = page.getByRole('button', { name: 'Вдохновение' });
  await inspiration.click();
  await expect(inspiration).toHaveAttribute('aria-pressed', 'true');
  await leaf(page, 'deeds');
  await page.getByRole('button', { name: 'Долгий отдых', exact: true }).click();
  const long = page.getByRole('dialog', { name: 'Долгий отдых' });
  await expect(long).toContainText('все кости хитов');
  await long.getByRole('button', { name: 'Отдохнуть' }).click();
  expect(await hpNow(page)).toBe(max);
  await expect(page.locator('.dice-left')).toContainText('кости хитов: 3 из 3');
  await page.reload();
  await leaf(page, 'diary');
  await expect(inspiration).toHaveAttribute('aria-pressed', 'true');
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
  await levelUp(page, 4);
  await levelUp(page, 5);
  await leaf(page, 'deeds');
  await expect(page.locator('[data-feature="memorize-spell"]')).toBeVisible();
  await expect(page.locator('[data-feature="arcane-recovery"]')).toContainText('до 3 кругов');
});

test('the phone and the book say whether they hear each other', async ({ page, browser }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  const errors = await openBook(page);
  const phones = page.locator('.gather > li', { hasText: 'Телефоны игроков' });
  await expect(phones.locator('h3 small')).toHaveText('пока никого');
  const code = await heroCode(page);
  const seat = page.locator('.leaf.r .hero-seat');
  await expect(seat).toContainText('не на связи');

  const phone = await phoneAt(browser, code);
  await waitForLinkedPhone(phone);
  await expect(phone.locator('.p-seat')).toHaveText('за столом');
  await expect(phone.locator('.tv-heard')).toBeHidden();
  await expect(seat).toHaveText('Телефон игрока на связи', { timeout: 10_000 });
  await tab(page, 'gather');
  await expect(phones.locator('h3 small')).toHaveText('на связи 1 из 4');
  await expect(phones.locator('.gather-phones li.is-here')).toHaveCount(1);

  // The phone loses the network: it says so and keeps saying it. (Offline rather than a route:
  // WebKit lets the built app's service worker carry the post past a route.)
  await phone.context().setOffline(true);
  await leaf(phone, 'skills');
  await phone.getByRole('button', { name: /^Атлетика/ }).click();
  await landed(phone);
  await expect(phone.locator('.player')).toHaveAttribute('data-link', 'down');
  await expect(phone.locator('.p-seat')).toHaveText('стол не слышит');
  await expect(phone.locator('.tv-heard')).toBeVisible();
  await expect(phone.locator('.tv-heard')).toHaveText(
    'Нет связи со столом: называйте результаты вслух',
  );
  expect(errors).toEqual([]);
  await phone.context().close();
});

test('the page in play says how many phones are heard', async ({ page, browser }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await openBook(page);
  const phone = await phoneAt(browser, await heroCode(page));
  await waitForLinkedPhone(phone);
  await tab(page, 'gather');
  await press(page, '[data-act="g-begin"]');
  const heard = page.getByRole('status', { name: /слышно героев — 1 из 4/ });
  await expect(heard).toBeVisible();
  await phone.context().close();
});

test('the level the master leads is said once', async ({ page, browser }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await openBook(page);
  const phone = await phoneAt(browser, await heroCode(page));
  await waitForLinkedPhone(phone);
  await leaf(phone, 'diary');
  const level = phone.locator('.player-level');
  await expect(level).toContainText('ведёт мастер', { timeout: 10_000 });
  expect((await level.innerText()).match(/3/g)).toHaveLength(1);
  await phone.context().close();
});
