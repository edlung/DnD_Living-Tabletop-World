/* global window, document */
import assert from 'node:assert/strict';
import { expect } from '@playwright/test';
import { withDevices } from './verify-devices.mjs';
import { open, load, download } from './verify-backup.mjs';

export function protocol() {
  const r = globalThis.SightRules;
  assert.ok(r, 'An attack needs the current line and weapon range');
  const field = (tiles = {}, end = 28, extra = []) => {
    const cells = Array.from({ length: 80 }, (_, i) => tiles[i] ?? 0).join('');
    const pieces = [21, end, ...extra].map(r.point);
    return { pieces, sight: { cells, ray: null } };
  };
  const ray = (tiles, end, extra, weather) => r.trace(field(tiles, end, extra), 0, 1, weather);
  const plan = (ft, k, adv = 0) => r.plan(ray({}, 21 + ft / 5), k, adv);
  assert.equal(plan(5, 'melee').blocked, false);
  assert.equal(plan(10, 'melee').blocked, true);
  assert.equal(plan(10, 'reach').blocked, false);
  assert.equal(plan(20, 'throw').adv, 0);
  assert.equal(plan(25, 'throw').adv, -1);
  assert.equal(plan(25, 'throw', 1).adv, 0);
  assert.equal(plan(25, 'throw', -1).adv, -1);
  assert.equal(plan(35, 'bow').adv, 0);
  assert.equal(plan(35, 'short').blocked, true);
  assert.equal(plan(30, 'short').adv, -1);
  assert.equal(r.assess(60, ray(), 'throw', 0).adv, -1);
  assert.equal(r.assess(61, ray(), 'throw', 0).blocked, true);
  const effect = { ability: 'dex', weapon: 'd6', range: 'bow' };
  assert.ok(globalThis.EffectRules.valid(effect));
  for (const invalid of [
    { range: 'bow' },
    { ...effect, range: 'toString' },
    { ...effect, range: 30 },
  ])
    assert.equal(globalThis.EffectRules.valid(invalid), false);
  const close = r.paths(field({}, 28, [22]), 0, [{ index: 1 }, { index: 2 }]);
  assert.ok(close[0].ray.near);
  assert.equal(r.plan(close[0].ray, 'bow', 1).adv, 0);
  assert.equal(r.plan(close[0].ray, 'melee', 0).blocked, true);
  assert.equal(plan(5, 'throw').ranged, false);
  assert.equal(r.plan({ ...ray(), near: true }, 'bow', 0).adv, -1);
  assert.equal(r.plan(ray({}, 28, [], { aim: true }), 'bow', 0).adv, -1);
  assert.equal(r.plan(ray({}, 28, [], { sight: 35 }), 'bow', 0).blocked, false);
  assert.equal(r.plan(ray({}, 28, [], { sight: 30 }), 'bow', 0).blocked, true);
  assert.equal(r.plan(ray({ 23: 1, 25: 2, 28: 1 }), 'bow', 0).bonus, 5);
  assert.equal(r.plan(ray({ 23: 1, 26: 1 }), 'bow', 0).bonus, 2);
  assert.ok(r.plan(ray({ 28: 3 }), 'bow', 0).blocked);
  assert.ok(r.plan(ray({ 24: 4 }), 'bow', 0).blocked);
  assert.equal(ray({}, 28, [25]).level, 1);
  assert.equal(ray({ 22: 4 }, 43).level, 0, 'One corner grazed');
  assert.equal(ray({ 22: 4, 31: 4 }, 43).level, 4, 'Two opaque sides');
  assert.equal(ray({ 21: 1 }).level, 0, 'Attacker cover does not protect the target');
  for (let i = 0; i < 80; i++)
    for (let j = 0; j < 80; j++) {
      if (i === j) continue;
      const a = r.point(i),
        b = r.point(j);
      assert.equal(r.index(a), i);
      const line = r.walk(i, j);
      assert.deepEqual(line, r.walk(j, i).reverse());
      assert.equal(line[0], i);
      assert.equal(line.at(-1), j);
      assert.equal(r.distance(i, j), Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y)) * 5);
    }
}

const click = (x, s) => x.locator(s).first().click();
const field = (x, k) => x.locator('.strike [name=' + k + ']');
const measure = (x, k) => x.locator('[data-sight-' + k + ']');
const strike = (x, k) => x.locator('[data-strike-' + k + ']');
const see = (x, k, text) => expect(measure(x, k)).toContainText(text, { timeout: 8500 });
const close = (x) => click(x, '[data-dismiss]');
const fight = async (dm) => {
  for (const s of ['[data-action=cast]', '[data-kind=battle]', '[data-private-battle]'])
    await click(dm, s);
};
async function solo(device, sheet) {
  const x = await device(320, 568, true);
  await x.goto(sheet.href);
  await click(x, '#weapons summary');
  await strike(x, 'local').click();
  await field(x, 'ac').fill('11');
  await click(x, '.strike summary');
  await field(x, 'distance').fill('35');
  await expect(strike(x, 'roll')).toBeDisabled();
  await field(x, 'distance').fill('5');
  await field(x, 'cover').selectOption('3');
  await expect(strike(x, 'roll')).toBeDisabled();
  await field(x, 'cover').selectOption('2');
  await expect(strike(x, 'preview')).toContainText('Против защиты 16');
  await field(x, 'first').fill('1');
  await strike(x, 'roll').click();
  await expect(x.locator('.strike-verdict')).toContainText('Промах');
  await x.close();
}
async function restored(device, entry, copy) {
  assert.equal(copy.version, 28);
  const x = await device(390, 844, true);
  await x.goto(entry.href);
  await open(x, true);
  const fightId = 'dock-keepers';
  const { cells } = copy.data.battles[fightId].sight;
  assert.equal(cells.slice(24, 26), '12');
  const wall = structuredClone(copy);
  wall.data.battles[fightId].sight.cells = cells.slice(0, 21) + '4' + cells.slice(22);
  await load(x, wall, false);
  const invalid = structuredClone(copy);
  invalid.data.battles[fightId].sight.ray = [3, 3];
  await load(x, invalid, false);
  const broken = structuredClone(copy);
  broken.data.extras.strikes[0].path.ray.level = 1;
  await load(x, broken, false);
  await load(x, copy, true);
  await Promise.all([x.waitForEvent('load'), click(x, '[data-restore]')]);
  await fight(x);
  await see(x, 'caption', '35 фт · Укрытие +5');
  await measure(x, 'open').click();
  await see(x, 'summary', 'Три четверти');
  await fit(x);
  await x.close();
}
async function fit(x) {
  const bad = await x.evaluate(() => {
    const d = document.querySelector('dialog.sight[open]');
    return [d, ...d.querySelectorAll('button,select,.sg-grid b')]
      .filter((n) => {
        if (!n.offsetHeight) return false;
        const size = n.closest('.sg-grid') ? (n.tagName === 'B' ? 16 : 25) : 40;
        return n.scrollWidth > n.clientWidth + 2 || n.offsetHeight < size || n.offsetWidth < size;
      })
      .map((n) => [
        n.tagName,
        n.textContent.slice(0, 14),
        n.offsetWidth,
        n.offsetHeight,
        n.scrollWidth,
      ]);
  });
  assert.deepEqual(bad, []);
}
async function markField(dm, tv) {
  const sd = (k) => measure(dm, k).click(),
    brush = (k) => click(dm, '[data-brush="' + k + '"]'),
    mark = (i) => sd('square="' + i + '"');
  await sd('open');
  await fit(dm);
  await brush(4);
  await mark(21);
  await see(dm, 'message', 'Сначала переместите');
  await mark(24);
  await see(dm, 'summary', 'Обзор закрыт');
  await sd('close');
  await sd('open');
  await see(dm, 'summary', 'Без укрытия');
  await brush(1);
  await mark(24);
  await brush(2);
  await mark(25);
  await brush(4);
  await mark(45);
  await sd('clear');
  await see(dm, 'summary', 'Без укрытия');
  await sd('undo');
  await see(dm, 'summary', 'Три четверти');
  await measure(dm, 'share').check();
  await sd('save');
  await see(dm, 'caption', '35 фт · Укрытие +5');
  await expect(measure(tv, 'caption')).toHaveCount(0);
  await click(dm, '[data-piece="3"]');
  await dm.locator('.move-square').nth(45).click();
  await expect(dm.locator('[data-destination]')).toContainText('Стена');
  await expect(dm.locator('[data-confirm-move]')).toBeDisabled();
  await click(dm, '[data-cancel-move]');
  await click(dm, '[data-project]');
  await see(tv, 'caption', '35 фт · Укрытие +5');
}
async function sky(dm, sky, screen) {
  const result = await dm.evaluate(
    async ([k, screen]) => {
      const B = window.BookInventory;
      const value = { ...window.WeatherRules.preset(k), screen };
      const error = await B.commit(window.QuestRules.heroes[0], {
        type: 'weather',
        op: 'set',
        rev: B.state().adventure?.weather?.seq ?? 0,
        tick: 0,
        value,
      });
      window.TableLAN.refresh();
      return error;
    },
    [sky, screen],
  );
  assert.equal(result, null);
}
async function inviteBeforeMove(dm, q) {
  await strike(dm, 'open').click();
  await strike(dm, 'invite').click();
  await expect(strike(q, 'seat')).toBeVisible({ timeout: 8500 });
  const token = await dm.evaluate(() => window.StrikeBook.packet().finn.offer.token);
  await strike(dm, 'close').click();
  return async () => {
    await expect(strike(q, 'seat')).toBeHidden({ timeout: 8500 });
    assert.equal(
      await dm.evaluate(
        (token) =>
          window.BookInventory.commit(
            'finn',
            { type: 'strike', token, target: 3, weapon: 2 },
            '7'.repeat(32),
          ),
        token,
      ),
      'strikeExpired',
    );
  };
}
async function live(dm, p, q, tv) {
  await click(p, '[data-lan-feed]');
  await see(p, 'peek', '35 фт · Укрытие +5');
  await measure(p, 'peek').click();
  await fit(p);
  await measure(p, 'to').selectOption('4');
  await expect(measure(tv, 'caption')).toContainText('№1 → №4');
  await measure(p, 'follow').click();
  await expect(measure(p, 'to')).toHaveValue('3');
  const checkExpired = await inviteBeforeMove(dm, q);
  await click(dm, '[data-piece="3"]');
  await dm.locator('.move-square').nth(23).click();
  await click(dm, '[data-confirm-move]');
  await see(p, 'summary', '10 фт');
  await checkExpired();
  await see(tv, 'caption', '10 фт · Без укрытия');
  await click(dm, '[data-rewind]');
  await see(p, 'summary', '35 фт');
  await see(tv, 'caption', 'Укрытие +5');
  await sky(dm, 'storm', false);
  await see(p, 'summary', 'Видимость 30 фт');
  await see(p, 'peek', 'Вне видимости');
  await see(dm, 'caption', 'Вне видимости');
  await see(tv, 'caption', 'Укрытие +5');
  await strike(dm, 'open').click();
  await field(dm, 'weapon').selectOption('2');
  await expect(strike(dm, 'roll')).toBeDisabled();
  await strike(dm, 'close').click();
  await sky(dm, 'storm', true);
  await see(tv, 'caption', 'Вне видимости');
  await sky(dm, 'clear', false);
  await see(p, 'summary', 'Цель видна');
  await see(tv, 'caption', 'Укрытие +5');
}
async function attack(dm, q) {
  const a = (k) => strike(dm, k).click();
  await a('open');
  await see(dm, 'check', 'Вне дальности');
  await expect(strike(dm, 'roll')).toBeDisabled();
  await measure(dm, 'switch').click();
  await see(dm, 'check', '11 + 5 = 16');
  await click(dm, '.strike summary');
  await field(dm, 'adv').selectOption('1');
  await see(dm, 'check', 'погашены');
  await field(dm, 'adv').selectOption('0');
  await a('invite');
  await strike(q, 'seat').click();
  await see(q, 'check', 'Вне дальности');
  await expect(strike(q, 'roll')).toBeDisabled();
  const refused = await dm.evaluate(async () => {
    const { token } = window.StrikeBook.packet().finn.offer;
    const cmd = { type: 'strike', token, target: 3, weapon: 1 };
    const send = (c) => window.BookInventory.commit('finn', c, 'd'.repeat(32));
    return [
      await send(cmd),
      await send({ ...cmd, ray: { level: 0 } }),
      window.StrikeJournal.read().length,
    ];
  });
  assert.deepEqual(refused, ['strikeBlocked', 'invalid', 0]);
  await measure(q, 'switch').click();
  await see(q, 'check', 'Дальняя дистанция · Помеха');
  await expect(strike(q, 'roll')).toBeInViewport({ ratio: 1 });
  await expect(measure(q, 'check')).not.toContainText('Защита 11');
  await dm.evaluate(() => {
    const bag = [19, 11];
    window.StrikeView.random = (n) => (n === 20 ? bag.shift() : 2);
  });
  await strike(q, 'roll').click();
  await expect(q.locator('.strike-verdict')).toContainText('35 фт · Помеха · Укрытие +5', {
    timeout: 8500,
  });
  await expect(dm.locator('.strike-verdict')).toContainText('Ровно по защите');
  const [row] = await dm.evaluate(() => window.StrikeJournal.read());
  assert.deepEqual(
    [row.path.kind, row.path.ray.at, row.roll.ac, row.roll.adv, row.roll.dice],
    ['throw', 25, 16, -1, [19, 11]],
  );
  await a('apply');
  await expect(q.locator('.strike-verdict')).toContainText('Урон применён', { timeout: 8500 });
  await expect(dm.locator('[data-vitals="3"]')).toHaveText('5 / 10');
  await strike(q, 'close').click();
  await a('close');
}
async function blocked(dm, p, tv) {
  const sd = (k) => measure(dm, k).click();
  await sd('open');
  await click(dm, '[data-brush="4"]');
  await sd('square="23"');
  await see(dm, 'summary', 'Обзор закрыт');
  await see(tv, 'caption', 'Укрытие +5');
  await sd('save');
  await see(tv, 'caption', 'Обзор закрыт');
  await see(p, 'summary', 'Стена · Г3');
  await strike(dm, 'open').click();
  await field(dm, 'weapon').selectOption('2');
  await see(dm, 'check', 'Линия перекрыта');
  await expect(strike(dm, 'roll')).toBeDisabled();
  await strike(dm, 'close').click();
  await sd('open');
  await click(dm, '[data-brush="0"]');
  await sd('square="23"');
  await sd('save');
  await see(tv, 'caption', 'Укрытие +5');
}
export async function checkSight(browser, entry, sheet) {
  const { launch } = await import(new URL('lighthouse.mjs', entry).href);
  protocol();
  await withDevices(launch, browser, [], async ({ dm, p, q, tv, table, device }) => {
    await solo(device, sheet);
    await dm.goto(table.book);
    const b = (s) => click(dm, s);
    await b('[data-action=desk]');
    await b('[data-devices]');
    await b('[data-sharing]');
    const code = await dm.locator('[data-code=player]').innerText(),
      screen = await dm.locator('[data-code=tv]').innerText();
    const join = async (x, key) => {
      await x.goto(table.guest + '#' + key);
      await x.waitForURL('**/*.html');
    };
    await Promise.all([join(p, code), join(q, code), join(tv, screen)]);
    await click(p, '[data-hero=asya]');
    await click(q, '[data-hero=finn]');
    await expect(dm.locator('[data-member=finn]')).toContainText('На связи');
    await b('[data-lan-back]');
    await close(dm);
    await fight(dm);
    await markField(dm, tv);
    await live(dm, p, q, tv);
    await blocked(dm, p, tv);
    await attack(dm, q);
    await close(dm);
    await open(dm, true);
    await restored(device, entry, await download(dm));
  });
}
