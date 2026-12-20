/* global window, history -- browser callbacks. */
import assert from 'node:assert/strict';
import { expect } from '@playwright/test';
import { open as backup, download, load } from './verify-backup.mjs';
import { openTV } from './verify-stage.mjs';

const dock = 'dock-keepers';
const workshop = 'workshop-repairer';
const first = 'dock-keeper-a';
const second = 'dock-keeper-b';
const click = (page, control) => page.locator(control).click();
const row = (dm, id) => dm.locator(`[data-npc="${id}"]`);
const total = (dm, id, n) =>
  expect(row(dm, id).locator('[data-health-total]')).toHaveText('Здоровье ' + n);
const submit = (page) => click(page, '.adjust-hp [type=submit]');
const edit = (dm, id) => row(dm, id).locator('[data-change-health]').click();
const stats = (dm) => click(dm, '[data-battle-stats] summary');
async function battle(dm, fight = dock) {
  await openTV(dm);
  await click(dm, '[data-kind=battle]');
  await dm.locator('#cast-select select').selectOption(fight);
  await click(dm, '[data-private-battle]');
  await stats(dm);
}
async function amount(page, n) {
  await page.locator('.adjust-hp [name=amount]').fill(String(n));
  await submit(page);
  await expect(page.locator('.adjust-hp')).toHaveCount(0);
}
async function privateRecords(page) {
  await expect(page.locator('[data-npc]')).toHaveCount(0);
  assert.equal(
    await page.evaluate(
      () =>
        !window.EncounterHealth &&
        !history.state?.['ltw:offline:encounter-health:1'] &&
        !Object.keys(sessionStorage).some((k) =>
          /^ltw:offline:(?:battle:|projected|encounter-health:)/.test(k),
        ),
    ),
    true,
  );
}
async function changes(dm) {
  const b = (s) => click(dm, s);
  await battle(dm);
  await expect(dm.locator('[data-npc]')).toHaveCount(2);
  await edit(dm, first);
  await dm.locator('[name=amount]').fill('2.5');
  await expect(dm.locator('.adjust-hp button')).toBeDisabled();
  await b('[data-cancel-health]');
  await expect(dm.locator('[data-restart]')).toBeHidden();
  await edit(dm, first);
  await amount(dm, 7);
  await total(dm, first, '3 / 10');
  await expect(dm.locator('[data-restart]')).toBeVisible();
  await edit(dm, second);
  await amount(dm, 19);
  await total(dm, second, '0 / 10');
  await edit(dm, second);
  await expect(dm.getByRole('radio', { name: 'Лечение', exact: true })).toBeChecked();
  await amount(dm, 11);
  await total(dm, second, '10 / 10');
  await row(dm, second).locator('[data-undo-health]').click();
  await total(dm, second, '0 / 10');
  await total(dm, first, '3 / 10');
  await b('[data-move]');
  await dm.locator('[name=piece]').selectOption('3');
  await expect(dm.locator('[data-starting-stats]')).toContainText('3 / 10');
  await b('[data-cancel-move]');
  await b('[data-turn]');
  await dm.reload();
  await battle(dm);
  await total(dm, first, '3 / 10');
  await total(dm, second, '0 / 10');
  await expect(dm.locator('[data-undo-health]:visible')).toHaveCount(0);
  const popup = dm.waitForEvent('popup');
  await b('[data-project]');
  const tv = await popup;
  await expect(tv.locator('.battle-caption')).toContainText('Тэс');
  await privateRecords(tv);
  const prior = await tv.locator('#frame').innerHTML();
  await edit(dm, first);
  await amount(dm, 2);
  await total(dm, first, '1 / 10');
  await row(dm, first).locator('[data-undo-health]').click();
  await total(dm, first, '3 / 10');
  assert.equal(await tv.locator('#frame').innerHTML(), prior);
  await dm.locator('#cast-select select').selectOption(workshop);
  await b('[data-private-battle]');
  await stats(dm);
  await dm.evaluate(() => {
    window.saveEntry = history.replaceState;
    history.replaceState = () => {
      throw new Error('write rejected');
    };
  });
  await edit(dm, 'repairer');
  await amount(dm, 4);
  await expect(dm.locator('[data-health-warning]')).toBeVisible();
  await dm.evaluate(() => {
    history.replaceState = window.saveEntry;
  });
  await b('[data-retry-health]');
  await expect(dm.locator('[data-health-warning]')).toBeHidden();
  await total(dm, 'repairer', '18 / 22');
  assert.equal(await tv.locator('#frame').innerHTML(), prior);
  await b('[data-dismiss]');
  const opened = dm.waitForEvent('popup');
  await b('#player-open');
  const sheet = await opened;
  await expect(sheet.locator('#hero-hp')).toHaveText('24 / 24');
  await privateRecords(sheet);
  await sheet.close();
  await tv.close();
  await backup(dm, true);
  const copy = await download(dm);
  assert.equal(copy.version, 2);
  assert.deepEqual(copy.data.encounterHealth, {
    [dock]: { [first]: 3, [second]: 0 },
    [workshop]: { repairer: 18 },
  });
  assert.equal(copy.data.battles[dock].turn, 1);
  assert.ok(!JSON.stringify(copy.data.battles).includes('health'));
  return copy;
}

async function restore(dm, copy) {
  const b = (s) => click(dm, s);
  await backup(dm, true);
  const v1 = await download(dm);
  assert.equal(v1.version, 1);
  const bad = (data) => load(dm, { ...copy, data: { ...copy.data, encounterHealth: data } }, false);
  for (const variant of [
    {},
    null,
    [],
    { other: { [first]: 5 } },
    { [dock]: {} },
    { [dock]: { asya: 1 } },
    { [workshop]: { [first]: 2 } },
  ])
    await bad(variant);
  for (const n of [-1, 1.5, 10, 45, '3', null]) await bad({ [dock]: { [first]: n } });
  await load(dm, { ...copy, version: 1 }, false);
  await load(dm, copy, true);
  // One moved encounter and one with health only. Count a fight just once.
  await expect(dm.locator('[data-summary]')).toContainText('Встреч — 2');
  await expect(dm.locator('[data-summary]')).toContainText('Смотритель причала 3/10');
  await b('[data-cancel]');
  assert.deepEqual(await download(dm), v1);
  await load(dm, copy, true);
  await dm.evaluate(() => {
    history.replaceState = () => {
      throw new Error('test write rejection');
    };
  });
  await b('[data-restore]');
  await expect(dm.locator('[data-backup-status]')).toContainText('Не удалось записать');
  assert.deepEqual(await download(dm), v1);
  await dm.reload();
  await backup(dm, true);
  await load(dm, copy, true);
  await Promise.all([dm.waitForEvent('load'), b('[data-restore]')]);
  await battle(dm);
  await total(dm, first, '3 / 10');
  await total(dm, second, '0 / 10');
  dm.once('dialog', (dialog) => dialog.dismiss());
  await b('[data-restart]');
  await total(dm, second, '0 / 10');
  dm.once('dialog', (dialog) => dialog.accept());
  await b('[data-restart]');
  await total(dm, first, '10 / 10');
  await total(dm, second, '10 / 10');
  await expect(dm.locator('[data-restart]')).toBeHidden();
  await b('[data-dismiss]');
  await battle(dm, workshop);
  await total(dm, 'repairer', '18 / 22');
  await b('[data-dismiss]');
  await backup(dm, true);
  await load(dm, v1, true);
  await expect(dm.locator('[data-current]')).toContainText('18/22');
  await expect(dm.locator('[data-summary]')).toContainText('начальные значения');
  await Promise.all([dm.waitForEvent('load'), b('[data-restore]')]);
  await battle(dm, workshop);
  await total(dm, 'repairer', '22 / 22');
}

async function sheetActions(ctx, sheet, copy) {
  const player = await ctx.newPage(),
    other = await ctx.newPage();
  for (const p of [player, other]) await p.goto(sheet.href);
  await player.setViewportSize({ width: 320, height: 480 });
  const b = (s) => click(player, s);
  const hp = player.locator('#hero-hp');
  await b('[data-adjust-hp]');
  await amount(player, 31);
  await expect(hp).toHaveText('0 / 24');
  await b('[data-undo-hp]');
  await expect(hp).toHaveText('24 / 24');
  await expect(player.locator('[data-undo-hp]')).toBeHidden();
  await b('[data-hp="-1"]');
  await expect(hp).toHaveText('23 / 24');
  await expect(other.locator('#hero-hp')).toHaveText('23 / 24');
  await click(other, '[data-hp="-1"]');
  await expect(hp).toHaveText('22 / 24');
  await expect(player.locator('[data-undo-hp]')).toBeHidden();
  // The first window cannot save. A second window edits the same hero before retry.
  await player.evaluate(() => {
    const set = Storage.prototype.setItem;
    Storage.prototype.setItem = function (key, value) {
      if (key.endsWith('hp-asya') && !window.allowSave) throw new Error('quota');
      set.call(this, key, value);
    };
  });
  await b('[data-hp="-1"]');
  await expect(hp).toHaveText('21 / 24');
  await expect(player.locator('[data-retry]')).toBeVisible();
  await click(other, '[data-hp="-1"]');
  await expect(hp).toHaveText('20 / 24');
  await expect(player.locator('[data-undo-hp]')).toBeHidden();
  await player.evaluate(() => {
    window.allowSave = true;
  });
  await b('[data-retry]');
  await expect(other.locator('#hero-hp')).toHaveText('20 / 24');
  await expect(player.locator('[data-temporary]')).toBeHidden();
  await backup(player, false);
  const file = await download(player);
  assert.equal(file.version, 9);
  assert.equal(file.data.extras.sheetLife.asya.hp, 20);
  assert.ok(file.data.extras.sheetLife.asya.log.length > 0);
  const legacy = structuredClone(file);
  delete legacy.data.extras;
  legacy.version = 1;
  await load(player, legacy, true);
  await b('[data-cancel]');
  assert.ok(!JSON.stringify(file).includes('encounterHealth'));
  await load(player, copy, false);
  await expect(player.locator('[data-backup-status]')).toContainText('Файл мастера');
}
export async function checkHealth(browser, entry, sheet) {
  const options = {
    offline: true,
    reducedMotion: 'reduce',
    viewport: { width: 1280, height: 840 },
  };
  const a = await browser.newContext(options),
    b = await browser.newContext(options);
  const errors = [];
  for (const ctx of [a, b]) {
    ctx.setDefaultTimeout(9500);
    ctx.on('weberror', (e) => errors.push(e.error().message));
    ctx.on('request', (r) => {
      if (/^https?:/.test(r.url())) errors.push(r.url());
    });
  }
  try {
    const dm = await a.newPage(),
      target = await b.newPage();
    for (const p of [dm, target]) await p.goto(entry.href);
    const copy = await changes(dm);
    await restore(target, copy);
    await sheetActions(b, sheet, copy);
    assert.deepEqual(errors, []);
  } finally {
    await a.close();
    await b.close();
  }
}
