/* global window */
import assert from 'node:assert/strict';
import { expect } from '@playwright/test';
import { reloadSynced, withDevices } from './verify-devices.mjs';
import { open, download, load } from './verify-backup.mjs';

export function protocol() {
  const M = globalThis.MoveRules,
    R = globalThis.SightRules;
  assert.ok(M, 'Combat movement needs shared route and speed rules');
  const tiles = (indexes, k) =>
    Array.from({ length: 80 }, (_, i) => (indexes.includes(i) ? k : 0)).join('');
  const field = (walls = [], rough = [], pieces = [21, 31, 41, 28, 58]) => ({
    pieces: pieces.map(R.point),
    sight: { cells: tiles(walls, 4) },
    ground: tiles(rough, 1),
  });
  const turn = { speed: 30, spent: 0, boost: 0, step: 5, crawl: false };
  const search = (f, extra = {}) => M.search(f, 0, { ...turn, ...extra });
  const route = (f, to, extra) => M.route(search(f, extra), to);
  assert.equal(route(field(), 26).cost, 25);
  assert.equal(route(field(), 32).cost, 5);
  assert.equal(route(field([3, 13, 23, 33, 43]), 26).cost, 30);
  assert.equal(route(field([3, 13, 23, 33, 43, 53, 63, 73]), 26), null);
  assert.equal(route(field([22, 31], [], [21, 41, 51, 28, 58]), 32)?.cost > 5, true);
  assert.equal(route(field([], [22]), 22).cost, 10);
  assert.equal(route(field([], [22]), 22, { step: 10 }).cost, 10);
  assert.equal(route(field([], [22, 23, 24]), 25).cost, 20);
  assert.equal(route(field([], [22]), 22, { crawl: true }).cost, 15);
  assert.equal(route(field(), 31), null);
  assert.equal(route(field(), 28), null);
  assert.equal(route(field([12, 32, 2, 42, 52, 62, 72], [], [21, 22, 41, 28, 58]), 23).cost, 15);
  assert.equal(route(field([12, 32, 2, 42, 52, 62, 72], [], [21, 31, 41, 22, 58]), 23), null);
  assert.equal(M.left({ ...turn, spent: 25 }), 5);
  assert.equal(M.left({ ...turn, spent: 25 }, true), 35);
  assert.equal(M.left({ ...turn, spent: 25, boost: 30 }, true), 35);
  assert.equal(M.pace(30, { hp: 0 }).speed, 0);
  for (const label of ['Паралич', 'Схвачен', 'Обездвиженность', 'Без сознания', 'Окаменение'])
    assert.equal(M.pace(30, { states: [label] }).speed, 0);
  assert.equal(M.pace(30, { states: ['Замедление'] }, 2).speed, 10);
  assert.equal(M.pace(30, { states: ['Сбит с ног'] }).crawl, true);
  assert.equal(M.left({ ...turn, speed: 0, boost: 30 }), 0);
  // A short but expensive direct route must lose to a clear detour.
  assert.deepEqual(route(field([], [22, 23, 24]), 25).path, [21, 12, 13, 14, 25]);
  for (const label of ['Оглушение', 'Недееспособность']) {
    const rate = { ...turn, ...M.pace(30, { states: [label] }) };
    assert.equal(M.canDash(rate), false);
    assert.equal(M.left(rate, true), 30);
  }
  const c = { type: 'walk', token: 'e'.repeat(32), to: 43, dash: false };
  assert.ok(globalThis.TradeRules.command(c));
  for (const extra of [
    { cost: 5 },
    { who: 1 },
    { to: 80 },
    { to: '2' },
    { dash: 1 },
    { force: true },
    { token: '' },
  ])
    assert.ok(!globalThis.TradeRules.command({ ...c, ...extra }));
}

const click = (x, s) => x.locator(s).first().click();
const square = (x, i) => x.locator('.move-square').nth(i);
const go = (x) => x.locator('[data-confirm-move]');
const moving = (x) => x.locator('dialog.walk[open]');
const cancel = (x) => click(x, '[data-cancel-move]');
const seat = (x) => x.locator('[data-walk-seat]');
const balance = (x, n) =>
  expect(x.locator('[data-walk-balance]')).toContainText('Осталось ' + n + ' из');
const ready = (x, n) =>
  expect(seat(x)).toContainText('Переместиться · ' + n + ' фт', { timeout: 9000 });
const at = (x, cell) =>
  expect(x.locator('.battle-key li strong').first()).toHaveText(cell, { timeout: 9000 });
const ledger = (x) => x.evaluate(() => window.MoveLedger.snapshot());
const fight = 'dock-keepers';
async function privateField(dm, q, tv) {
  const b = (s) => click(dm, s);
  const paint = (i) => b('[data-sight-square="' + i + '"]');
  await b('[data-sight-open]');
  await b('[data-brush="5"]');
  for (const i of [22, 23, 24, 25]) await paint(i);
  await b('[data-sight-undo]');
  await b('[data-brush="4"]');
  for (const i of [3, 13, 23, 33, 43]) await paint(i);
  await b('[data-brush="5"]');
  await paint(23);
  await expect(dm.locator('[data-sight-message]')).toContainText('уберите стену');
  await b('[data-sight-save]');
  await expect(dm.locator('#cast-preview .walk-rough')).toHaveCount(2);
  await b('[data-move]');
  await expect(dm.locator('[data-walk-to] option')).toHaveCount(80);
  await square(dm, 23).click();
  await expect(go(dm)).toBeDisabled();
  await expect(dm.locator('[data-destination]')).toContainText('Стена');
  await dm.locator('[data-walk-place]').check();
  await expect(go(dm)).toBeDisabled();
  await dm.locator('[data-walk-place]').uncheck();
  await square(dm, 26).click();
  await expect(dm.locator('[data-wx-distance]')).toContainText('30 фт');
  await expect(moving(dm).locator('.walk-line circle')).toHaveCount(6);
  await square(dm, 29).click();
  await expect(go(dm)).toBeDisabled();
  await expect(dm.locator('[data-wx-distance]')).toContainText('не хватает 15 фт');
  await cancel(dm);
  await expect(seat(q)).toBeHidden();
  await expect(tv.locator('.battle-view')).toHaveCount(0);
}
async function proposal(dm, q, p, tv) {
  const b = (s) => click(dm, s);
  await b('[data-project]');
  await ready(q, 30);
  await expect(seat(p)).toBeHidden();
  await at(tv, 'Б3');
  await expect(tv.locator('.walk-rough')).toHaveCount(2);
  await click(p, '[data-lan-feed]');
  await expect(p.locator('[data-walk-feed]')).toBeHidden();
  await at(p, 'Б3');
  const token = await dm.evaluate(() => window.MoveBook.packet().finn.token);
  const attempt = (by, to) =>
    dm.evaluate(
      ([by, to, token]) =>
        window.BookInventory.commit(by, { type: 'walk', token, to, dash: false }, 'e'.repeat(32)),
      [by, to, token],
    );
  assert.equal(await attempt('asya', 22), 'walkStale');
  for (const i of [21, 23, 28, 29, 31]) assert.equal(await attempt('finn', i), 'walkDenied');
  await seat(q).click();
  await square(q, 22).click();
  await expect(q.locator('[data-wx-distance]')).toContainText('10 фт');
  await expect(q.locator('[data-walk-place]')).toHaveCount(0);
  assert.ok(await moving(q).evaluate((d) => d.scrollWidth <= d.clientWidth + 1));
  await expect(go(q)).toBeInViewport();
  await go(q).click();
  await expect(dm.locator('[data-walk-review]')).toBeVisible();
  await expect(seat(q)).toContainText('Ждём мастера');
  await expect(seat(q)).toBeDisabled();
  await b('[data-move]');
  await expect(dm.locator('[data-destination]')).toContainText('Б3 → В3');
  await expect(dm.locator('[name=piece]')).toHaveCount(0);
  await expect(tv.locator('.walk-line')).toHaveCount(0);
  await at(p, 'Б3');
  assert.equal(await ledger(dm), null);
  await b('[data-walk-reject]');
  await expect(seat(q)).toContainText('отклонил');
  assert.equal(await attempt('finn', 22), 'walkStale');
  await click(q, '[data-lan-feed]');
  await click(q, '[data-walk-feed]');
  await q.locator('[data-walk-to]').selectOption('22');
  await go(q).click();
  await expect(dm.locator('[data-walk-review]')).toBeVisible();
  await b('[data-move]');
  // Simulate an unavailable private ledger after both positions have been written.
  const positions = () =>
    dm.evaluate(() =>
      ['projected', 'battle'].map((k) =>
        window.sessionStorage.getItem(
          k === 'battle'
            ? window.TableSlots.battle('dock-keepers')
            : window.TableSlots.scope('ltw:offline:projected'),
        ),
      ),
    );
  const before = await positions();
  assert.ok(before.every(Boolean));
  await dm.evaluate(() => {
    const store = window.EncounterHealth.store,
      prior = store.setItem;
    store.setItem = function (name, value) {
      if (name.includes('movement')) {
        store.setItem = prior;
        throw new Error('simulated storage failure');
      }
      return prior.call(store, name, value);
    };
  });
  await go(dm).click();
  await expect(dm.locator('[data-walk-notice]')).toContainText('Не удалось');
  assert.deepEqual(await positions(), before);
  await at(tv, 'Б3');
  assert.equal(await ledger(dm), null);
  await go(dm).click();
  await at(tv, 'В3');
  await at(p, 'В3');
  await expect(tv.locator('.walk-line')).toHaveCount(1);
  assert.ok(
    await tv.locator('.battle-token.active').evaluate((token) => {
      const line = token.parentElement.querySelector('.walk-line');
      return (
        Number(window.getComputedStyle(token).zIndex) > Number(window.getComputedStyle(line).zIndex)
      );
    }),
  );
  await expect(tv.locator('[data-walk-left],[data-walk-review]')).toHaveCount(0);
  await click(q, '[data-to-sheet]');
  await ready(q, 20);
  assert.deepEqual((await ledger(dm))[fight], [{ round: 1, who: 0, spent: 10, boost: 0 }]);
  await reloadSynced(q);
  await ready(q, 20);
}
async function conditions(dm, q) {
  const condition = async (op, label) => {
    const error = await dm.evaluate(
      ([op, label]) => {
        const row = window.BookInventory.state().life?.finn;
        return window.BookInventory.commit('finn', {
          type: 'life',
          op,
          version: row?.version ?? 0,
          label,
        });
      },
      [op, label],
    );
    assert.equal(error, null);
  };
  await seat(q).click();
  await condition('add', 'Замедление');
  await expect(moving(q)).toHaveCount(0);
  await ready(q, 20);
  await condition('add', 'Сбит с ног');
  await expect
    .poll(() => q.evaluate(() => window.LifeSheet.current('finn')?.states.includes('Сбит с ног')))
    .toBe(true);
  await seat(q).click();
  await square(q, 22).click();
  await expect(q.locator('[data-wx-distance]')).toContainText('15 фт');
  await go(q).click();
  await expect(dm.locator('[data-walk-review]')).toBeVisible();
  await condition('add', 'Схвачен');
  await expect(dm.locator('[data-walk-review]')).toHaveCount(0);
  await ready(q, 0);
  await seat(q).click();
  await expect(q.locator('[data-walk-dash]')).toBeHidden();
  await square(q, 12).click();
  await expect(go(q)).toBeDisabled();
  await cancel(q);
  for (const name of ['Схвачен', 'Сбит с ног', 'Замедление']) await condition('remove', name);
  await ready(q, 30);
  assert.equal(await ledger(dm), null);
}
async function turns(dm, p, q) {
  const b = (s) => click(dm, s);
  await b('[data-turn]');
  await expect(seat(q)).toBeHidden();
  await b('[data-previous-turn]');
  await ready(q, 20);
  await b('[data-rewind]');
  await ready(q, 30);
  assert.equal(await ledger(dm), null);
  await conditions(dm, q);
  await seat(q).click();
  await square(q, 26).click();
  await b('[data-turn]');
  await expect(moving(q)).toHaveCount(0);
  await b('[data-turn]');
  await expect(p.locator('[data-walk-feed]')).toContainText('30 фт');
  await b('[data-turn]');
  await b('[data-move]');
  await balance(dm, 20);
  await cancel(dm);
  await b('[data-turn]');
  await b('[data-turn]');
  await ready(q, 30);
  await seat(q).click();
  await square(q, 29).click();
  await expect(go(q)).toBeDisabled();
  await q.locator('[data-walk-dash]').check();
  await balance(q, 60);
  await go(q).click();
  await expect(dm.locator('[data-walk-review]')).toBeVisible();
  await b('[data-move]');
  await expect(dm.locator('[data-walk-dash]')).toBeChecked();
  await go(dm).click();
  // The detour leaves the assistant's reach before the last step.
  await expect(dm.locator('[data-reach-info]')).toBeVisible();
  await expect(seat(q)).toContainText('приостановлен');
  await b('[data-reach-resume]');
  await ready(q, 15);
  await b('[data-piece="0"]');
  await expect(dm.locator('[data-walk-dash]')).toBeHidden();
  await square(dm, 39).click();
  await go(dm).click();
  await ready(q, 10);
  assert.deepEqual((await ledger(dm))[fight], [{ round: 2, who: 0, spent: 50, boost: 30 }]);
}
async function restore(device, entry, copy) {
  assert.equal(copy.version, 28);
  assert.ok(copy.data.battles[fight].ground);
  assert.ok(!copy.data.battles[fight].footsteps);
  const x = await device(390, 844, true);
  await x.goto(entry.href);
  await open(x, true);
  for (const edit of [
    (d) => (d.battles[fight].ground = '1'),
    (d) => (d.battles[fight].ground = '1'.repeat(80)),
    (d) => (d.battles[fight].footsteps = [29, 39]),
    (d) => (d.extras.movement[fight][0].spent = 65),
    (d) => d.extras.movement[fight].push(d.extras.movement[fight][0]),
    (d) => Reflect.deleteProperty(d.battles, fight),
  ]) {
    const invalid = structuredClone(copy);
    edit(invalid.data);
    await load(x, invalid, false);
  }
  await load(x, copy, true);
  await Promise.all([x.waitForEvent('load'), click(x, '[data-restore]')]);
  for (const s of [
    '[data-action=cast]',
    '[data-kind=battle]',
    '[data-private-battle]',
    '[data-move]',
  ])
    await click(x, s);
  await balance(x, 10);
  await expect(moving(x).locator('.walk-rough')).toHaveCount(2);
  await expect(x.locator('[data-walk-dash]')).toBeHidden();
  await cancel(x);
  x.once('dialog', (prompt) => prompt.accept());
  await click(x, '[data-restart]');
  await expect(x.locator('#cast-preview .walk-rough')).toHaveCount(0);
  assert.equal(await ledger(x), null);
  await x.close();
}
export async function checkMovement(browser, entry) {
  const { launch } = await import(new URL('lighthouse.mjs', entry).href);
  protocol();
  await withDevices(launch, browser, [], async ({ dm, p, q, tv, table, device }) => {
    const b = (s) => click(dm, s),
      hero = (x, id) => click(x, '[data-hero=' + id + ']');
    const join = async (x, code) => {
      await x.goto(table.guest + '#' + code);
      await x.waitForURL('**/*.html');
    };
    await dm.goto(table.book);
    await b('[data-action=desk]');
    await b('[data-devices]');
    await b('[data-sharing]');
    const code = await dm.locator('[data-code=player]').innerText(),
      screen = await dm.locator('[data-code=tv]').innerText();
    await Promise.all([join(p, code), join(q, code), join(tv, screen)]);
    await hero(p, 'asya');
    await hero(q, 'finn');
    await expect(dm.locator('[data-member=finn]')).toContainText('На связи');
    await b('[data-lan-back]');
    await b('[data-dismiss]');
    await b('[data-action=cast]');
    await b('[data-kind=battle]');
    await b('[data-private-battle]');
    await privateField(dm, q, tv);
    await proposal(dm, q, p, tv);
    await turns(dm, p, q);
    await b('[data-dismiss]');
    await open(dm, true);
    await restore(device, entry, await download(dm));
  });
}
