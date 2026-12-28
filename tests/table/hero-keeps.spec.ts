import { expect, test, type Page } from '@playwright/test';

import { playHere, toPage } from './evening-steps.ts';
import { linkedPhone, openHero } from './hero-phone.ts';
import { closeThrow, landed, leaf, notesRead } from './phone-sheet.ts';
import { heroCode, openBook, press, seen, tab } from './the-book.ts';

/**
 * What two players missed on their phones on 2026-12-24: a critical blow with its double dice, one
 * press for one slot, a spell cast with one press and held by a throw, a page for one's own notes, a
 * name of one's own, what happened last time.
 */
test.use({ contextOptions: { reducedMotion: 'reduce' }, viewport: { width: 390, height: 844 } });

/** Every d20 of this page falls on `face` from now on; other dice fall as they do. */
const d20Falls = (page: Page, face: number): Promise<void> =>
  page.evaluate((n) => {
    const real = crypto.getRandomValues.bind(crypto);
    Object.defineProperty(crypto, 'getRandomValues', {
      configurable: true,
      value: (array: Uint32Array<ArrayBuffer>) =>
        array instanceof Uint32Array ? array.fill(n - 1) : real(array),
    });
  }, face);

test('a critical blow doubles the dice of its damage, once', async ({ page }) => {
  await notesRead(page);
  await page.goto('/#player-lighthouse-finn');
  const arm = page.locator('.weapon').first();
  const damage = arm.locator('.is-damage');
  const plain = await damage.innerText();
  const count = Number(/(\d+)к/.exec(plain)?.[1]);
  await d20Falls(page, 20);
  await arm.locator('.roll-pill').first().click();
  await landed(page);
  await expect(damage).toContainText(`${String(count * 2)}к`);
  await expect(damage).toContainText('крит');
  await damage.click();
  await expect(
    page.locator('.throw.is-done .roll-die, .throw.is-done [data-roll-result]').first(),
  ).toBeVisible({
    timeout: 20_000,
  });
  await closeThrow(page);
  // The next blow is another blow.
  await d20Falls(page, 11);
  await arm.locator('.roll-pill').first().click();
  await landed(page);
  await expect(damage).toHaveText(plain);
});

test('one press puts out one candle; a cast spell spends its own, and wounds try the hold', async ({
  page,
}) => {
  await notesRead(page);
  await page.goto('/#player-lighthouse-asya');
  const first = page.locator('.spell-book .slot[data-level="0"]');
  const dark = page.locator('.spell-book .slot.is-spent[data-level="0"]');
  await first.last().click();
  await expect(dark).toHaveCount(1);
  await first.last().click();
  await expect(dark).toHaveCount(2);
  await first.first().click();
  await expect(dark).toHaveCount(1);

  const spell = page.locator('.spell', { hasText: 'Благословение' });
  await spell.getByRole('button', { name: 'Сотворить' }).click();
  // Slots of two circles: the card asks which.
  await page.getByRole('dialog', { name: 'Какой ячейкой?' }).getByRole('button').nth(1).click();
  await expect(dark).toHaveCount(2);
  await expect(spell.locator('.cast-said')).toContainText('Вы держите это заклинание');
  await expect(page.locator('.cond-row')).toContainText('Держит: Благословение');

  const hurt = async (n: string) => {
    await page.locator('.vial.hp-open').click();
    await page.keyboard.type(n);
    await page.locator('.sheet-slot [data-kind="damage"]').click();
  };
  await hurt('6');
  const ask = page.locator('.focus-ask');
  await expect(ask).toContainText('Сл 10');
  await d20Falls(page, 1);
  await ask.getByRole('button', { name: 'Бросить' }).click();
  await landed(page);
  await expect(ask).toContainText('прервано');
  await expect(page.locator('.cond-row')).not.toContainText('Держит');
});

test('the diary keeps the player’s own notes and name; the book takes the name', async ({
  page,
  browser,
}) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  const errors = await openBook(page);
  await openHero(page, 'finn');
  const phone = await linkedPhone(browser, await heroCode(page));
  // The portrait leads to who the hero is.
  await phone.locator('.p-portrait').click();
  await expect(phone.locator('.story-of')).toBeInViewport();
  await phone.locator('[data-notes]').fill('Северин что-то прячет.');
  await phone.getByRole('button', { name: 'Дать герою своё имя' }).click();
  await phone.getByRole('dialog', { name: 'Имя героя' }).getByRole('textbox').fill('Лена Медная');
  await phone.getByRole('button', { name: 'Записать', exact: true }).click();
  await expect(phone.locator('.p-name h1')).toHaveText('Лена Медная');
  await expect(page.locator('.leaf.r .hero-page h2')).toHaveText('Лена Медная', {
    timeout: 20_000,
  });
  await phone.reload();
  await expect(phone.locator('.p-name h1')).toHaveText('Лена Медная');
  await leaf(phone, 'diary');
  await expect(phone.locator('[data-notes]')).toHaveValue('Северин что-то прячет.');
  // The master reads nothing of it.
  await expect(page.locator('.bk')).not.toContainText('Северин что-то прячет');

  // An evening's end leaves its story in the diary.
  await tab(page, 'gather');
  await press(page, '[data-act="g-begin"]');
  await toPage(page, 1, 1);
  await playHere(page);
  await tab(page, 'journal');
  await seen(page, '[data-act="evening-end"]').first().click();
  await expect(phone.locator('.hero-annals details')).toHaveCount(1, { timeout: 15_000 });
  expect(errors).toEqual([]);
  await phone.context().close();
});
