/* global window, history -- Offline book, sheet and display callbacks. */
import assert from 'node:assert/strict';
import { expect } from '@playwright/test';
import { download, load, open as backup } from './verify-backup.mjs';

const click = (page, selector) => page.locator(selector).click();
const close = (page) => click(page, '[data-dismiss]');
const desk = (page) => click(page, '[data-action=desk]');
const save = async (page) => {
  await Promise.all([page.waitForEvent('load'), click(page, '[data-restore]')]);
};
async function fits(page) {
  assert.ok(
    await page.locator('#panel').evaluate((panel) => panel.scrollWidth <= panel.clientWidth + 1),
  );
}
async function records(dm) {
  const b = (s) => click(dm, s);
  await dm.keyboard.press('m');
  await expect(dm.locator('.desk-banner')).toContainText('Ваш стол на празднике');
  await b('[data-got-it]');
  await b('[data-sound]');
  await expect(dm.locator('[data-sound]')).toContainText('Выключить');
  await b('[data-sound]');
  await dm.locator('[data-decision] textarea').fill('Закрытое решение <b>только мастер</b>');
  await b('[data-decision] [type=submit]');
  await expect(dm.locator('.save-status')).toContainText('сохранена');
  await b('[data-mode=story]');
  await expect(dm.locator('.threads article')).toHaveCount(12);
  await b('[data-recorded]');
  await expect(dm.locator('.threads article')).toHaveCount(1);
  await dm.locator('[data-path="0"]').selectOption('0');
  await expect(dm.locator('.effect')).toContainText('→');
  await expect(dm.locator('.threads p b')).toHaveCount(0);
  await dm.locator('[data-cast-filter]').first().click();
  await fits(dm);
  await b('[data-mode=evening]');
  await dm.locator('[data-task] input').fill('Вернуть фонарь');
  await b('[data-task] button');
  await b('[data-done]');
  await expect(dm.locator('[data-done]')).toBeChecked();
  await dm.locator('[data-evening] textarea').fill('Первый вечер. Курс на маяк.');
  await dm.locator('[data-evening] select').selectOption('1');
  await b('[data-history]');
  await expect(dm.locator('[data-export]')).toBeDisabled();
  await b('[data-pending] button');
  await expect(dm.locator('[data-evening] select')).toHaveValue('1');
  await b('[data-evening] button');
  await expect(dm.locator('[data-nights]')).toContainText('Курс на маяк');
  await fits(dm);
  await dm.reload();
  await desk(dm);
  await expect(dm.locator('.desk-help')).not.toHaveAttribute('open', '');
  await b('[data-continue]');
  await desk(dm);
  await expect(dm.locator('[data-check]')).toBeVisible();
  await fits(dm);
}
async function battle(dm) {
  const b = (s) => click(dm, s);
  await b('[data-fight]');
  await b('[data-private-battle]');
  await b('[data-order] summary');
  await b('[data-down="1"]');
  await dm.locator('[data-state="0"]').fill('Тайное состояние');
  await dm.locator('[data-state="0"]').press('Enter');
  await b('[data-skip]');
  await expect(dm.locator('.queue-row.current')).toContainText('Ася');
  await b('[data-previous-turn]');
  await expect(dm.locator('.queue-row.current')).toContainText('Финн');
  await fits(dm);
  const token = dm.locator('.battle-token').first();
  const start = await token.getAttribute('style');
  await b('[data-move]');
  await dm.locator('.move-square').nth(22).click();
  await b('[data-confirm-move]');
  await expect(token).not.toHaveAttribute('style', start);
  await b('[data-turn]');
  await b('[data-rewind]');
  await expect(token).toHaveAttribute('style', start);
  await expect(dm.locator('.queue-row.current')).toContainText('Ася');
  await expect(dm.locator('[data-rewind]')).toBeDisabled();
  await close(dm);
  await expect(dm.locator('.desk-board')).toContainText('Тайное состояние');
  await b('[data-history]');
  const copy = await download(dm);
  assert.equal(copy.version, 3);
  const { initiative, trail } = copy.data.extras;
  assert.equal(trail.paths[0], 0);
  assert.equal(trail.tasks[0].done, true);
  assert.equal(trail.nights[0].scene, 1);
  assert.equal(initiative['dock-keepers'].states[0], 'Тайное состояние');
  const bad = structuredClone(copy);
  bad.data.extras.initiative['dock-keepers'].order[0] = 2;
  await load(dm, bad, false);
  bad.data.extras = { trail: { ...trail, paths: { 0: 999 } } };
  await load(dm, bad, false);
  await load(dm, copy, true);
  await save(dm);
  await desk(dm);
  await expect(dm.locator('.desk-board')).toContainText('Тайное состояние');
  await dm.locator('[data-decision] textarea').fill('Ошибочная запись');
  await b('[data-decision] [type=submit]');
  await expect(dm.locator('.save-status')).toContainText('сохранена');
  await b('[data-undo-last]');
  await expect(dm.locator('[data-file]')).toContainText('Запись решения');
  await expect(dm.locator('[data-review]')).toBeVisible();
  await save(dm);
  await desk(dm);
  await expect(dm.locator('[data-decision] textarea')).toHaveValue('');
  await expect(dm.locator('.desk-board')).toContainText('Тайное состояние');
  return copy;
}
async function privateWindow(page) {
  assert.equal(
    await page.evaluate(
      () =>
        !history.state?.['ltw:offline:points:master'] &&
        !history.state?.['ltw:offline:initiative:1'] &&
        !window.TableTrail &&
        !window.TableDesk,
    ),
    true,
  );
  await expect(page.locator('body')).not.toContainText(
    /Закрытое решение|Тайное состояние|Вернуть фонарь/,
  );
}
async function display(dm) {
  const b = (s) => click(dm, s);
  await b('[data-map]');
  await expect(dm.locator('[data-focus-map]')).toBeHidden();
  const opened = dm.waitForEvent('popup');
  await b('[data-project]');
  const tv = await opened;
  const map = tv.locator('.frame-map');
  await expect(map).toBeVisible();
  await privateWindow(tv);
  await expect(tv.locator('.map-spot')).toBeHidden();
  await expect(map).toHaveAttribute('data-zoom', '1');
  await dm.locator('#cast-preview .frame-map').press('ArrowRight');
  await b('[data-in]');
  await expect(map).toHaveAttribute('data-zoom', '2');
  await expect(tv.locator('.map-spot')).toBeVisible();
  for (const [width, height] of [
    [375, 780],
    [1200, 700],
  ]) {
    await tv.setViewportSize({ width, height });
    await expect
      .poll(() =>
        tv.locator('.map-spot').evaluate((pin) => {
          const img = pin.parentElement.querySelector('img');
          const x = pin.getBoundingClientRect(),
            box = img.getBoundingClientRect();
          const w = Math.min(box.width, (box.height * img.naturalWidth) / img.naturalHeight);
          return Math.abs((x.left + x.width / 2 - box.left - box.width / 2) / w - 0.04);
        }),
      )
      .toBeLessThan(0.002);
  }
  assert.equal(
    await tv.evaluate(
      () =>
        window.MapFocus.valid({ type: 'spot', x: 0, y: 0, zoom: 4, marked: true }) ||
        window.MapFocus.valid({ type: 'spot', x: 0, y: 0, zoom: 2, marked: true, note: 'private' }),
    ),
    false,
  );
  await b('[data-unpin]');
  await expect(tv.locator('.map-spot')).toBeHidden();
  await b('[data-kind=event]');
  await b('[data-project]');
  await expect(map).toHaveCount(0);
  await b('[data-kind=map]');
  await expect(dm.locator('[data-focus-map]')).toBeHidden();
  await b('[data-kind=battle]');
  await b('[data-project]');
  await expect(tv.locator('.battle-view')).toBeVisible();
  await privateWindow(tv);
  await close(dm);
  return tv;
}
async function shared(dm, tv) {
  const opened = dm.waitForEvent('popup');
  await click(dm, '[data-player]');
  const sheet = await opened;
  await privateWindow(sheet);
  const results = [];
  for (let i = 0; i < 2; i++) {
    await click(sheet, '#dice-open');
    await sheet.locator('[name=skill]').selectOption('perception');
    await sheet.getByLabel('Всем на ТВ').check();
    // Keep the result open while switching among three browser windows. The
    // default auto-hide duration is covered separately in verify-public-rolls.
    await sheet.locator('[name=duration]').selectOption('15000');
    await click(sheet, '#roll-form [type=submit]');
    // The sheet acknowledges the TV after it has rendered, across two window
    // hops. Wait for that exact phase and capture the total before it clears.
    const [value] = await Promise.all([
      tv
        .locator('#throw:not([hidden]) [data-roll-result][data-total]')
        .getAttribute('data-total', { timeout: 15000 }),
      expect(sheet.locator('[data-roll-route]')).toHaveAttribute('data-phase', 'visible', {
        timeout: 15000,
      }),
    ]);
    assert.match(value, /^-?\d+$/);
    await expect(sheet.locator('[data-roll-result]')).toHaveAttribute('data-total', value);
    results.push(value);
    await click(tv, '[data-next-throw]');
    await click(sheet, '.end-throw');
  }
  await expect(dm.locator('[data-desk-rolls] button')).toHaveCount(2);
  await click(dm, '[data-check]');
  await dm.locator('.shared-check select').selectOption('1');
  await click(dm, '[data-public-check]');
  await expect(dm.locator('[name=total]')).toHaveValue(results[0]);
  await click(dm, '#roll-form [type=submit]');
  await expect(dm.locator('[data-desk-rolls] button')).toHaveCount(1);
  await click(dm, '[data-desk-rolls] button');
  await expect(dm.locator('[name=total]')).toHaveValue(results[1]);
  await click(dm, '#roll-form [type=submit]');
  await expect(dm.locator('[data-desk-rolls] button')).toHaveCount(0);
  await expect(dm.locator('[data-recent-check]')).toContainText('С ТВ');
  await click(dm, '[data-hide]');
  await expect(tv.locator('.frame-idle')).toBeVisible();
  await privateWindow(tv);
}
async function satchel(page, book) {
  const b = (s) => click(page, s);
  await b('[data-kit]');
  await fits(page);
  const fill = page.locator('[data-new-item] [name=title]');
  for (const type of ['supply', 'ability']) {
    await page.locator('[name=kind]').selectOption(type);
    await fill.fill(type === 'ability' ? 'Вдохновение' : 'Семена');
    await b('[data-new-item] button');
    await expect(fill).toHaveValue('');
  }
  const count = page.locator('[data-stock="1"] output');
  await b('[data-stock="1"] [data-loss]');
  await expect(count).toHaveText('0');
  await expect(page.locator('[data-stock="1"] [data-loss]')).toBeDisabled();
  await page.locator('textarea').fill('Секрет Аси');
  await close(page);
  await backup(page, false);
  await expect(page.locator('[data-export]')).toBeDisabled();
  await b('[data-pending] button');
  await expect(page.locator('textarea')).toHaveValue('Секрет Аси');
  await b('[data-personal-notes] .solid');
  await expect(page.locator('[data-personal-notes] span')).toHaveText('Сохранено');
  await close(page);
  await b('#choose-hero');
  await b('[data-hero=finn]');
  await b('[data-kit]');
  await expect(page.locator('textarea')).toHaveValue('');
  await expect(page.locator('.stock')).toHaveCount(1);
  await close(page);
  await backup(page, false);
  const copy = await download(page);
  assert.equal(copy.version, 3);
  assert.equal(copy.data.extras.asya.notes, 'Секрет Аси');
  assert.equal(Object.hasOwn(copy.data.extras, 'finn'), false);
  await load(page, book, false);
  const bad = structuredClone(copy);
  bad.data.extras.asya.items[0].count = -1;
  await load(page, bad, false);
  const { selected, party } = copy.data;
  await load(page, { ...copy, version: 1, data: { selected, party } }, true);
  await save(page);
  await backup(page, false);
  assert.equal((await download(page)).version, 1);
  await b('.recovery summary');
  await page.locator('[data-points] button').first().click();
  await expect(page.locator('[data-summary]')).toContainText('рюкзаке');
  await save(page);
  await backup(page, false);
  assert.deepEqual(await download(page), copy);
}
export async function checkEvening(browser, entry, playerEntry) {
  const context = await browser.newContext({
    offline: true,
    reducedMotion: 'reduce',
    viewport: { width: 360, height: 740 },
  });
  const errors = [];
  context.on('weberror', (e) => errors.push(e.error().message));
  context.on('request', (req) => {
    if (/^https?:/i.test(req.url())) errors.push(req.url());
  });
  context.setDefaultTimeout(7500);
  try {
    const dm = await context.newPage();
    await dm.goto(entry.href);
    await expect(dm.locator('[data-action=desk]')).toBeVisible();
    await records(dm);
    await dm.setViewportSize({ width: 1120, height: 780 });
    const book = await battle(dm);
    const tv = await display(dm);
    await shared(dm, tv);
    const page = await context.newPage();
    await page.goto(playerEntry.href);
    await page.setViewportSize({ width: 320, height: 570 });
    await satchel(page, book);
    assert.deepEqual(errors, []);
  } finally {
    await context.close();
  }
}
