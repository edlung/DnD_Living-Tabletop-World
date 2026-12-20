/* global window */
import assert from 'node:assert/strict';
import { expect } from '@playwright/test';
import { withDevices } from './verify-devices.mjs';
import { open, load, download } from './verify-backup.mjs';

export function protocol() {
  const A = globalThis.ActionRules;
  assert.ok(A, 'Missing shared combat action rules');
  const budget = (codes, id = 'finn', rank = 3, active = true, life = {}) =>
    A.budget(codes, id, rank, active, life);
  const first = budget([]);
  assert.equal(first.main, 1);
  assert.equal(first.bonus, 1);
  assert.equal(first.reaction, 1);
  assert.equal(budget(['attack']).canAttack, false);
  assert.equal(budget(['attack'], 'finn', 5).canAttack, true);
  assert.equal(budget(['attack', 'attack'], 'finn', 5).canAttack, false);
  assert.equal(budget(['attack', 'surge', 'attack', 'attack'], 'finn', 5).canAttack, true);
  assert.equal(budget(['dash']).canAttack, false);
  assert.equal(budget(['dash', 'surge']).main, 1);
  assert.equal(budget(['wind']).bonus, 0);
  assert.equal(budget([], 'tess').dash, 'cunningDash');
  assert.equal(budget(['cunning'], 'tess').dash, 'dash');
  assert.equal(budget([], 'finn', 3, false).canAttack, false);
  assert.equal(budget([], 'finn', 3, false).reaction, 1);
  assert.equal(budget(['react'], 'finn', 3, false).reaction, 0);
  for (const state of ['Без сознания', 'Паралич', 'Оглушение', 'Недееспособность', 'Окаменение']) {
    const s = budget([], 'finn', 3, true, { states: [state] });
    assert.ok(!s.canAttack && !s.reaction && !s.dash);
  }
  assert.equal(budget([], 'finn', 3, true, { hp: 0 }).reaction, 0);
  const cmd = { type: 'act', op: 'spend', key: 'react', token: 'b'.repeat(32) };
  assert.ok(globalThis.TradeRules.command(cmd));
  for (const extra of [
    { who: 0 },
    { op: 'reset' },
    { key: 'attack' },
    { key: 'surge' },
    { key: '__proto__' },
    { token: 'no' },
    { round: 1 },
    { ref: 0 },
  ])
    assert.ok(!globalThis.TradeRules.command({ ...cmd, ...extra }));
}

const click = (x, s) => x.locator(s).first().click();
const act = (x, k) => click(x, '[data-act-' + k + ']');
const close = (x) => click(x, '[data-dismiss]');
const turn = (x) => click(x, '[data-turn]');
const prior = (x) => click(x, '[data-previous-turn]');
const ledger = (x) => x.evaluate(() => window.ActionLedger.snapshot());
const seat = (x) => x.locator('[data-act-seat]');
const counts = (x, c) =>
  expect(x.locator('.act-strip:visible b')).toHaveText(c.split(''), { timeout: 9000 });
const command = (dm, hero, token, id) =>
  dm.evaluate(
    ({ hero, token, id }) =>
      window.BookInventory.commit(hero, { type: 'act', op: 'spend', token, key: 'react' }, id),
    { hero, token, id },
  );
const getToken = (dm) => dm.evaluate(() => window.ActionBook.packet().finn.token);
const fight = 'dock-keepers';
async function field(x) {
  for (const s of ['[data-action=cast]', '[data-kind=battle]', '[data-private-battle]'])
    await click(x, s);
}
async function fit(button) {
  const size = await button.evaluate((b) => ({
    fits: b.scrollWidth <= b.clientWidth,
    touch: b.getBoundingClientRect().height >= 44,
  }));
  assert.deepEqual(size, { fits: true, touch: true });
}
async function privateField(dm, p, q) {
  await counts(dm, '111');
  const size = dm.viewportSize();
  await dm.setViewportSize({ width: 568, height: 320 });
  await fit(dm.locator('[data-act-desk]'));
  await dm.setViewportSize(size);
  await act(dm, 'desk');
  await fit(dm.locator('[data-act-who]'));
  await dm.locator('[data-act-who]').selectOption('4');
  await expect(dm.locator('[data-act-spend=ordinary]')).toBeDisabled();
  await dm.evaluate(() => {
    const store = window.EncounterHealth.store,
      save = store.setItem;
    store.setItem = (k, v) => {
      if (k.includes('actions')) {
        store.setItem = save;
        throw new Error('full');
      }
      return save.call(store, k, v);
    };
  });
  await act(dm, 'spend=react');
  await expect(dm.locator('[data-act-alert]')).toContainText('не сохранила');
  assert.equal(await ledger(dm), null);
  await act(dm, 'spend=react');
  await expect(dm.locator('[data-act-undo=react]')).toBeEnabled();
  await act(dm, 'close');
  await expect(dm.locator('[data-act-desk]')).toBeVisible();
  assert.equal((await ledger(dm))[fight].usage[0].round, 0);
  for (const phone of [p, q]) await expect(seat(phone)).toBeHidden();
  assert.equal(await dm.evaluate(() => window.ActionBook.packet()), null);
  await act(dm, 'desk');
  await dm.locator('[data-act-who]').selectOption('4');
  await act(dm, 'undo=react');
  await act(dm, 'close');
  assert.equal(await ledger(dm), null);
}
async function condition(dm, q) {
  const set = (op, version) =>
    dm.evaluate(
      ({ op, version }) =>
        window.BookInventory.commit('finn', { type: 'life', op, version, label: 'Оглушение' }),
      { op, version },
    );
  await act(q, 'seat');
  assert.equal(await set('add', 0), null);
  await counts(dm, '000');
  await expect(q.locator('[data-act-phase]')).toContainText('Оглушение', { timeout: 9000 });
  await expect(q.locator('[data-act-spend=react]')).toBeDisabled();
  assert.equal(await set('remove', 1), null);
  await counts(q, '111');
  await act(q, 'close');
}
async function manual(dm, p, q) {
  await click(dm, '[data-project]');
  await counts(q, '111');
  await counts(p, '––1');
  await fit(seat(q));
  await fit(seat(p));
  // Let the two phones poll at different times. A change to Finn's health
  // cannot invalidate Asya's reaction while the turn still belongs to Finn.
  const reaction = await dm.evaluate(() => window.ActionBook.packet().asya.token);
  await condition(dm, q);
  assert.equal(
    await dm.evaluate((token) => window.ActionBook.packet().asya.token === token, reaction),
    true,
  );
  const old = await getToken(dm);
  assert.equal(await command(dm, 'asya', old, 'e'.repeat(32)), 'actStale');
  await act(p, 'seat');
  await act(q, 'seat');
  await expect(p.locator('[data-act-spend=minor]')).toBeDisabled();
  await Promise.all([act(p, 'spend=react'), act(q, 'spend=minor')]);
  await counts(dm, '101');
  await counts(p, '––0');
  await counts(q, '101');
  await expect(p.locator('[data-act-undo=react]')).toBeEnabled();
  await expect(q.locator('[data-act-undo=minor]')).toBeEnabled();
  const data = await ledger(dm);
  const ticket = await dm.evaluate(() => window.BookInventory.state().bags.finn.last);
  assert.equal(await command(dm, 'finn', old, ticket), null);
  assert.equal(await command(dm, 'finn', old, 'd'.repeat(32)), 'actStale');
  assert.deepEqual(await ledger(dm), data);
  await act(q, 'undo=minor');
  await counts(dm, '111');
  await expect(q.locator('[data-act-spend=minor]')).toBeEnabled();
  assert.equal(await command(dm, 'finn', old, 'f'.repeat(32)), 'actStale');
  await act(q, 'close');
  await act(p, 'close');
}
async function powers(dm, q) {
  const use = (i) => click(q, '[data-power="' + i + '"] [data-use]');
  const undo = () => click(q, '[data-undo-power]');
  await click(q, '[data-phone-powers]');
  await use(0);
  await counts(dm, '101');
  await expect(q.locator('[data-power="0"] [data-use]')).toBeDisabled();
  await undo();
  await counts(dm, '111');
  await use(1);
  await counts(dm, '211');
  await undo();
  await counts(dm, '111');
  await expect(q.locator('[data-power="1"] [data-use]')).toBeEnabled();
  await close(q);
}
async function dash(dm, q) {
  const b = (s) => click(dm, s);
  await b('[data-move]');
  await dm.locator('[data-walk-dash]').check();
  await dm.locator('.move-square').nth(22).click();
  await b('[data-confirm-move]');
  await counts(q, '011');
  await b('[data-rewind]');
  await counts(q, '111');
  await act(q, 'seat');
  await act(q, 'spend=ordinary');
  await counts(dm, '011');
  await b('[data-move]');
  await expect(dm.locator('[data-walk-dash]')).toBeHidden();
  await b('[data-cancel-move]');
  await act(q, 'undo=ordinary');
  await counts(dm, '111');
  await act(q, 'close');
}
async function miss(dm) {
  const b = (s) => click(dm, s);
  await b('[data-strike-open]');
  await b('.strike [data-strike-settings] summary');
  await dm.locator('.strike [name=first]').fill('1');
  await b('[data-strike-roll]');
  await expect(dm.locator('dialog.strike[open]')).toContainText('Автоматический промах');
  await b('[data-strike-close]');
}
async function near(dm) {
  await click(dm, '[data-piece="3"]');
  await dm.locator('.move-square').nth(22).click();
  await click(dm, '[data-confirm-move]');
}
async function turns(dm, p, q) {
  await near(dm);
  await miss(dm);
  await counts(q, '011');
  await click(dm, '[data-strike-open]');
  await expect(dm.locator('[data-strike-roll]')).toBeDisabled();
  await expect(dm.locator('[data-strike-invite]')).toBeDisabled();
  await click(dm, '[data-strike-close]');
  const token = await getToken(dm);
  await turn(dm);
  await counts(q, '––1');
  await counts(p, '––0');
  assert.equal(await command(dm, 'finn', token, 'e'.repeat(32)), 'actStale');
  await turn(dm);
  await counts(p, '111');
  await act(p, 'seat');
  await act(p, 'spend=react');
  await counts(dm, '110');
  await expect(p.locator('[data-act-undo=react]')).toBeEnabled();
  await act(p, 'close');
  for (let i = 0; i < 3; i++) await turn(dm);
  await counts(q, '111');
  await counts(p, '––0');
  await turn(dm);
  await turn(dm);
  await counts(p, '111');
  await prior(dm);
  await counts(p, '––0');
  await prior(dm);
  await counts(q, '111');
}

async function restore(device, entry, copy) {
  assert.equal(copy.version, 28);
  const x = await device(390, 844, true);
  await x.goto(entry.href);
  await open(x, true);
  for (const mutate of [
    (d) => d.usage.push(d.usage[0]),
    (d) => (d.usage[0].uses[0].key = '__proto__'),
    (d) => d.starts[0].since.pop(),
    (d) => (d.usage[0].private = 'secret'),
    (d) => d.usage.find((r) => r.who === 0 && r.round === 1).uses.push({ key: 'attack', ref: 0 }),
    (d) => (d.usage.find((r) => r.who === 0 && r.round === 2).uses[0].ref = 900),
  ]) {
    const wrong = structuredClone(copy);
    mutate(wrong.data.extras.actions[fight]);
    await load(x, wrong, false);
  }
  await load(x, copy, true);
  await Promise.all([x.waitForEvent('load'), click(x, '[data-restore]')]);
  await field(x);
  await counts(x, '101');
  assert.deepEqual(await ledger(x), copy.data.extras.actions);
  await prior(x);
  await counts(x, '111');
  for (let i = 0; i < 4; i++) await prior(x);
  await counts(x, '011');
  x.once('dialog', (prompt) => prompt.accept());
  await click(x, '[data-restart]');
  await counts(x, '111');
  assert.equal(await ledger(x), null);
  await x.close();
}
async function reconnect(dm, q) {
  await q.context().setOffline(true);
  await expect(seat(q)).toBeHidden({ timeout: 12000 });
  await act(dm, 'desk');
  await act(dm, 'spend=minor');
  await act(dm, 'close');
  await q.context().setOffline(false);
  await counts(q, '101');
  await act(q, 'seat');
  await act(q, 'undo=minor');
  await counts(dm, '111');
  await act(q, 'close');
  await click(q, '[data-phone-powers]');
  await click(q, '[data-power="0"] [data-use]');
  await counts(dm, '101');
  await close(q);
}

async function fifth(device, entry) {
  const x = await device(1024, 640, true);
  await x.goto(entry.href);
  const setup = await x.evaluate(async () => {
    const t = window.BookInventory;
    const results = [
      await t.commit('finn', {
        type: 'growth',
        op: 'award',
        scope: 'each',
        versions: [0, 0, 0],
        amount: 5600,
        note: 'Путь',
      }),
    ];
    for (const hero of ['finn', 'tess'])
      for (const boost of [['con', 'con'], []])
        results.push(
          await t.commit(hero, {
            type: 'growth',
            op: 'take',
            versions: window.GrowthRules.versions(t.state(), hero, 'take'),
            boost,
          }),
        );
    return results;
  });
  assert.deepEqual(setup, [null, null, null, null, null]);
  await field(x);
  const b = (s) => click(x, s);
  const power = async (by, i) => {
    await b('[data-fight-powers]');
    await b('[data-owner-power=' + by + ']');
    await b('[data-power="' + i + '"] [data-use]');
    await expect(x.locator('[data-undo-power]')).toBeVisible();
    await b('.fight-powers .icon-button');
  };
  await power('tess', 3);
  await close(x);
  await open(x, true);
  const copy = await download(x);
  assert.equal(copy.version, 28);
  assert.equal(copy.data.extras.actions[fight].usage[0].uses[0].key, 'evade');
  assert.equal(copy.data.battles[fight].turn, 0);
  await x.reload();
  await field(x);
  await act(x, 'desk');
  await x.locator('[data-act-who]').selectOption('1');
  await expect(x.locator('[data-act-kind=reaction]')).toContainText('Увертливость');
  await act(x, 'close');
  await near(x);
  await miss(x);
  await counts(x, '011');
  await expect(x.locator('[data-act-desk]')).toContainText('Ещё одна атака');
  await miss(x);
  await expect(x.locator('[data-act-desk]')).not.toContainText('Ещё одна атака');
  await power('finn', 1);
  await counts(x, '111');
  await act(x, 'desk');
  await act(x, 'spend=ordinary');
  await act(x, 'close');
  await b('[data-fight-powers]');
  await b('[data-owner-power=finn]');
  await b('[data-undo-power]');
  await expect(x.locator('[data-power-status]')).toContainText('связанный расход');
  await b('.fight-powers .icon-button');
  await counts(x, '011');
  await turn(x);
  await counts(x, '111');
  await b('[data-move]');
  await x.locator('[data-walk-dash]').check();
  await x.locator('.move-square').nth(32).click();
  await b('[data-confirm-move]');
  await counts(x, '101');
  await b('[data-rewind]');
  await counts(x, '111');
  await x.close();
}

export async function checkActions(browser, entry) {
  const { launch } = await import(new URL('lighthouse.mjs', entry).href);
  protocol();
  await withDevices(launch, browser, [], async ({ dm, p, q, tv, table, device }) => {
    const leaks = [],
      seen = new Set();
    for (const [x, who] of [
      [p, 2],
      [q, 0],
      [tv, -1],
    ]) {
      x.on('response', async (r) => {
        if (!r.url().endsWith('/link')) return;
        const data = await r.json().catch(() => null);
        if (!data) return;
        const item = data.trade?.actions;
        if (item) seen.add(who);
        if (
          (x === tv && /"(actions|budget|usage)"/u.test(JSON.stringify(data))) ||
          (item &&
            (who !== item.who || /"(hp|ac|uses|ref|starts|usage)"/u.test(JSON.stringify(item))))
        )
          leaks.push(who);
      });
    }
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
    await close(dm);
    await field(dm);
    await privateField(dm, p, q);
    await manual(dm, p, q);
    await powers(dm, q);
    await dash(dm, q);
    await turns(dm, p, q);
    await reconnect(dm, q);
    await close(dm);
    await expect(seat(p)).toBeHidden({ timeout: 9000 });
    await open(dm, true);
    await restore(device, entry, await download(dm));
    assert.deepEqual(seen, new Set([0, 2]));
    assert.deepEqual(leaks, []);
    await fifth(device, entry);
  });
}
