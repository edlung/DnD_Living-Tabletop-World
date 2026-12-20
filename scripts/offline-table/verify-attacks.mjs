/* global window, document */
import assert from 'node:assert/strict';
import { expect } from '@playwright/test';
import { withDevices } from './verify-devices.mjs';
import { open, load, download } from './verify-backup.mjs';

export function protocol() {
  const s = globalThis.StrikeRules;
  assert.ok(s, 'Targeted attacks need a shared calculator');
  const gear = { hit: 5, count: 2, sides: 6, bonus: 3 };
  const test = (die, ac, damage, extra = 0, adv = 0) => {
    const bag = [...die, ...damage];
    const row = s.roll(gear, ac, extra, adv, () => {
      assert.ok(bag.length);
      return bag.shift();
    });
    assert.equal(bag.length, 0);
    assert.ok(s.valid(row));
    return s.result(row);
  };
  assert.equal(test([1], 1, []).outcome, 'miss');
  assert.equal(test([20], 39, [1, 3, 2, 4]).damage, 13);
  assert.equal(test([6], 11, [3, 4]).outcome, 'hit');
  assert.equal(test([5], 11, []).damage, 0);
  assert.equal(test([1, 20], 39, [1, 1, 1, 1], 0, 1).outcome, 'critical');
  assert.equal(test([20, 1], 1, [], 0, -1).outcome, 'miss');
  assert.equal(test([5], 11, [1, 1], 1).damage, 5);
  assert.deepEqual(s.absorb(5, 4, 7), { hp: 2, temp: 0 });
  assert.deepEqual(s.absorb(3, 4, 999), { hp: 0, temp: 0 });
  const crit = s.roll({ ...gear, bonus: -7 }, 14, 0, 0, (n) => (n === 20 ? 20 : 1));
  assert.equal(s.result(crit).damage, 0);
  for (const a of [
    { dice: [1] },
    { ac: 0 },
    { hits: [7, 1, 1, 1] },
    { hits: [2, 2] },
    { hits: [0, 2, 3, 1] },
    { dice: [21] },
    { dice: [1, 2] },
    { total: 7 },
  ])
    assert.ok(!s.valid({ ...crit, ...a }));
  const c = { type: 'strike', token: 'a'.repeat(32), target: 3, weapon: 1 };
  const t = globalThis.TradeRules;
  assert.ok(t.command(c));
  for (const extra of [
    { target: -1 },
    { target: '4' },
    { target: 7 },
    { weapon: 0 },
    { token: 'X' },
    { hero: 'asya' },
    { damage: 30 },
    { dice: [20] },
    { hit: 10 },
    { ac: 1 },
    { op: 'apply' },
  ])
    assert.equal(t.command({ ...c, ...extra }), false);
  const initial = t.fresh(Object.fromEntries(t.seats.map((k) => [k, { keepsake: k }])));
  assert.equal(t.change(initial, 'finn', c, '3'.repeat(32)).error, 'invalid');
}

const click = (x, s) => x.locator(s).first().click();
const find = (x, k) => x.locator('[data-strike-' + k + ']');
const act = (x, k) => find(x, k).click();
const field = (x, k) => x.locator('.strike [name=' + k + ']');
const see = (x, t) => expect(x.locator('dialog.strike[open]')).toContainText(t, { timeout: 8500 });
const log = (x) => x.evaluate(() => window.StrikeJournal.read());
const close = (x) => click(x, '[data-dismiss]');
const battle = async (x) => {
  await click(x, '[data-action=cast]');
  await click(x, '[data-kind=battle]');
  await click(x, '[data-private-battle]');
};
const manual = async (x, face) => {
  await click(x, '.strike summary');
  await field(x, 'first').fill(String(face));
  await act(x, 'roll');
};
async function fit(x) {
  const bad = await x.evaluate(() => {
    const d = document.querySelector('.strike[open]');
    return [
      ...d.querySelectorAll('button,select,input:not([type=checkbox]),summary'),
      d,
      document.documentElement,
    ]
      .filter((n) => n.offsetHeight && (n.scrollWidth > n.clientWidth + 2 || n.offsetHeight < 44))
      .map((n) => [n.tagName, n.scrollWidth, n.clientWidth, n.offsetHeight]);
  });
  assert.deepEqual(bad, []);
}
async function independent(device, sheet) {
  const x = await device(320, 568, true);
  await x.goto(sheet.href);
  await click(x, '#weapons summary');
  await act(x, 'local');
  await see(x, 'Личный расчёт');
  await fit(x);
  await field(x, 'ac').fill('11');
  await click(x, '.strike summary');
  await field(x, 'hp').fill('9');
  await field(x, 'temp').fill('2');
  await field(x, 'adv').selectOption('1');
  await field(x, 'first').fill('1');
  await field(x, 'second').fill('8');
  await x.evaluate(() => {
    window.StrikeView.random = () => 5;
  });
  await act(x, 'roll');
  await see(x, 'Ровно по защите');
  await see(x, 'Здоровье 9 → 5 · Временные 2 → 0');
  await fit(x);
  await act(x, 'again');
  await field(x, 'ac').fill('1');
  await manual(x, 1);
  await see(x, 'Автоматический промах');
  await expect(x.locator('#hero-hp')).toHaveText('24 / 24');
  assert.equal(await x.evaluate(() => !!window.StrikeBook || !!window.StrikeJournal), false);
  await x.close();
}
async function restore(device, entry, copy) {
  assert.equal(copy.version, 28);
  const x = await device(390, 844, true);
  await x.goto(entry.href);
  await open(x, true);
  const broken = structuredClone(copy);
  broken.data.extras.strikes[0].roll.hits = [88];
  await load(x, broken, false);
  await load(x, copy, true);
  await Promise.all([x.waitForEvent('load'), click(x, '[data-restore]')]);
  await battle(x);
  await act(x, 'open');
  await see(x, 'Применить урон · 5');
  await fit(x);
  await act(x, 'apply');
  await see(x, 'Урон применён');
  await act(x, 'close');
  await expect(x.locator('[data-vitals="4"]')).toHaveText('5 / 10');
  await click(x, '[data-revert-hp="4"]');
  await expect(x.locator('[data-vitals="4"]')).toHaveText('10 / 10');
  await x.close();
}
async function rollback(dm) {
  await dm.evaluate(() => {
    const store = window.EncounterHealth.store;
    const save = store.setItem;
    store.setItem = (k, v) => {
      if (k.includes('encounter-health')) {
        store.setItem = save;
        throw new Error('test');
      }
      save.call(store, k, v);
    };
  });
  await act(dm, 'apply');
  await see(dm, 'Атака не сохранена');
  assert.equal((await log(dm))[0].status, 'waiting');
  await expect(dm.locator('[data-vitals="4"]')).toHaveText('10 / 10');
  await act(dm, 'apply');
  await see(dm, 'Урон применён');
  await expect(dm.locator('[data-vitals="4"]')).toHaveText('5 / 10');
  assert.equal(await dm.evaluate(() => window.StrikeBook.resolve(1, true)), 'strikeExpired');
}
async function shoot(dm, q) {
  const a = (k) => act(dm, k);
  await a('open');
  await fit(dm);
  await a('invite');
  await click(q, '[data-lan-feed]');
  await act(q, 'feed');
  await see(q, 'Выберите цель');
  await field(q, 'target').selectOption('4');
  await field(q, 'weapon').selectOption('2');
  const stale = await dm.evaluate(() => window.StrikeBook.packet().finn.offer.token);
  await a('withdraw');
  await a('invite');
  assert.equal(
    await dm.evaluate(
      (token) =>
        window.BookInventory.commit(
          'finn',
          { type: 'strike', token, target: 4, weapon: 2 },
          'f'.repeat(32),
        ),
      stale,
    ),
    'strikeExpired',
  );
  await see(q, 'новое приглашение');
  await expect(find(q, 'roll')).toHaveCount(0);
  await act(q, 'review');
  await see(q, 'Выберите цель');
  await fit(q);
  const token = await dm.evaluate(() => window.StrikeBook.packet().finn.offer.token);
  const request = { type: 'strike', token, target: 4, weapon: 2 };
  const invalid = await dm.evaluate(async (cmd) => {
    const send = (id, extra) =>
      window.BookInventory.commit(id, { ...cmd, ...extra }, 'a'.repeat(32));
    return [
      await send('asya', {}),
      await send('finn', { target: 0 }),
      await send('finn', { weapon: 23 }),
      await send('finn', { damage: 8 }),
    ];
  }, request);
  assert.deepEqual(invalid, ['strikeExpired', 'strikeMissing', 'strikeMissing', 'invalid']);
  assert.deepEqual(await log(dm), []);
  await field(q, 'weapon').selectOption('2');
  await field(q, 'target').selectOption('4');
  const selected = await field(q, 'target').elementHandle();
  await q.context().setOffline(true);
  await expect(find(q, 'roll')).toBeDisabled({ timeout: 8500 });
  await q.context().setOffline(false);
  await expect(find(q, 'roll')).toBeEnabled({ timeout: 8500 });
  assert.ok(
    await selected.evaluate((control) => control.isConnected),
    'connection change must not replace the selection',
  );
  await expect(field(q, 'target')).toHaveValue('4');
  await expect(field(q, 'weapon')).toHaveValue('2');
  await act(q, 'roll');
  await see(dm, 'Ровно по защите');
  await see(q, 'Мастер подтверждает урон');
  await expect(q.locator('.strike')).not.toContainText('защиты');
  await fit(q);
  await expect(dm.locator('[data-vitals="4"]')).toHaveText('10 / 10');
  const row = (await log(dm))[0];
  assert.equal(row.name, 'Ручной топор');
  assert.equal(row.player, true);
  assert.equal(row.status, 'waiting');
  assert.equal(row.target, 4);
  assert.deepEqual(row.roll.hits, [2]);
  const dup = await dm.evaluate(async (cmd) => {
    const t = window.BookInventory;
    const ticket = t.state().bags.finn.last;
    return [await t.commit('finn', cmd, ticket), await t.commit('finn', cmd, 'b'.repeat(32))];
  }, request);
  assert.deepEqual(dup, [null, 'strikeExpired']);
  assert.equal((await log(dm)).length, 1);
  await a('close');
  await click(dm, '[data-skip]');
  await see(dm, 'Применить урон · 5');
  await a('close');
  await click(dm, '[data-turn]');
  await see(dm, 'Применить урон · 5');
  await a('close');
  await close(dm);
  await open(dm, true);
  const copy = await download(dm);
  await close(dm);
  await battle(dm);
  await a('open');
  await rollback(dm);
  await see(q, 'Урон применён');
  await q.context().setOffline(true);
  await see(q, 'Нет связи');
  await q.context().setOffline(false);
  await expect(find(q, 'notice')).toBeHidden({ timeout: 8500 });
  await see(q, 'Урон применён');
  await a('close');
  await act(q, 'close');
  await close(q);
  return copy;
}

async function correctTestAttack(dm) {
  await expect(find(dm, 'roll')).toBeDisabled();
  await act(dm, 'actions');
  dm.once('dialog', (prompt) => prompt.accept());
  await click(dm, '[data-act-undo=attack]');
  await click(dm, '[data-act-close]');
  await expect(find(dm, 'actions')).toHaveCount(0);
}
async function counter(dm, p) {
  const a = (k) => act(dm, k);
  await dm.evaluate(async () => {
    const t = window.BookInventory;
    const by = 'asya';
    const gear = (op, args) =>
      t.commit(by, { type: 'gear', id: 1, version: t.state().bags[by].version, op, ...args });
    await gear('effect', { effect: { ac: 2 } });
    await gear('equip', { slot: 'weapon' });
    await t.commit(by, { type: 'life', op: 'temp', amount: 3, version: 0 });
    window.TableLAN.refresh();
  });
  await expect(p.locator('[data-sheet-ac]')).toHaveText('13');
  await expect(p.locator('[data-life-temp]')).toContainText('3');
  // The keeper's melee action needs to be adjacent to Asya.
  await click(dm, '[data-piece="3"]');
  await dm.locator('.move-square').nth(42).click();
  await click(dm, '[data-confirm-move]');
  for (let i = 0; i < 3; i++) await click(dm, '[data-turn]');
  await a('open');
  await field(dm, 'target').selectOption('2');
  await see(dm, 'Против защиты 13');
  await manual(dm, 10);
  await see(dm, 'Итог ниже защиты');
  await expect(find(dm, 'apply')).toHaveCount(0);
  await expect(find(p, 'seat')).toBeHidden();
  await a('again');
  await expect(field(dm, 'target')).toHaveValue('2');
  await correctTestAttack(dm);
  await field(dm, 'target').selectOption('2');
  await field(dm, 'shared').check();
  await manual(dm, 20);
  await see(dm, 'Здоровье 24 → 22 · Временные 3 → 0');
  await act(p, 'seat');
  await see(p, 'Мастер подтверждает урон');
  await act(p, 'close');
  await click(p, '[data-hp="-1"]');
  await expect(find(dm, 'apply')).toBeDisabled();
  assert.equal(await dm.evaluate(() => window.StrikeBook.resolve(3, true)), 'strikeExpired');
  await a('cancel');
  await see(dm, 'Урон отменён');
  await expect(find(p, 'seat')).toContainText('Урон отменён');
  await a('again');
  await correctTestAttack(dm);
  await field(dm, 'target').selectOption('2');
  await field(dm, 'shared').check();
  await manual(dm, 20);
  await see(dm, 'Критическое попадание · Урон 5');
  const hp = await dm.evaluate(() => {
    const { hp, temp } = window.BookLife.current('asya');
    return hp - Math.max(0, 5 - temp);
  });
  await a('apply');
  await see(dm, 'Урон применён');
  await expect(p.locator('#hero-hp')).toHaveText(hp + ' / 24');
  await act(p, 'seat');
  await see(p, 'Урон применён');
  await see(p, 'против вашей защиты 13');
  await see(p, 'Временные поглотили');
  await fit(p);
  await expect(p.locator('[data-life-temp]')).toBeHidden();
  await act(p, 'close');
  await a('close');
  const rows = await log(dm);
  assert.deepEqual(
    rows.map((r) => r.status),
    ['done', 'cancel', 'done', 'done'],
  );
  assert.equal(rows[0].roll.ac, 13);
  assert.deepEqual(rows[0].roll.hits, [2, 2]);
}
async function network({ dm, p, q, tv, table, device }, entry) {
  const b = (s) => click(dm, s),
    D = (s) => dm.locator(s);
  await dm.goto(table.book);
  await b('[data-action=desk]');
  await b('[data-devices]');
  await b('[data-sharing]');
  const code = await D('[data-code=player]').innerText(),
    screen = await D('[data-code=tv]').innerText();
  const join = async (x, c) => {
    await x.goto(table.guest + '#' + c);
    await x.waitForURL('**/*.html');
  };
  await Promise.all([join(p, code), join(q, code), join(tv, screen)]);
  await click(p, '[data-hero=asya]');
  await click(q, '[data-hero=finn]');
  await expect(D('[data-member=finn]')).toContainText('На связи');
  await b('[data-lan-back]');
  await close(dm);
  await battle(dm);
  const leaks = [];
  for (const x of [p, q, tv]) {
    x.on('response', async (r) => {
      if (!r.url().endsWith('/link')) return;
      const data = await r.json().catch(() => null);
      const item = data?.trade?.strike;
      if (x === tv && /Смотритель причала|Помощник смотрителя|"strike"/u.test(JSON.stringify(data)))
        leaks.push('tv');
      if (
        item &&
        (/"(ac|hp|temp|profile|weapon|fight|roll|version)"|Мягкий упор/u.test(
          JSON.stringify(item),
        ) ||
          (x === p && (item.offer || item.receipt?.index !== 2)) ||
          (x === q && item.receipt && item.receipt.index !== 4))
      )
        leaks.push('seat');
    });
  }
  await dm.evaluate(() => {
    window.StrikeView.random = (n) => (n === 20 ? 6 : 2);
  });
  const copy = await shoot(dm, q);
  await counter(dm, p);
  await restore(device, entry, copy);
  assert.deepEqual(leaks, []);
}
export async function checkAttacks(browser, entry, sheet) {
  const { launch } = await import(new URL('lighthouse.mjs', entry).href);
  protocol();
  await withDevices(launch, browser, [], async (devices) => {
    await independent(devices.device, sheet);
    await network(devices, entry);
  });
}
