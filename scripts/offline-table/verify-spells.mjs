/* global window */
import assert from 'node:assert/strict';
import { expect } from '@playwright/test';
import { withDevices, connectBattle, openField, reloadSynced } from './verify-devices.mjs';
import { open, download, load } from './verify-backup.mjs';

const heal = { key: 'word', circle: 2, target: 0 };
const detect = { key: 'sense', circle: 1, replace: false };
const custom = { key: 'spellMain', circle: 1, name: 'Огни', rounds: 10, replace: false };
const act = (choice, token = 'a'.repeat(32)) => ({ type: 'act', op: 'tactic', choice, token });
export function protocol() {
  const S = globalThis.SpellRules,
    A = globalThis.ActionRules;
  assert.ok(S, 'The book must resolve combat spells and Concentration');
  for (const c of [
    heal,
    detect,
    custom,
    { ...custom, key: 'spellBonus', rounds: 0 },
    { key: 'endFocus' },
  ]) {
    assert.ok(globalThis.TradeRules.command(act(c)));
    for (const extra of [
      { roll: 20 },
      { success: true },
      { dc: 1 },
      { hp: 7 },
      { who: 1 },
      { cost: 0 },
      { bonus: 9 },
    ]) {
      assert.ok(!globalThis.TradeRules.command(act({ ...c, ...extra })));
    }
  }
  for (const c of [
    { ...heal, target: 3 },
    { ...heal, circle: 0 },
    { ...detect, circle: 4 },
    { ...heal, circle: 1.5 },
    { ...detect, replace: 1 },
    { ...custom, rounds: 99999 },
    { ...custom, name: ' ' },
    { ...custom, name: 'Лечащее слово' },
  ]) {
    assert.ok(!globalThis.TradeRules.command(act(c)));
  }
  assert.deepEqual([1, 21, 22, 23, 90].map(S.dc), [10, 10, 11, 11, 30]);
  assert.deepEqual(
    S.healing(3, 4, () => 3),
    { dice: [3, 3, 3, 3, 3, 3], total: 22 },
  );
  for (const key of ['word', 'sense', 'spellMain', 'spellBonus', 'heal', 'detect']) {
    const b = A.budget([key], 'asya', 5, true);
    for (const other of S.casts) assert.ok(!A.available(b, other));
  }
  assert.ok(!A.available(A.budget([], 'asya', 3, false), 'word'));
  assert.ok(!A.available(A.budget([], 'asya', 3, true, { hp: 0 }), 'sense'));
}

const fight = 'dock-keepers';
const click = (x, s) => x.locator(s).first().click();
const field = (x, k) => x.locator('[data-spell-' + k + ']');
const set = (x, k, value) => field(x, k).selectOption(String(value));
const choose = (x, n) =>
  field(x, 'slots')
    .locator('input')
    .nth(n - 1)
    .click();
const cast = (x) => field(x, 'cast').click();
const menu = (x, op) => click(x, '[data-act-' + op + ']');
const note = (x, text) => expect(field(x, 'note')).toContainText(text, { timeout: 9000 });
const turn = async (dm, n = 1) => {
  for (let i = 0; i < n; i++) await click(dm, '[data-turn]');
};
const start = async (dm, p) => {
  await click(dm, '[data-project]');
  await turn(dm, 2);
  await expect(p.locator('[data-act-seat]')).toContainText('Ваш ход', { timeout: 9000 });
};
const dice = (dm, n) =>
  dm.evaluate((n) => {
    window.StrikeView.random = (s) => (s === 20 ? n : 2);
  }, n);
const read = (x) => x.evaluate(() => window.BookInventory.state());
const magic = async (x) => (await read(x)).powers.asya.magic;
const life = async (x, who, op, amount) => {
  const error = await x.evaluate(
    async ({ who, op, amount }) => {
      const cmd = { type: 'life', op, version: window.BookLife.current(who).version };
      if (typeof amount === 'string') cmd.label = amount;
      else if (amount !== undefined) cmd.amount = amount;
      const err = await window.BookInventory.commit(who, cmd);
      window.TableLAN?.refresh();
      return err;
    },
    { who, op, amount },
  );
  assert.equal(error, null);
};
const token = (x, id = 'asya') => x.evaluate((id) => window.ActionBook.packet()?.[id]?.token, id);
const request = (x, change, by = 'asya', ticket = 'a'.repeat(32)) =>
  x.evaluate(({ change, by, ticket }) => window.BookInventory.commit(by, change, ticket), {
    change,
    by,
    ticket,
  });
async function fit(x) {
  assert.ok(
    await x
      .locator('dialog.act-menu')
      .evaluate(
        (d) =>
          d.scrollWidth <= d.clientWidth + 1 &&
          [...d.querySelectorAll('.spells button,.spells select,[data-spell-slots] span')]
            .filter((b) => b.offsetHeight)
            .every((b) => b.scrollWidth <= b.clientWidth + 1 && b.offsetHeight >= 44),
      ),
  );
}
async function failWrite(dm) {
  await dm.evaluate(() => {
    const set = Storage.prototype.setItem;
    Storage.prototype.setItem = function (k, value) {
      if (k.endsWith(':inventory')) {
        Storage.prototype.setItem = set;
        throw new Error('quota');
      }
      return set.call(this, k, value);
    };
  });
}
async function healing({ dm, p, q, tv }) {
  await click(dm, '[data-piece="1"]');
  await dm.locator('.move-square').nth(32).click();
  await click(dm, '[data-confirm-move]');
  await start(dm, p);
  await menu(p, 'seat');
  await expect(field(p, 'stock')).toContainText('I 4/4');
  await expect(field(p, 'cast')).toBeDisabled();
  await menu(q, 'seat');
  await expect(q.locator('[data-act-spells]')).toBeHidden();
  await menu(q, 'close');
  const old = await token(dm);
  assert.equal(await request(dm, act(heal, await token(dm, 'finn')), 'finn'), 'spellBlocked');
  assert.equal(await request(dm, act({ ...heal, circle: 3 }, old)), 'spent');
  assert.equal(await request(dm, act(heal, old)), 'spellFull');
  assert.equal(
    await request(dm, { type: 'power', op: 'use', version: 0, index: 1, spell: 'Лечащее слово' }),
    'spellTurn',
  );
  assert.equal(await request(dm, act({ ...heal, roll: 5 }, old)), 'invalid');
  await life(dm, 'finn', 'damage', 6);
  assert.equal(await request(dm, act(heal, old)), 'actStale');
  await click(dm, '[data-sight-open]');
  await click(dm, '[data-brush="4"]');
  await click(dm, '[data-sight-square="31"]');
  await click(dm, '[data-sight-save]');
  const finn = field(p, 'target').locator('option[value="0"]');
  await expect(finn).toContainText('Нет линии видимости');
  assert.equal(await request(dm, act(heal, await token(dm))), 'spellBlocked');
  await click(dm, '[data-sight-open]');
  await click(dm, '[data-sight-clear]');
  await click(dm, '[data-sight-save]');
  await expect(finn).toBeEnabled();
  await life(dm, 'asya', 'add', 'Ослепление');
  await expect(field(p, 'target').locator('option[value="0"]')).toBeDisabled();
  assert.equal(await request(dm, act(heal, await token(dm))), 'spellBlocked');
  await life(dm, 'asya', 'remove', 'Ослепление');
  await expect(field(p, 'target').locator('option[value="0"]')).toBeEnabled();
  await dice(dm, 10);
  await choose(p, 2);
  await set(p, 'target', 0);
  await expect(field(p, 'preview')).toContainText('4d4 +3');
  await fit(p);
  await failWrite(dm);
  await cast(p);
  await expect(p.locator('[data-act-alert]')).toContainText('не сохранила', { timeout: 9000 });
  assert.equal((await read(dm)).life.finn.hp, 25);
  assert.equal((await read(dm)).powers, undefined);
  assert.equal(await dm.evaluate(() => window.ActionLedger.snapshot()), null);
  // Commit the request but lose its acknowledgement. No replay on reconnect.
  const ticket = await token(dm);
  let lost = false;
  await p.route('**/link', async (r) => {
    if (!lost && r.request().postDataJSON().action === 'trade') {
      await r.fetch();
      lost = true;
    }
    return lost ? r.abort() : r.continue();
  });
  await cast(p);
  await expect(p.locator('[data-act-offline]')).toBeVisible({ timeout: 12000 });
  await expect(field(p, 'cast')).toBeDisabled();
  await expect(q.locator('#hero-hp')).toContainText('31 / 31');
  await expect(q.locator('[data-correction]')).toContainText('Ася · Лечащее слово');
  await p.unroute('**/link');
  await note(p, 'восстановлено +6');
  await expect(field(p, 'stock')).toContainText('II 1/2');
  await set(p, 'pick', 'sense');
  await expect(field(p, 'cast')).toBeDisabled();
  await expect(field(p, 'reason')).toContainText('уже потрачена');
  const d = await read(dm);
  assert.equal(d.life.finn.version, 2);
  assert.equal(d.life.finn.log[0].amount, 11);
  assert.equal(d.powers.asya.log[0].undo, null);
  assert.equal(await request(dm, act(heal, ticket), 'asya', d.bags.asya.last), null);
  assert.equal(await request(dm, act(heal, ticket)), 'actStale');
  assert.equal(await request(dm, act(detect, await token(dm))), 'actSpent');
  assert.equal(await request(dm, { type: 'power', op: 'undo', version: 1 }), 'changed');
  assert.deepEqual(await read(dm), d);
  await menu(dm, 'desk');
  await note(dm, '4d4 +3');
  await expect(dm.locator('[data-act-kind=bonus]')).toContainText('Лечащее слово');
  await expect(dm.locator('[data-act-kind=main]')).toContainText('1 / 1');
  await expect(tv.locator('body')).not.toContainText(/Лечащее слово|Ячейки|Концентрация/);
}
async function concentration({ dm, p, q, tv }) {
  const leaked = [];
  for (const receiver of [q, tv])
    receiver.on('response', async (r) => {
      if (!r.url().endsWith('/link')) return;
      const text = await r.text().catch(() => '');
      if (/Обнаружение магии|Огни|Концентрация|["]spells["]|["]rewind["]/u.test(text))
        leaked.push('private spell data');
    });
  await p.setViewportSize({ width: 320, height: 568 });
  await click(dm, '[data-piece="3"]');
  await dm.locator('.move-square').nth(42).click();
  await click(dm, '[data-confirm-move]');
  await start(dm, p);
  await click(p, '[data-phone-powers]');
  await p.locator('[data-power="1"] [data-spell]').selectOption('Обнаружение магии');
  await click(p, '[data-power="1"] [data-use]');
  await expect(field(p, 'pick')).toHaveValue('sense');
  await fit(p);
  await cast(p);
  await note(p, 'Обнаружение магии');
  await expect(field(p, 'focus')).toContainText('10 мин');
  await expect(field(p, 'area')).toContainText('№1, №2, №4.');
  await expect(field(p, 'area')).not.toContainText('№5');
  await menu(p, 'close');
  await expect(p.locator('[data-power-focus]')).toContainText('Обнаружение магии');
  await click(p, '[data-dismiss]');
  await life(dm, 'asya', 'temp', 28);
  await turn(dm);
  await dice(dm, 8);
  await click(dm, '[data-strike-open]');
  await dm.locator('.strike [name=target]').selectOption('2');
  await click(dm, '.strike [data-strike-settings] summary');
  await dm.locator('.strike [name=first]').fill('20');
  await click(dm, '[data-strike-roll]');
  await expect(dm.locator('[data-strike-apply]')).toBeEnabled();
  assert.equal((await magic(dm)).rewind, undefined);
  await click(dm, '[data-strike-apply]');
  await expect(dm.locator('dialog.strike')).toContainText('Концентрация сохранена');
  await click(dm, '[data-strike-close]');
  await expect(p.locator('[data-life-alert]')).toContainText('8 +2 = 10 · СЛ 10');
  assert.equal((await read(dm)).life.asya.hp, 24);
  assert.equal((await read(dm)).life.asya.temp, 23);
  await menu(p, 'seat');
  await expect(field(p, 'note')).toBeVisible();
  await fit(p);
  await expect(field(p, 'cast')).toBeDisabled();
  await turn(dm, 4);
  await expect(field(p, 'focus')).toContainText('9 мин 54 с');
  await click(dm, '[data-previous-turn]');
  await turn(dm);
  assert.equal((await magic(dm)).focus.left, 99);
  await dice(dm, 9);
  await life(dm, 'asya', 'damage', 24);
  await note(p, '11 · СЛ 12');
  await expect(field(p, 'focus')).toBeHidden();
  await life(dm, 'asya', 'undo');
  await note(p, 'Концентрация восстановлена');
  await expect(field(p, 'focus')).toContainText('9 мин 54 с');
  assert.equal(await request(dm, act(custom, await token(dm))), 'spellReplace');
  await set(p, 'pick', 'spellMain');
  await field(p, 'name').fill('Огни <моря>');
  await set(p, 'time', 10);
  await set(p, 'cost', 'spellBonus');
  await expect(field(p, 'cast')).toBeDisabled();
  await field(p, 'replace').locator('input').check();
  await cast(p);
  await note(p, 'вместо');
  await expect(field(p, 'focus')).toContainText('Огни <моря> · 1 мин');
  await expect(field(p, 'stock')).toContainText('I 2/4');
  assert.equal(
    await q.evaluate(() => window.SheetInventory.current('finn').powers.magic),
    undefined,
  );
  await expect(tv.locator('body')).not.toContainText(/Концентрация|Огни|Обнаружение/);
  await menu(p, 'close');
  await reloadSynced(p);
  await expect(p.locator('[data-act-seat]')).toContainText('Огни <моря>');
  await menu(p, 'seat');
  p.once('dialog', (d) => d.accept());
  await field(p, 'end').click();
  await note(p, 'Концентрация завершена');
  await expect(field(p, 'stock')).toContainText('I 2/4');
  assert.equal((await magic(dm)).focus, null);
  assert.deepEqual(leaked, []);
}

async function recovery({ dm, device, p }, entry) {
  await turn(dm, 2);
  await menu(dm, 'desk');
  await set(dm, 'pick', 'sense');
  await cast(dm);
  await note(dm, 'Обнаружение магии');
  await expect(p.locator('[data-act-seat]')).toBeHidden();
  await turnWhileClosed(dm);
  await life(dm, 'asya', 'damage', 13);
  const m = await magic(dm);
  assert.equal(m.focus.left, 99);
  await menu(dm, 'desk');
  await set(dm, 'target', 2);
  await cast(dm);
  await note(dm, 'восстановлено +7');
  await expect(field(dm, 'focus')).toContainText('9 мин 54 с');
  await menu(dm, 'close');
  await click(dm, '[data-dismiss]');
  await open(dm, true);
  const copy = await download(dm);
  assert.equal(copy.version, 32);
  const x = await device(390, 844, true);
  await x.goto(entry.href);
  await open(x, true);
  for (const change of [
    (e) => (e.inventory.powers.asya.magic.focus.left = 101),
    (e) => (e.inventory.powers.asya.magic.focus.left = 0),
    (e) => (e.inventory.powers.asya.magic.focus.secret = 'extra'),
    (e) => delete e.inventory.powers.asya.magic,
    (e) => (e.inventory.powers.finn.magic = e.inventory.powers.asya.magic),
    (e) => (e.actions[fight].usage[0].uses[0].ref = 999),
    (e) => e.actions[fight].usage[0].uses.push({ key: 'sense', ref: 3 }),
    (e) => (e.actions[fight].spellRound = -1),
  ]) {
    const bad = structuredClone(copy);
    change(bad.data.extras);
    await load(x, bad, false);
  }
  await load(x, { ...copy, version: 31 }, false);
  await load(x, copy, true);
  await Promise.all([x.waitForEvent('load'), click(x, '[data-restore]')]);
  await openField(x);
  await menu(x, 'desk');
  await note(x, 'восстановлено +7');
  await expect(field(x, 'focus')).toContainText('9 мин 54 с');
  await expect(field(x, 'stock')).toContainText('I 2/4');
  await expect(field(x, 'cast')).toBeDisabled();
  await life(x, 'asya', 'add', 'Паралич');
  await note(x, 'Концентрация потеряна');
  await life(x, 'asya', 'undo');
  assert.equal((await magic(x)).focus.left, 99);
  await life(x, 'asya', 'damage', 50);
  assert.equal((await magic(x)).focus, null);
  await note(x, 'Нет здоровья');
  // A delayed HP undo must not refund the six seconds of the next round.
  await turnWhileClosed(x);
  await life(x, 'asya', 'undo');
  assert.equal((await magic(x)).focus.left, 98);
  await menu(x, 'desk');
  await expect(field(x, 'focus')).toContainText('9 мин 48 с');
  assert.equal(
    await x.evaluate(() =>
      window.BookInventory.commit('asya', { type: 'calendar', op: 'set', rev: 0, at: 1090 }),
    ),
    null,
  );
  await note(x, 'Время вышло');
  assert.equal((await magic(x)).focus, null);
}
async function turnWhileClosed(dm) {
  await menu(dm, 'close');
  await turn(dm, 5);
  await dice(dm, 20);
}
async function growth({ dm, p }) {
  const errors = await dm.evaluate(async () => {
    const B = window.BookInventory;
    const commit = (c) => B.commit('asya', { type: 'growth', ...c });
    return [
      await commit({ op: 'award', scope: 'each', versions: [0, 0, 0], amount: 5600, note: 'Путь' }),
      await commit({ op: 'take', versions: [1, 0, 0], boost: ['wis', 'wis'] }),
      await commit({ op: 'take', versions: [2, 1, 1], boost: [] }),
    ];
  });
  assert.deepEqual(errors, [null, null, null]);
  await life(dm, 'asya', 'damage', 25);
  await dice(dm, 20);
  await start(dm, p);
  await menu(p, 'seat');
  await expect(field(p, 'stock')).toContainText('III 2/2');
  await choose(p, 3);
  await set(p, 'target', 2);
  await expect(field(p, 'preview')).toContainText('6d4 +4');
  await fit(p);
  await cast(p);
  await note(p, 'восстановлено +16');
  await expect(field(p, 'stock')).toContainText('III 1/2');
  await menu(p, 'close');
  await turn(dm, 5);
  await menu(dm, 'desk');
  await set(dm, 'pick', 'sense');
  await cast(dm);
  await menu(dm, 'close');
  await click(dm, '[data-fight-powers]');
  await click(dm, '[data-rest=short]');
  await expect(dm.locator('[data-recovery]')).toContainText('Завершится концентрация');
  await click(dm, '[data-confirm-rest]');
  await expect(dm.locator('[data-power-focus]')).toBeHidden();
  await expect(p.locator('[data-act-seat]')).toContainText('III 1/2');
  await click(dm, '[data-rest=long]');
  await click(dm, '[data-confirm-rest]');
  await expect(p.locator('[data-act-seat]')).toContainText('III 2/2');
  await expect(p.locator('[data-act-seat]')).not.toContainText('Концентрация');
}
export async function checkSpells(browser, entry) {
  const { launch } = await import(new URL('lighthouse.mjs', entry).href);
  protocol();
  for (const run of [healing, concentration, recovery, growth]) {
    await withDevices(launch, browser, [], async (devices) => {
      await connectBattle(devices);
      await run(devices, entry);
    });
  }
}
