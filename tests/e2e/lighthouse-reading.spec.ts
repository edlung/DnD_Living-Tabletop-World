import { expect, test, type Page } from '@playwright/test';
import { chooseBookPage } from './support/lighthouse-reading.ts';
import { makeLighthouseTable } from './support/lighthouse.ts';
import { closePages, freshPage } from './support/pages.ts';
import { openSheet } from './support/shell.ts';
import { SIGN_IN_CAMPAIGNS, SIGN_IN_ORIGIN } from './support/sign-in.ts';

test.use({ baseURL: SIGN_IN_ORIGIN, trace: 'off', screenshot: 'off' });
test.afterEach(closePages);

const atRest = (page: Page) =>
  expect(page.locator('html')).not.toHaveAttribute('data-folio-turn', /.+/);

test('the paper keeps its ink, figures and open page through navigation and a clock update', async ({
  browser,
}) => {
  test.setTimeout(180_000);
  const options = { baseURL: SIGN_IN_ORIGIN, locale: 'ru-RU' };
  const dm = await freshPage(browser, { ...options, viewport: { width: 1180, height: 820 } });
  const phone = await freshPage(browser, { ...options, viewport: { width: 390, height: 844 } });
  const table = await makeLighthouseTable(dm, SIGN_IN_CAMPAIGNS.lighthouseReading);
  await phone.goto(table.link);
  await phone.locator('.table-offer').getByRole('button', { name: /Ася/ }).click();
  const book = phone.locator('#sheet-player-book');
  const art = book.locator('.folio-portrait img');
  await expect(art).toBeVisible();
  const original = await art.elementHandle();
  await chooseBookPage(book, 'Место');
  await book.locator('.folio-companions .rail-member').first().waitFor();
  await atRest(phone);
  await chooseBookPage(book, 'Герой');
  await atRest(phone);
  expect(await art.evaluate((el, first) => el === first, original)).toBe(true);

  // A turn moves the ink with its opaque leaf. Record the animations which
  // actually start: checking opacity only after navigation misses the flash.
  const motion = await phone.evaluateHandle(() => {
    const names: string[] = [];
    document.addEventListener('animationstart', (event) => names.push(event.animationName), true);
    return names;
  });
  await phone.emulateMedia({ reducedMotion: 'no-preference' });
  await phone.locator('#dock-dice').click();
  await expect(phone.locator('#sheet-dice')).toBeVisible();
  await atRest(phone);
  await expect(phone.locator('#dock-player-book:visible')).toHaveCSS('color', 'rgb(48, 45, 37)');
  await phone.locator('#dock-player-book').click();
  await expect(art).toBeVisible();
  await atRest(phone);
  expect(await motion.jsonValue()).toContain('folio-single');
  expect(await motion.jsonValue()).not.toContain('sheet-rise');
  await expect(phone.locator('.lighthouse-scene[inert]')).toBeHidden();
  expect(await art.evaluate((el, first) => el === first, original)).toBe(true);

  await phone.emulateMedia({ reducedMotion: 'reduce' });
  await book.getByRole('button', { name: 'Навыки', exact: true }).click();
  const hero = phone.locator('.hero-dialog[open]');
  await phone.setViewportSize({ width: 1180, height: 820 });
  const close = await hero.locator('.hero-close').boundingBox();
  const history = await hero.getByRole('tab', { name: 'История' }).boundingBox();
  expect(history && close && history.x + history.width <= close.x).toBe(true);
  await phone.keyboard.press('Escape');
  await phone.setViewportSize({ width: 390, height: 844 });
  const before = (await motion.jsonValue()).length;
  await chooseBookPage(book, 'Дневник');
  await book.getByRole('button', { name: 'Хроника', exact: true }).click();
  const chronicle = phone.locator('.chronicle-dialog[open]');
  await chronicle.getByRole('button', { name: 'Что мы знаем' }).click();
  const entry = chronicle.locator('.known-entry[data-kind="npc"]').first();
  await expect(entry.locator('img')).toHaveCSS('object-position', '50% 0%');
  await expect
    .poll(() =>
      entry.evaluate(
        (el) =>
          (el.querySelector('.known-facts')?.getBoundingClientRect().width ?? 0) >=
          el.clientWidth - 1,
      ),
    )
    .toBe(true);
  await phone.keyboard.press('Escape');
  await expect(phone.locator('.chronicle-dialog[open]')).toHaveCount(0);
  expect(
    (await motion.jsonValue()).slice(before).filter((name) => name.startsWith('folio-')),
  ).toEqual([]);

  await openSheet(dm, 'Журнал');
  const journal = dm.locator('#sheet-journal');
  for (const width of [320, 820, 1180]) {
    await dm.setViewportSize({ width, height: 820 });
    await expect
      .poll(() =>
        journal.evaluate((el) => {
          const page = el.querySelector<HTMLElement>('.edition-manuscript');
          const panes = [...el.querySelectorAll('.journal-pane')].map((p) =>
            p.getBoundingClientRect(),
          );
          return (
            page !== null &&
            panes.length === 3 &&
            panes.every(
              (p, i) =>
                p.width >= page.clientWidth * 0.75 && p.top >= (panes[i - 1]?.bottom ?? p.top) - 1,
            )
          );
        }),
      )
      .toBe(true);
  }
  await openSheet(dm, 'Добавить в мир');
  const form = dm.locator('#sheet-add .hand-form').first();
  await expect(form).toBeVisible();
  await expect(form).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
  await expect(form).toHaveCSS('color', 'rgb(48, 45, 37)');

  await openSheet(dm, 'Время и погода');
  const clock = dm.locator('#sheet-time .tool-now').first();
  await expect(clock).toBeVisible();
  const originalTime = await clock.innerText();
  const line = await clock.elementHandle();
  await dm.getByLabel('Или сдвинуть на (часов)').fill('1');
  await dm.getByRole('button', { name: 'Сдвинуть время', exact: true }).click();
  await expect(clock).not.toHaveText(originalTime);
  expect(await clock.evaluate((el, first) => el === first, line)).toBe(true);
});
