/* global window */
import assert from 'node:assert/strict';
import { expect } from '@playwright/test';
import { withDevices, connectBattle, openField } from './verify-devices.mjs';
import { open, download, load } from './verify-backup.mjs';

export function protocol() {
  const T = globalThis.TacticRules;
  assert.ok(T, 'The action menu needs a validated choice for the five combat actions');
  const A = globalThis.ActionRules,
    R = globalThis.SightRules;
  const command = (choice) =>
    globalThis.TradeRules.command({ type: 'act', op: 'tactic', token: 'c'.repeat(32), choice });
  const ready = { key: 'ready', target: 3, weapon: 1, trigger: 'Подойдёт к борту' };
  for (const choice of [
    { key: 'dash' },
    { key: 'disengage' },
    { key: 'dodge' },
    { key: 'help', target: 4 },
    ready,
    { key: 'ready', task: 'Закрыть дверь', trigger: 'Войдёт Тэс' },
    { key: 'fire' },
    { key: 'dex' },
    { key: 'drop' },
    { key: 'undo', item: 'help' },
  ]) {
    assert.ok(command(choice));
    for (const extra of [
      { who: 0 },
      { hp: 5 },
      { cost: 'bonus' },
      { done: true },
      { adv: 1 },
      { ref: 1 },
    ])
      assert.ok(!command({ ...choice, ...extra }));
  }
  for (const bad of [
    null,
    {},
    { key: 'release' },
    { key: 'help' },
    { ...ready, weapon: -1 },
    { ...ready, trigger: ' ' },
    { ...ready, trigger: 'x'.repeat(101) },
    { ...ready, target: 5 },
    { ...ready, task: 'x' },
    { key: 'undo', item: 'attack' },
  ])
    assert.ok(!command(bad));
  const ray = { a: 21, b: 22, level: 0, near: false, at: -1, aim: false, sight: 0 };
  for (const manual of [-1, 0, 1])
    for (const help of [false, true])
      for (const dodge of [false, true])
        for (const aim of [false, true]) {
          const plan = R.plan({ ...ray, aim }, 'bow', manual, { help, dodge });
          assert.equal(
            plan.adv,
            Number(help || manual === 1) - Number(dodge || aim || manual === -1),
          );
        }
  assert.equal(A.budget(['ready', 'release'], 'finn', 5, false).reaction, 0);
  assert.equal(A.budget(['ready'], 'finn', 5, true).extra, false);
}

const click = (x, s) => x.locator(s).first().click();
const act = (x, k) => click(x, '[data-act-' + k + ']');
const close = (x) => click(x, '[data-dismiss]');
const choose = (x, k) => click(x, '[data-tactic="' + k + '"]');
const field = (x, k) => x.locator('[data-tactic-' + k + ']');
const undo = (x, k) => field(x, 'undo="' + k + '"').click();
const card = (x, k) => field(x, 'card="' + k + '"');
const note = (x, k, txt) => expect(card(x, k)).toContainText(txt, { timeout: 9000 });
const turn = (x) => click(x, '[data-turn]');
const strike = (x, k) => click(x, '[data-strike-' + k + ']');
const move = async (x, who, to) => {
  await click(x, '[data-piece="' + who + '"]');
  await x.locator('.move-square').nth(to).click();
  await click(x, '[data-confirm-move]');
};
const fight = 'dock-keepers';
const first = (x) => x.evaluate(() => window.StrikeJournal.read()[0]);
const ledger = (x) => x.evaluate((id) => window.ActionLedger.snapshot()?.[id]?.usage ?? [], fight);
const left = (x, value) =>
  expect(x.locator('.act-strip:visible b')).toHaveText(value.split(''), { timeout: 9000 });
async function fit(x) {
  const widths = await x
    .locator('.act-menu')
    .evaluate((d) => [
      d.scrollWidth - d.clientWidth,
      ...Array.from(d.querySelectorAll('[data-act-tactics] button'), (b) =>
        Math.max(44 - b.offsetHeight, b.scrollWidth - b.clientWidth),
      ),
    ]);
  assert.ok(widths.every((w) => w <= 1));
}
async function dice(x, values) {
  await x.evaluate(
    (vals) => (window.StrikeView.random = (n) => (n === 20 ? vals.shift() : 2)),
    values,
  );
}
async function runAndWithdraw(dm, q) {
  await act(dm, 'desk');
  await fit(dm);
  await expect(dm.locator('[data-tactic=help]')).toBeDisabled();
  await choose(dm, 'dash');
  await note(dm, 'dash', '60 фт');
  await act(dm, 'close');
  await left(dm, '011');
  await expect(q.locator('[data-act-seat]')).toBeHidden();
  await move(dm, 0, 24);
  await expect(dm.locator('[data-walk-left]')).toHaveText('45 фт');
  await act(dm, 'desk');
  await expect(field(dm, 'undo=dash')).toHaveCount(0);
  await act(dm, 'close');
  await click(dm, '[data-rewind]');
  await act(dm, 'desk');
  await undo(dm, 'dash');
  await act(dm, 'close');
  await left(dm, '111');
  await move(dm, 3, 22);
  await click(dm, '[data-project]');
  await left(q, '111');
  await act(q, 'seat');
  await fit(q);
  await choose(q, 'dash');
  await note(q, 'dash', '60 фт');
  await act(dm, 'desk');
  await note(dm, 'dash', '60 фт');
  await undo(dm, 'dash');
  await expect(q.locator('[data-tactic=disengage]')).toBeEnabled();
  await choose(q, 'disengage');
  await note(dm, 'disengage', 'До конца хода');
  await act(dm, 'close');
  await act(q, 'close');
  await left(q, '011');
  await move(dm, 0, 20);
  await expect(dm.locator('[data-reach-info]')).toHaveCount(0);
  await expect(q.locator('[data-walk-seat]')).toContainText('25 фт');
  await click(dm, '[data-rewind]');
  await act(q, 'seat');
  await undo(q, 'disengage');
  await left(dm, '111');
  await act(q, 'close');
}
async function aid({ dm, q, p }) {
  await runAndWithdraw(dm, q);
  const token = await dm.evaluate(() => window.ActionBook.packet().finn.token);
  const send = (by, target) =>
    dm.evaluate(
      ({ by, token, target }) =>
        window.BookInventory.commit(
          by,
          { type: 'act', token, op: 'tactic', choice: { key: 'help', target } },
          'd'.repeat(32),
        ),
      { by, target, token },
    );
  assert.equal(await send('asya', 3), 'actStale');
  assert.equal(await send('finn', 4), 'tacticBlocked');
  await act(q, 'seat');
  await choose(q, 'help');
  await fit(q);
  await expect(field(q, 'target').locator('option')).toHaveCount(1);
  await field(q, 'confirm').click();
  await note(q, 'help', 'Смотритель');
  await act(q, 'close');
  await left(dm, '011');
  assert.equal(await send('finn', 3), 'actStale');
  await turn(dm);
  await left(q, '––1');
  await left(dm, '111');
  await act(dm, 'desk');
  await choose(dm, 'dash');
  await note(dm, 'cunningDash', '60 фт');
  await choose(dm, 'disengage');
  await note(dm, 'disengage', 'До конца хода');
  await left(dm, '001');
  await undo(dm, 'disengage');
  await undo(dm, 'cunningDash');
  await choose(dm, 'disengage');
  await note(dm, 'slip', 'До конца хода');
  await left(dm, '101');
  await undo(dm, 'slip');
  await act(dm, 'close');
  await dice(dm, [3, 16]);
  await strike(dm, 'open');
  await expect(dm.locator('[data-sight-check]')).toContainText('Помощь союзника');
  await strike(dm, 'roll');
  await expect(dm.locator('[data-strike-apply]')).toBeEnabled();
  const hit = await first(dm);
  assert.equal(hit.roll.adv, 1);
  assert.deepEqual(hit.roll.dice, [3, 16]);
  await strike(dm, 'apply');
  await strike(dm, 'close');
  await act(q, 'seat');
  await note(q, 'help', 'Преимущество учтено');
  await act(q, 'close');
  await turn(dm);
  await left(p, '111');
  await strike(dm, 'open');
  await expect(dm.locator('[data-sight-check]')).not.toContainText('Помощь союзника');
  await strike(dm, 'close');
}

const secret = 'За колоколом <стража>';
async function restore(device, entry, copy) {
  const x = await device(390, 844, true);
  await x.goto(entry.href);
  await open(x, true);
  assert.equal(copy.version, 30);
  const use = (d, key) => d.actions[fight].usage[0].uses.find((u) => u.key === key);
  for (const fn of [
    (d) => (use(d, 'ready').detail.trigger = ' '),
    (d) => (use(d, 'ready').detail.target = 0),
    (d) => (use(d, 'ready').detail.status = 'held'),
    (d) => (use(d, 'ready').detail.weapon = 2),
    (d) => (use(d, 'release').key = 'react'),
    (d) => (d.strikes[0].prepared = false),
    (d) => (d.strikes[0].target = 4),
  ]) {
    const bad = structuredClone(copy);
    fn(bad.data.extras);
    await load(x, bad, false);
  }
  await load(x, { ...copy, version: 29 }, false);
  await load(x, copy, true);
  await Promise.all([x.waitForEvent('load'), click(x, '[data-restore]')]);
  await openField(x);
  await strike(x, 'open');
  await expect(x.locator('dialog.strike')).toContainText('Подготовленная атака');
  await strike(x, 'apply');
  await strike(x, 'again');
  await expect(x.locator('[data-vitals="3"]')).toHaveText('5 / 10');
  await act(x, 'desk');
  await x.locator('[data-act-who]').selectOption('0');
  await note(x, 'ready', 'Реакция потрачена');
  await expect(x.locator('[data-tactic=fire]')).toHaveCount(0);
  await act(x, 'close');
  for (let i = 0; i < 4; i++) await turn(x);
  await left(x, '111');
  await expect(x.locator('[data-act-tags]')).toHaveCount(0);
  await x.close();
}
async function prepared({ dm, q, p, tv, device }, entry) {
  const leaks = [];
  let marked = false;
  for (const x of [q, p, tv])
    x.on('response', async (r) => {
      if (!r.url().endsWith('/link')) return;
      const data = await r.json().catch(() => null);
      if (!data) return;
      if (JSON.stringify(data).includes(secret)) {
        if (x !== q) leaks.push('trigger');
        else marked = true;
      }
      if (x === tv && data.trade?.actions) leaks.push('tv');
      if (
        /"(hp|ac|profile|usage|starts|ref|uses)"/u.test(JSON.stringify(data.trade?.actions ?? {}))
      )
        leaks.push('private');
    });
  await move(dm, 3, 22);
  await click(dm, '[data-project]');
  await left(q, '111');
  await act(q, 'seat');
  await choose(q, 'ready');
  await field(q, 'trigger').fill(secret);
  await fit(q);
  await q.locator('.act-menu').evaluate((d) => (d.scrollTop = d.scrollHeight));
  await q.context().setOffline(true);
  await expect(q.locator('[data-act-offline]')).toBeInViewport({ ratio: 0.95, timeout: 10000 });
  await expect(field(q, 'confirm')).toBeDisabled();
  await q.context().setOffline(false);
  await expect(field(q, 'confirm')).toBeEnabled({ timeout: 12000 });
  await expect(field(q, 'trigger')).toHaveValue(secret);
  await field(q, 'confirm').click();
  await note(q, 'ready', secret);
  await expect(q.locator('[data-tactic=fire]')).toHaveCount(0);
  await left(dm, '011');
  await turn(dm);
  await left(q, '––1');
  await left(dm, '111');
  await expect(q.locator('[data-tactic=fire]')).toBeEnabled();
  await expect(dm.locator('[data-act-desk]')).toContainText('Подготовлено');
  await act(dm, 'desk');
  await click(dm, '[data-check-ready="0"]');
  await note(dm, 'ready', secret);
  await act(dm, 'close');
  await move(dm, 3, 26);
  await expect(q.locator('[data-tactic=fire]')).toBeDisabled();
  await note(q, 'ready', 'вне дальности');
  await click(dm, '[data-rewind]');
  await expect(q.locator('[data-tactic=fire]')).toBeEnabled();
  await dm.evaluate(() => {
    const store = window.EncounterHealth.store,
      write = store.setItem;
    store.setItem = (k, v) => {
      if (k.includes('actions')) {
        store.setItem = write;
        throw new Error('quota');
      }
      return write.call(store, k, v);
    };
  });
  await dice(dm, [16]);
  await choose(q, 'fire');
  await expect(q.locator('[data-act-alert]')).toContainText('не сохранена', { timeout: 8000 });
  assert.equal(await first(dm), undefined);
  await left(q, '––1');
  await left(dm, '111');
  const old = await dm.evaluate(() => window.ActionBook.packet().finn.token);
  await dice(dm, [16]);
  await choose(q, 'fire');
  await left(q, '––0');
  await expect(q.locator('.strike-verdict')).toContainText('Подготовленная атака');
  await expect(dm.locator('[data-strike-open]')).toContainText('Урон');
  assert.equal(
    await dm.evaluate(
      (token) =>
        window.BookInventory.commit(
          'finn',
          { type: 'act', token, op: 'tactic', choice: { key: 'fire' } },
          'f'.repeat(32),
        ),
      old,
    ),
    'actStale',
  );
  const hit = await first(dm);
  assert.deepEqual(
    [hit.target, hit.turn, hit.prepared, hit.player, hit.status],
    [3, 0, true, true, 'waiting'],
  );
  await left(dm, '111');
  await expect(tv.locator('.battle-key li strong').nth(3)).toHaveText('В3');
  await click(dm, '[data-move]');
  await expect(dm.locator('[data-strike-apply]')).toBeEnabled();
  await strike(dm, 'close');
  await close(dm);
  await open(dm, true);
  const copy = await download(dm);
  await restore(device, entry, copy);
  assert.ok(marked);
  assert.deepEqual(leaks, []);
}

async function dodge({ dm, q }) {
  await move(dm, 3, 22);
  await click(dm, '[data-project]');
  await left(q, '111');
  await act(q, 'seat');
  await choose(q, 'dodge');
  await note(q, 'dodge', 'спасброски');
  await dice(dm, [4, 15]);
  await choose(q, 'dex');
  await note(q, 'dodge', '4 и 15 → 15 +1 = 16');
  await act(dm, 'desk');
  await note(dm, 'dodge', '4 и 15 → 15 +1 = 16');
  await act(dm, 'close');
  await act(q, 'close');
  await dice(dm, [17, 1]);
  await move(dm, 0, 20);
  await expect(dm.locator('[data-sight-check]')).toContainText('Уклонение цели');
  await strike(dm, 'roll');
  await expect(dm.locator('dialog.strike')).toContainText('Автоматический промах');
  const miss = await first(dm);
  assert.equal(miss.roll.adv, -1);
  assert.deepEqual(miss.roll.dice, [17, 1]);
  await click(dm, '[data-reach-stop]');
  for (let i = 0; i < 3; i++) await turn(dm);
  await strike(dm, 'open');
  await expect(dm.locator('[data-sight-check]')).toContainText('Уклонение');
  await click(dm, '[data-strike-settings] summary');
  await dm.locator('.strike [name=adv]').selectOption('1');
  await expect(dm.locator('[data-sight-check]')).toContainText('погашены');
  await strike(dm, 'close');
  const set = async (op, version) =>
    dm.evaluate(
      ({ op, version }) =>
        window.BookInventory.commit('finn', { type: 'life', op, label: 'Схвачен', version }),
      { op, version },
    );
  await set('add', 0);
  await strike(dm, 'open');
  await expect(dm.locator('[data-sight-check]')).not.toContainText('Уклонение');
  await strike(dm, 'close');
  await set('remove', 1);
  await strike(dm, 'open');
  await expect(dm.locator('[data-sight-check]')).toContainText('Уклонение');
  await strike(dm, 'close');
  await turn(dm);
  await turn(dm);
  await left(q, '111');
  await expect(q.locator('[data-act-tags]')).toHaveCount(0);
  await act(dm, 'desk');
  await choose(dm, 'ready');
  await field(dm, 'type').selectOption('other');
  await field(dm, 'task').fill('Закрыть дверь');
  await field(dm, 'trigger').fill('После сигнала');
  await field(dm, 'confirm').click();
  await act(dm, 'close');
  await turn(dm);
  await act(q, 'seat');
  await note(q, 'ready', 'Закрыть дверь');
  await choose(q, 'fire');
  await note(q, 'ready', 'Выполнено');
  await left(q, '––0');
  await left(dm, '111');
  assert.equal((await first(dm)).n, 1);
  assert.ok((await ledger(dm))[0].uses.some((v) => v.key === 'release'));
}
export async function checkTactics(browser, entry) {
  const { launch } = await import(new URL('lighthouse.mjs', entry).href);
  protocol();
  for (const test of [aid, prepared, dodge])
    await withDevices(launch, browser, [], async (devices) => {
      await connectBattle(devices);
      await test(devices, entry);
    });
}
