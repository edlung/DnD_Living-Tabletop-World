/* global window */
import assert from 'node:assert/strict';
import { expect } from '@playwright/test';
import { withDevices } from './verify-devices.mjs';
import { open, download, load } from './verify-backup.mjs';

export function protocol() {
  const H = globalThis.ReachRules;
  assert.ok(H, 'A move needs a reach check before it leaves a hostile square');
  const R = globalThis.SightRules;
  const board = { pieces: [21, 31, 41, 22, 12].map(R.point) };
  const test = (who, path, reach = 5) =>
    H.exits(board, who, path, () => reach).map((e) => [e.who, e.from, e.to]);
  assert.deepEqual(test(0, [21, 20]), [
    [3, 21, 20],
    [4, 21, 20],
  ]);
  assert.deepEqual(test(0, [21, 11, 1]), [[3, 11, 1]]);
  assert.deepEqual(test(0, [21, 11]), []);
  assert.deepEqual(test(0, [21, 20], 10), []);
  assert.deepEqual(test(0, [21, 30, 40], 10), [[4, 30, 40]]);
  assert.deepEqual(test(0, [20, 21, 11, 10]), [
    [3, 11, 10],
    [4, 11, 10],
  ]);
  assert.deepEqual(test(3, [22, 23]), [
    [0, 22, 23],
    [1, 22, 23],
  ]);
  assert.deepEqual(H.weapons([{ kind: 'throw' }, { kind: 'bow' }, { kind: 'reach' }], 10), [
    { kind: 'reach' },
  ]);
  assert.deepEqual(H.weapons([{ kind: 'sling' }, { kind: 'throw' }, { kind: 'melee' }], 5), [
    { kind: 'throw' },
    { kind: 'melee' },
  ]);
  assert.equal(H.weapons([{ kind: 'bow' }], 5).length, 0);
  const token = 'c'.repeat(32);
  const pass = { type: 'strike', pass: true, token },
    walk = { type: 'walk', token, dash: false, escape: true, to: 27 };
  for (const valid of [pass, walk]) {
    assert.ok(globalThis.TradeRules.command(valid));
    for (const extra of [
      { who: 3 },
      { weapon: 1 },
      { target: 2 },
      { token: 1 },
      { op: 'roll' },
      { override: true },
    ])
      assert.ok(!globalThis.TradeRules.command({ ...valid, ...extra }));
  }
  const A = globalThis.ActionRules;
  const b = (keys, by = 'finn') => A.budget(keys, by, 3, true, {});
  assert.equal(b(['opportunity']).reaction, 0);
  assert.equal(b(['opportunity']).main, 1);
  assert.equal(b(['disengage']).main, 0);
  assert.equal(b(['disengage']).safe, true);
  assert.equal(b(['slip'], 'tess').bonus, 0);
  assert.equal(b(['slip'], 'tess').safe, true);
  assert.equal(b(['cunning'], 'tess').safe, false);
}

const click = (x, s) => x.locator(s).first().click();
const close = (x) => click(x, '[data-dismiss]');
const strike = (x, k) => x.locator('[data-strike-' + k + ']');
const act = (x, k) => strike(x, k).click();
const prompt = (x) => x.locator('[data-reach-info]');
const next = (x) => click(x, '[data-reach-resume]');
const stop = (x) => click(x, '[data-reach-stop]');
const risk = (x) => x.locator('[data-walk-risk]');
const log = (x) => x.evaluate(() => window.StrikeJournal.read());
const square = (x, i) => x.locator('.move-square').nth(i).click();
const go = (x) => click(x, '[data-confirm-move]');
const pick = async (x, actor, i) => {
  await click(x, '[data-piece="' + actor + '"]');
  await square(x, i);
};
const move = async (x, actor, i) => {
  await pick(x, actor, i);
  await go(x);
};
const undo = (x) => click(x, '[data-rewind]');
const turn = (x) => click(x, '[data-turn]');
const counts = (x, value) =>
  expect(x.locator('.act-strip:visible b')).toHaveText(value.split(''), { timeout: 9000 });
const fit = async (x, s) => {
  const node = x.locator(s);
  await expect(node).toBeVisible();
  await expect(node).toBeInViewport({ ratio: 1 });
  assert.ok(
    await node.evaluate(
      (el) => el.getBoundingClientRect().height >= 44 && el.scrollWidth <= el.clientWidth + 1,
    ),
  );
};
const field = async (x) => {
  for (const s of ['[data-action=cast]', '[data-kind=battle]', '[data-private-battle]'])
    await click(x, s);
};
const fight = 'dock-keepers';
const state = (x) =>
  x.evaluate((id) => {
    const f = window.TableProjector.savedBattle(id) ?? window.TableBattle.startingBattle(id);
    return {
      cells: f.pieces.map(window.SightRules.index),
      turn: f.turn,
      cost: window.MoveLedger.snapshot()?.[id]?.[0]?.spent ?? 0,
      reactions: f.pieces.map((_, i) => window.ActionLedger.info(id, f, i).reaction),
    };
  }, fight);
async function manual(dm, n) {
  await click(dm, '.strike [data-strike-settings] summary');
  await dm.locator('.strike [name=first]').fill(String(n));
  await act(dm, 'roll');
}
async function ready(x) {
  await expect(x.locator('[data-walk-seat]')).toBeEnabled({ timeout: 8500 });
}
async function safe(dm, q) {
  await ready(q);
  await click(q, '[data-walk-seat]');
  await square(q, 20);
  await expect(risk(q)).toContainText('Б3 → А3');
  await q.locator('[data-walk-escape]').check();
  await expect(risk(q)).toContainText('До конца хода');
  await q.locator('[data-walk-dash]').check();
  await expect(q.locator('[data-confirm-move]')).toBeDisabled();
  await q.locator('[data-walk-dash]').uncheck();
  await go(q);
  await expect(dm.locator('[data-walk-review]')).toBeVisible();
  await click(dm, '[data-move]');
  await expect(dm.locator('[data-walk-escape]')).toBeChecked();
  await go(dm);
  await counts(q, '011');
  await counts(dm, '011');
  assert.equal((await state(dm)).cells[0], 20);
  assert.deepEqual(await log(dm), []);
  await undo(dm);
  await counts(q, '111');
  await counts(dm, '111');
  assert.equal((await state(dm)).cost, 0);
}
async function privatePlay(dm, q) {
  await move(dm, 3, 22);
  await pick(dm, 0, 20);
  await expect(risk(dm)).toContainText('№4');
  await dm.locator('[data-walk-place]').check();
  await expect(risk(dm)).toBeHidden();
  await go(dm);
  await expect(prompt(dm)).toHaveCount(0);
  await undo(dm);
  await move(dm, 0, 20);
  await expect(prompt(dm)).toContainText('Б3 → А3');
  await expect(strike(dm, 'invite')).toHaveCount(0);
  await expect(strike(q, 'seat')).toBeHidden();
  await expect(q.locator('[data-walk-seat]')).toBeHidden();
  await expect(strike(dm, 'cost')).toContainText('реакция');
  await stop(dm);
  assert.equal((await state(dm)).cells[0], 21);
  assert.equal((await state(dm)).reactions[3], 1);
}
async function restore(device, entry, copy) {
  assert.equal(copy.version, 29);
  const x = await device(390, 844, true);
  await x.goto(entry.href);
  await open(x, true);
  for (const change of [
    (d) => (d.strikes[0].exit.to = 22),
    (d) => (d.strikes[0].exit.at = 25),
    (d) => (d.strikes[0].path.kind = 'bow'),
    (d) => (d.strikes[0].exit.private = true),
    (d) => (d.actions[fight].usage[0].uses[0].key = 'react'),
  ]) {
    const bad = structuredClone(copy);
    change(bad.data.extras);
    await load(x, bad, false);
  }
  await load(x, copy, true);
  await Promise.all([x.waitForEvent('load'), click(x, '[data-restore]')]);
  await field(x);
  await act(x, 'open');
  await expect(x.locator('dialog.strike[open]')).toContainText('Провоцированная атака');
  await expect(strike(x, 'apply')).toBeEnabled();
  await act(x, 'apply');
  await expect(x.locator('dialog.strike[open]')).toContainText('Урон применён');
  await expect(strike(x, 'again')).toHaveText('Вернуться на поле');
  await act(x, 'again');
  const s = await state(x);
  assert.equal(s.reactions[3], 0);
  assert.equal(s.cost, 0);
  assert.equal((await log(x))[0].status, 'done');
  await pick(x, 0, 20);
  await expect(risk(x)).toBeHidden();
  await go(x);
  assert.equal((await log(x)).length, 1);
  await x.close();
}
async function counter(dm, q, device, entry) {
  await click(q, '[data-walk-seat]');
  await square(q, 20);
  await go(q);
  await expect(dm.locator('[data-walk-review]')).toBeVisible();
  await click(dm, '[data-move]');
  await go(dm);
  await expect(prompt(dm)).toBeVisible();
  await expect(q.locator('[data-walk-seat]')).toContainText('приостановлен');
  assert.equal((await state(dm)).cost, 0);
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
    window.StrikeView.random = (n) => (n === 20 ? 20 : 2);
  });
  await act(dm, 'roll');
  await expect(strike(dm, 'notice')).toContainText('не сохранена');
  assert.deepEqual(await log(dm), []);
  assert.equal((await state(dm)).reactions[3], 1);
  await act(dm, 'roll');
  await expect(strike(dm, 'apply')).toContainText('5');
  const [r] = await log(dm);
  assert.deepEqual(
    [r.turn, r.target, r.exit.at, r.exit.to, r.path.ray.b, r.status],
    [3, 0, 21, 20, 21, 'waiting'],
  );
  await expect(strike(q, 'seat')).toContainText('По вам');
  await expect(strike(q, 'seat')).toContainText('Ждём мастера');
  await act(dm, 'close');
  await close(dm);
  await open(dm, true);
  await restore(device, entry, await download(dm));
}
async function invite(dm, q) {
  await expect(prompt(dm)).toContainText('В3 → Г3');
  await fit(dm, '[data-strike-roll]');
  await fit(dm, '[data-strike-invite]');
  await act(dm, 'invite');
  await expect(strike(q, 'seat')).toContainText('Провоцированная атака');
  await act(q, 'seat');
  await fit(q, '[data-strike-roll]');
  await fit(q, '[data-reach-pass]');
  await expect(q.locator('dialog.strike[open]')).not.toContainText('Здоровье');
  await expect(strike(q, 'body')).toContainText('Смотритель причала');
}
async function enemy(dm, p, q, tv) {
  await dm.setViewportSize({ width: 1280, height: 720 });
  for (let i = 0; i < 3; i++) await turn(dm);
  await move(dm, 3, 23);
  await invite(dm, q);
  const saved = await dm.evaluate(() => window.StrikeBook.packet().finn.offer.token);
  const send = (id, more = {}) =>
    dm.evaluate(
      ({ id, saved, more }) =>
        window.BookInventory.commit(
          id,
          { type: 'strike', target: 3, weapon: 1, token: saved, ...more },
          'd'.repeat(32),
        ),
      { id, saved, more },
    );
  assert.equal(await send('asya'), 'strikeExpired');
  assert.equal(await send('finn', { target: 4 }), 'strikeMissing');
  assert.equal(await send('finn', { weapon: 999 }), 'strikeMissing');
  await expect(strike(p, 'seat')).toBeHidden();
  await expect(tv.locator('[data-reach-ask],[data-reach-info]')).toHaveCount(0);
  await click(q, '[data-reach-pass]');
  await expect(prompt(dm)).toContainText('Игрок отказался');
  await counts(q, '––1');
  assert.equal(await send('finn'), 'strikeExpired');
  await next(dm);
  await expect(dm.locator('dialog.strike[open]')).toContainText('Тэс');
  await next(dm);
  await expect(prompt(dm)).toHaveCount(0);
  assert.equal((await state(dm)).cells[3], 23);
  await undo(dm);
  await move(dm, 3, 23);
  await invite(dm, q);
  await q.context().setOffline(true);
  await expect(strike(q, 'roll')).toBeDisabled({ timeout: 9000 });
  await expect(q.locator('[data-reach-pass]')).toBeDisabled();
  await q.context().setOffline(false);
  await expect(strike(q, 'roll')).toBeEnabled({ timeout: 12000 });
  await dm.evaluate(() => (window.StrikeView.random = (n) => (n === 20 ? 16 : 2)));
  await act(q, 'roll');
  await expect(strike(dm, 'apply')).toContainText('5');
  await counts(q, '––0');
  const [hit] = await log(dm);
  assert.deepEqual(
    [hit.player, hit.target, hit.turn, hit.exit.to, hit.roll.dice],
    [true, 3, 0, 23, [16]],
  );
  await act(dm, 'apply');
  await expect(q.locator('.strike-verdict')).toContainText('Урон применён');
  await act(q, 'close');
  await next(dm);
  await expect(dm.locator('.strike h3').first()).toContainText('Тэс');
  await expect(dm.locator('.strike [name=weapon]')).not.toContainText('лук');
  await manual(dm, 1);
  await expect(dm.locator('dialog.strike')).toContainText('Автоматический промах');
  await next(dm);
  await counts(dm, '111');
  const now = await state(dm);
  assert.deepEqual(
    [now.turn, now.cells[3], now.cost, now.reactions.slice(0, 2)],
    [3, 23, 5, [0, 0]],
  );
  await expect(dm.locator('[data-vitals="3"]')).toHaveText('5 / 10');
  await undo(dm);
  await move(dm, 3, 23);
  assert.equal((await log(dm)).length, 2);
  await turn(dm);
  await counts(q, '––0');
  await turn(dm);
  await counts(q, '111');
  await expect(dm.locator('[data-act-desk]')).toBeVisible();
}

export async function checkReach(browser, entry) {
  const { launch } = await import(new URL('lighthouse.mjs', entry).href);
  protocol();
  for (const leaving of ['hero', 'enemy'])
    await withDevices(launch, browser, [], async ({ dm, p, q, tv, table, device }) => {
      const leaks = [];
      let offered = false;
      for (const x of [p, q, tv])
        x.on('response', async (r) => {
          if (!r.url().endsWith('/link')) return;
          const data = await r.json().catch(() => null);
          if (!data) return;
          const offer = data.trade?.strike?.offer;
          if (x === tv && /"(exit|opportunity|strike|reaction)"/u.test(JSON.stringify(data)))
            leaks.push('tv');
          if (offer) {
            offered = true;
            if (x !== q || /"(hp|ac|profile|starts|usage)"/u.test(JSON.stringify(offer)))
              leaks.push('offer');
          }
        });
      const b = (s) => click(dm, s),
        D = (s) => dm.locator(s),
        hero = (x, id) => click(x, '[data-hero=' + id + ']');
      const join = async (x, code) => {
        await x.goto(table.guest + '#' + code);
        await x.waitForURL('**/*.html');
      };
      await dm.goto(table.book);
      await b('[data-action=desk]');
      await b('[data-devices]');
      await b('[data-sharing]');
      const code = await D('[data-code=player]').innerText(),
        screen = await D('[data-code=tv]').innerText();
      await Promise.all([join(p, code), join(q, code), join(tv, screen)]);
      await hero(p, 'asya');
      await hero(q, 'finn');
      await expect(D('[data-member=finn]')).toContainText('На связи');
      await b('[data-lan-back]');
      await close(dm);
      await field(dm);

      await privatePlay(dm, q);
      await b('[data-project]');
      if (leaving === 'enemy') await enemy(dm, p, q, tv);
      else {
        await safe(dm, q);
        await ready(q);
        await counter(dm, q, device, entry);
        await hazards(device, entry);
      }
      assert.equal(offered, leaving === 'enemy');
      assert.deepEqual(leaks, []);
    });
}

// A concealed mover and a blinded reactor must not be prompted. Death
// stops the suffix even after some of the original path was paid for.
async function hazards(device, entry) {
  const dm = await device(1280, 800, true);
  await dm.goto(entry.href);
  await field(dm);
  const life = async (op, fields) =>
    dm.evaluate(
      async ({ op, fields }) => {
        const b = window.BookInventory;
        const error = await b.commit('finn', {
          type: 'life',
          op,
          version: b.state().life?.finn?.version ?? 0,
          ...fields,
        });
        if (error) throw new Error(error);
      },
      { op, fields },
    );
  await move(dm, 3, 33);
  await life('add', { label: 'Невидимость' });
  await move(dm, 0, 26);
  assert.equal((await state(dm)).cells[0], 26);
  await undo(dm);
  await life('remove', { label: 'Невидимость' });
  await life('set', { amount: 1 });
  await move(dm, 0, 26);
  await expect(prompt(dm)).toContainText('Д3 → Е3');
  const s = await state(dm);
  assert.deepEqual([s.cells[0], s.cost], [24, 15]);
  await dm.evaluate(() => (window.StrikeView.random = (n) => (n === 20 ? 20 : 2)));
  await act(dm, 'roll');
  await act(dm, 'close');
  await undo(dm);
  await expect(strike(dm, 'apply')).toBeEnabled();
  await act(dm, 'apply');
  await expect(strike(dm, 'again')).toContainText('Вернуться на поле');
  await act(dm, 'again');
  await expect(dm.locator('[data-walk-left]')).toContainText('0 фт');
  assert.equal((await state(dm)).cells[0], 24);
  await dm.close();
  const alive = await device(1280, 800, true);
  await alive.goto(entry.href);
  await field(alive);
  await move(alive, 3, 33);
  await alive.evaluate(() =>
    window.BookInventory.commit('finn', { type: 'life', op: 'set', amount: 1, version: 0 }),
  );
  await move(alive, 0, 26);
  await alive.evaluate(() => (window.StrikeView.random = (n) => (n === 20 ? 20 : 2)));
  await act(alive, 'roll');
  await act(alive, 'apply');
  await expect(prompt(alive)).toContainText('Движение недоступно');
  await expect(alive.locator('[data-reach-resume]')).toHaveCount(0);
  await stop(alive);
  assert.equal((await state(alive)).cells[0], 24);
  await alive.close();
  const x = await device(1280, 800, true);
  await x.goto(entry.href);
  await field(x);
  await move(x, 3, 22);
  await turn(x);
  await pick(x, 1, 30);
  await x.locator('[data-walk-escape]').check();
  await x.locator('[data-walk-dash]').check();
  await go(x);
  await counts(x, '001');
  assert.equal((await state(x)).cells[1], 30);
  await undo(x);
  await counts(x, '111');
  await pick(x, 1, 30);
  await x.locator('[data-walk-escape]').check();
  await go(x);
  await counts(x, '101');
  await move(x, 1, 31);
  await move(x, 1, 30);
  assert.equal((await state(x)).cells[1], 30);
  await x.evaluate(() =>
    window.BookInventory.commit('finn', {
      type: 'life',
      version: 0,
      op: 'add',
      label: 'Ослепление',
    }),
  );
  await turn(x);
  await turn(x);
  await move(x, 3, 23);
  assert.equal((await state(x)).cells[3], 23);
  assert.deepEqual(await log(x), []);
  await x.close();
}
