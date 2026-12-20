/* global window */
import assert from 'node:assert/strict';
import { expect } from '@playwright/test';
import { withDevices, connectBattle, openField } from './verify-devices.mjs';
import { open, download, load } from './verify-backup.mjs';

export function protocol() {
  const H = globalThis.GripRules,
    A = globalThis.ActionRules;
  assert.ok(H, 'The book must calculate grapples, pushes and knockdowns');
  const can = (choice) =>
    globalThis.TradeRules.command({ type: 'act', op: 'tactic', token: 'a'.repeat(32), choice });
  for (const choice of [
    { key: 'grab', target: 3 },
    { key: 'push', target: 0 },
    { key: 'trip', target: 4 },
    { key: 'rise' },
    { key: 'letGo', target: 1 },
    { key: 'breakFree', skill: 'athletics' },
    { key: 'breakFree', skill: 'acrobatics' },
  ]) {
    assert.ok(can(choice));
    for (const extra of [{ roll: 20 }, { dc: 0 }, { moved: 34 }, { who: 1 }, { success: true }])
      assert.ok(!can({ ...choice, ...extra }));
  }
  for (const c of [
    { key: 'grab' },
    { key: 'push', target: 5 },
    { key: 'trip', target: -1 },
    { key: 'breakFree', skill: 'magic' },
    { key: 'letGo' },
    { key: 'rise', target: 1 },
  ])
    assert.ok(!can(c));
  for (const key of ['grab', 'push', 'trip']) {
    const b = A.budget([key], 'finn', 5, true);
    assert.equal(b.main, 0);
    assert.equal(b.extra, true);
    assert.equal(b.canAttack, true);
    assert.equal(A.budget([key, 'attack'], 'finn', 5, true).canAttack, false);
    assert.equal(A.budget(['attack', key], 'finn', 5, true).main, 0);
    assert.equal(A.budget([key], 'tess', 5, true).canAttack, false);
  }
  const p = (x, y) => ({ x, y }),
    grid = { pieces: [p(1, 2), p(1, 3), p(1, 4), p(2, 2)] };
  assert.equal(H.landing(grid, 0, 3).to, 23);
  for (const [x, y] of [
    [9, 2],
    [0, 0],
    [0, 7],
    [5, 0],
  ]) {
    const f = { pieces: [p(x === 0 ? 1 : x - 1, y === 0 ? 1 : y), p(x, y)] };
    assert.ok(H.landing(f, 0, 1).why);
  }
  assert.ok(H.landing({ ...grid, pieces: [...grid.pieces, p(3, 2)] }, 0, 3).why);
  assert.ok(
    H.landing({ ...grid, sight: { cells: '0'.repeat(23) + '4' + '0'.repeat(56) } }, 0, 3).why,
  );
  assert.equal(H.landing({ pieces: [p(1, 1), p(2, 2)] }, 0, 1).to, 33);
}

const fight = 'dock-keepers';
const click = (x, s) => x.locator(s).first().click();
const pick = (x, k) => x.locator('[data-grip="' + k + '"]').first();
const choose = (x, k) => pick(x, k).click();
const act = (x, k) => click(x, '[data-act-' + k + ']');
const note = (x, text) =>
  expect(x.locator('[data-grip-result]')).toContainText(text, { timeout: 9000 });
const left = (x, text) =>
  expect(x.locator('.act-strip:visible b')).toHaveText([...text], { timeout: 9000 });
async function move(dm, who, to) {
  await click(dm, '[data-piece="' + who + '"]');
  await dm.locator('.move-square').nth(to).click();
  await click(dm, '[data-confirm-move]');
}
const board = (x) => x.evaluate((id) => window.TableProjector.savedBattle(id), fight);
const logs = (x) => x.evaluate((id) => window.ActionLedger.snapshot()?.[id]?.contests ?? [], fight);
const dice = (dm, n) => dm.evaluate((n) => (window.StrikeView.random = () => n), n);
const turn = async (dm, n = 1) => {
  for (let i = 0; i < n; i++) await click(dm, '[data-turn]');
};
const start = async (dm, q) => {
  await move(dm, 3, 22);
  await click(dm, '[data-project]');
  await left(q, '111');
};
async function fit(x) {
  const okay = await x
    .locator('dialog.act-menu')
    .evaluate(
      (d) =>
        d.scrollWidth <= d.clientWidth + 1 &&
        [...d.querySelectorAll('[data-act-grip] button')].every(
          (b) => b.scrollWidth <= b.clientWidth + 1 && b.offsetHeight >= 44,
        ),
    );
  assert.ok(okay);
}
async function restore(device, entry, copy) {
  assert.equal(copy.version, 31);
  const x = await device(390, 844, true);
  await x.goto(entry.href);
  await open(x, true);
  const g = (d) => d.battles[fight].grip;
  for (const change of [
    (d) => (g(d).by[3] = 1),
    (d) => (g(d).by[3] = 3),
    (d) => (g(d).down[0] = true),
    (d) => (g(d).hidden = 'extra'),
    (d) => (d.extras.actions[fight].contests[0].dice = [20]),
    (d) => (d.extras.actions[fight].contests[0].target = 4),
    (d) => (d.extras.actions[fight].usage = []),
    (d) => delete d.extras.actions,
  ]) {
    const bad = structuredClone(copy);
    change(bad.data);
    await load(x, bad, false);
  }
  await load(x, { ...copy, version: 30 }, false);
  await load(x, copy, true);
  await Promise.all([x.waitForEvent('load'), click(x, '[data-restore]')]);
  await openField(x);
  await left(x, '011');
  await act(x, 'desk');
  await note(x, 'Цель схвачена');
  await choose(x, 'letGo');
  await note(x, 'Захват снят');
  await left(x, '011');
  await act(x, 'close');
  assert.equal((await board(x)).grip, undefined);
  await x.close();
}
async function grab({ dm, q, p, tv, device }, entry) {
  await act(dm, 'desk');
  await expect(pick(dm, 'menu')).toBeDisabled();
  await act(dm, 'close');
  await start(dm, q);
  const leaks = [];
  let covered = false;
  for (const x of [tv, p])
    x.on('response', async (r) => {
      if (!r.url().endsWith('/link')) return;
      const d = await r.json().catch(() => null);
      if (!d) return;
      if (x === tv && d.trade?.actions) leaks.push('tv');
      if (JSON.stringify(d).includes('"skill":"str"')) leaks.push('save');
      if (x === p && d.trade?.actions?.grip) covered = true;
    });
  const token = await dm.evaluate(() => window.ActionBook.packet().finn.token);
  const send = (by, target) =>
    dm.evaluate(
      ({ by, target, token }) =>
        window.BookInventory.commit(
          by,
          { type: 'act', token, op: 'tactic', choice: { key: 'grab', target } },
          'b'.repeat(32),
        ),
      { by, target, token },
    );
  assert.equal(await send('asya', 3), 'actStale');
  assert.equal(await send('finn', 4), 'gripBlocked');
  await act(q, 'seat');
  await choose(q, 'menu');
  await fit(q);
  await expect(q.locator('[data-grip-target] option')).toHaveCount(1);
  await dice(dm, 4);
  await choose(q, 'grab');
  await note(q, '4 +1 = 5 против СЛ 13');
  await fit(q);
  await left(dm, '011');
  await expect(tv.locator('.battle-key')).toContainText('В захвате у №1');
  await expect.poll(() => covered).toBe(true);
  assert.deepEqual(leaks, []);
  assert.equal(await send('finn', 3), 'actStale');
  await act(q, 'close');
  await move(dm, 0, 20);
  const f = await board(dm);
  assert.deepEqual([f.pieces[0].x, f.pieces[3].x], [0, 1]);
  await expect(dm.locator('[data-walk-left]')).toHaveText('20 фт');
  await expect(dm.locator('[data-reach-info]')).toHaveCount(0);
  await click(dm, '[data-rewind]');
  assert.deepEqual((await board(dm)).grip.by, [-1, -1, -1, 0, -1]);
  await click(dm, '[data-dismiss]');
  await open(dm, true);
  await restore(device, entry, await download(dm));
}
async function push({ dm, q, tv }) {
  await start(dm, q);
  await move(dm, 4, 23);
  await act(q, 'seat');
  await choose(q, 'menu');
  await expect(pick(q, 'push')).toBeDisabled();
  await expect(pick(q, 'push')).toContainText('занята');
  await click(dm, '[data-rewind]');
  await expect(pick(q, 'push')).toBeEnabled();
  await q.context().setOffline(true);
  await expect(q.locator('[data-act-offline]')).toBeVisible({ timeout: 11000 });
  await expect(pick(q, 'push')).toBeDisabled();
  await q.context().setOffline(false);
  await expect(pick(q, 'push')).toBeEnabled({ timeout: 12000 });
  await dice(dm, 6);
  await dm.evaluate(() => {
    const store = window.EncounterHealth.store,
      write = store.setItem;
    store.setItem = (k, v) => {
      if (k.includes('actions')) {
        store.setItem = write;
        throw new Error('quota');
      }
      write.call(store, k, v);
    };
  });
  await choose(q, 'push');
  await expect(q.locator('[data-act-alert]')).toContainText('не сохранила расход', {
    timeout: 9000,
  });
  assert.equal((await board(dm)).pieces[3].x, 2);
  assert.deepEqual(await logs(dm), []);
  await left(q, '111');
  await choose(q, 'menu');
  await choose(q, 'push');
  await note(q, 'В3 → Г3');
  await expect(tv.locator('.battle-key li').nth(3)).toContainText('Г3');
  assert.equal((await logs(dm)).length, 1);
  await left(q, '011');
  await expect(dm.locator('[data-walk-left]')).toHaveText('30 фт');
  await expect(dm.locator('[data-reach-info]')).toHaveCount(0);
  await expect(dm.locator('[data-rewind]')).toBeDisabled();
}

async function trip({ dm, q, tv }) {
  await start(dm, q);
  await act(q, 'seat');
  await choose(q, 'menu');
  await dice(dm, 3);
  await choose(q, 'trip');
  await note(q, 'сбита с ног');
  await expect(tv.locator('.battle-key')).toContainText('Лежит');
  await act(q, 'close');
  await turn(dm);
  await click(dm, '[data-strike-open]');
  await expect(dm.locator('[data-sight-check]')).toContainText('Цель лежит');
  await expect(dm.locator('[data-sight-check]')).toContainText('Преимущество');
  await click(dm, '[data-strike-close]');
  await turn(dm, 2);
  await click(dm, '[data-strike-open]');
  await expect(dm.locator('[data-sight-check]')).toContainText('Атакующий лежит');
  await click(dm, '[data-strike-close]');
  await act(dm, 'desk');
  await expect(pick(dm, 'rise')).toContainText('10 фт');
  await choose(dm, 'rise');
  await note(dm, 'На ногах');
  await act(dm, 'close');
  await left(dm, '111');
  await expect(dm.locator('[data-walk-left]')).toHaveText('10 фт');
  await expect(tv.locator('.battle-key')).not.toContainText('Лежит');
}
async function escape({ dm, q, tv }) {
  await start(dm, q);
  await turn(dm, 3);
  await act(dm, 'desk');
  await choose(dm, 'menu');
  await dice(dm, 3);
  await choose(dm, 'grab');
  await note(dm, 'схвачена');
  await act(dm, 'close');
  await expect(q.locator('[data-combat-speed]')).toHaveText('0 фт');
  await turn(dm, 2);
  await left(q, '111');
  await act(q, 'seat');
  await expect(pick(q, 'athletics')).toContainText('+5');
  await expect(pick(q, 'acrobatics')).toContainText('+1');
  await fit(q);
  await dice(dm, 6);
  await choose(q, 'athletics');
  await note(q, 'Удалось освободиться');
  await note(q, '6 +5 = 11 против СЛ 11');
  await expect(q.locator('[data-combat-speed]')).toHaveText('30 фт');
  await left(dm, '011');
  await expect(tv.locator('.battle-key')).not.toContainText('В захвате');
  await turn(dm, 3);
  await act(dm, 'desk');
  await choose(dm, 'menu');
  await dice(dm, 6);
  await choose(dm, 'trip');
  await note(dm, 'Цель устояла');
  await left(dm, '011');
  assert.equal((await board(dm)).grip, undefined);
}
async function combination({ dm, q, tv }) {
  await dm.evaluate(async () => {
    const b = window.BookInventory;
    const award = async (c) => {
      if (await b.commit('finn', { type: 'growth', ...c })) throw new Error('growth');
    };
    await award({ op: 'award', scope: 'each', versions: [0, 0, 0], amount: 5600, note: 'Путь' });
    for (const boost of [['str', 'str'], []])
      await award({
        op: 'take',
        versions: window.GrowthRules.versions(b.state(), 'finn', 'take'),
        boost,
      });
  });
  await move(dm, 3, 22);
  await click(dm, '[data-strike-open]');
  await click(dm, '[data-strike-grip]');
  await expect(pick(dm, 'grab')).toBeEnabled();
  await dice(dm, 13);
  await choose(dm, 'grab');
  await note(dm, '14 против СЛ 15');
  await act(dm, 'close');
  await expect(dm.locator('[data-act-desk]')).toContainText('Ещё одна атака');
  await expect(q.locator('[data-act-seat]')).toBeHidden();
  await click(dm, '[data-project]');
  await left(q, '011');
  await click(dm, '[data-strike-open]');
  await click(dm, '[data-strike-invite]');
  await expect(q.locator('[data-strike-seat]')).toBeVisible();
  if (!(await q.locator('[data-strike-grip]').isVisible())) await click(q, '[data-strike-seat]');
  await click(q, '[data-strike-grip]');
  await expect(pick(q, 'grab')).toBeDisabled();
  await choose(q, 'trip');
  await note(q, 'сбита с ног');
  await note(dm, 'сбита с ног');
  await expect(tv.locator('.battle-key')).toContainText('В захвате у №1 · Лежит');
  assert.equal(await dm.evaluate(() => window.StrikeBook.inviting()), false);
  await expect(pick(q, 'menu')).toHaveCount(0);
  await act(q, 'close');
  await click(dm, '[data-strike-close]');
  await turn(dm, 3);
  await act(dm, 'desk');
  await expect(pick(dm, 'rise')).toBeDisabled();
  await dice(dm, 14);
  await choose(dm, 'athletics');
  await note(dm, 'Удалось освободиться');
  await choose(dm, 'rise');
  await note(dm, 'На ногах');
  assert.equal((await board(dm)).grip, undefined);
}
export async function checkGrip(browser, entry) {
  const { launch } = await import(new URL('lighthouse.mjs', entry).href);
  protocol();
  for (const run of [grab, push, trip, escape, combination]) {
    await withDevices(launch, browser, [], async (devices) => {
      await connectBattle(devices);
      await run(devices, entry);
    });
  }
}
