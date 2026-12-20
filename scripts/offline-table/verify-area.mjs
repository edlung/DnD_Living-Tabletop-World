/* global window */
import assert from 'node:assert/strict';
import { expect } from '@playwright/test';
import { withDevices, connectBattle, openField, reloadSynced } from './verify-devices.mjs';
import { open, download, load } from './verify-backup.mjs';

const choice = {
  key: 'area',
  name: 'Импульс',
  shape: 'burst',
  size: 10,
  range: 60,
  save: 'dex',
  count: 2,
  die: 6,
  pass: 'half',
  at: 43,
  circle: 1,
  rounds: 0,
  replace: false,
};
const command = (choice, token = 'a'.repeat(32)) => ({ type: 'act', op: 'tactic', choice, token });
export function protocol() {
  const R = globalThis.AreaRules;
  assert.ok(R, 'Need area targeting and per-figure saves');
  const can = (c) => globalThis.TradeRules.command(command(c));
  assert.ok(can(choice));
  for (const part of [
    { at: 80 },
    { circle: 0 },
    { size: -1 },
    { range: 12 },
    { name: 'Огненный шар' },
    { damage: 5 },
    { approve: true },
    { show: true },
    { results: [] },
    { dc: 2 },
    { save: '__proto__' },
    { count: 999 },
    { die: 1 },
    { rounds: '10' },
    { replace: true },
  ]) {
    assert.ok(!can({ ...choice, ...part }));
  }
  assert.ok(can({ key: 'area', ...R.fire, at: 0 }));
  const target = { rolls: [2, 17], mod: 3, cover: 2, fatigue: 2, dodge: true, bound: false };
  assert.deepEqual(R.result(target, 18, 11, 'half'), { roll: 17, total: 18, ok: true, amount: 5 });
  assert.equal(R.result({ ...target, bound: true, rolls: [10] }, 12, 11, 'none').ok, false);
  assert.equal(
    R.result({ ...target, auto: true, rolls: [], stone: true }, 5, 11, 'none').amount,
    5,
  );
  const map = { pos: [21, 31, 41, 43, 46], cells: '0'.repeat(80) };
  const aim = (shape, at = 43, size = 10) => R.aim(map, { ...choice, shape, at, size });
  assert.deepEqual(
    aim('burst').hits.map((x) => x.i),
    [0, 1, 2, 3],
  );
  assert.equal(aim('burst').mask.split('1').length - 1, 25);
  assert.deepEqual(
    aim('line').hits.map((x) => x.i),
    [3],
  );
  assert.ok(aim('cone').mask[52] === '0' && aim('cone').mask[53] === '1');
  assert.equal(aim('cube').mask.split('1').length - 1, 4);
  assert.ok(aim('line', 41).reason);
  map.cells = '0'.repeat(42) + '4' + '0'.repeat(37);
  assert.ok(aim('burst').reason);
  assert.equal(aim('cone').mask[43], '0');
  assert.equal(aim('burst', 41).mask[43], '0');
  map.cells = map.cells.replace('4', '2');
  assert.equal(aim('burst', 41).hits.find((h) => h.i === 3).level, 2);
  assert.deepEqual(
    [R.harm(9, true, 'half'), R.harm(9, true, 'none'), R.harm(9, false, 'half')],
    [4, 0, 9],
  );
}

const fight = 'dock-keepers';
const click = (x, s) => x.locator(s).first().click();
const act = (x, k) => click(x, '[data-act-' + k + ']');
const z = (x, k) => x.locator('[data-area-' + k + ']');
const hit = (x, k) => z(x, k).click();
const box = (x, k) => z(x, k).locator('input');
const set = (x, k, v) => z(x, k).selectOption(String(v));
const seen = (x, k, text) => expect(z(x, k)).toContainText(text, { timeout: 9000 });
const aim = (x, i) =>
  z(x, 'grid')
    .locator('[data-cell="' + i + '"]')
    .click();
const turn = async (dm, n = 1) => {
  for (let j = 0; j < n; j++) await click(dm, '[data-turn]');
};
const place = async (dm, i, to) => {
  await click(dm, '[data-piece="' + i + '"]');
  await dm.locator('.move-square').nth(to).click();
  await click(dm, '[data-confirm-move]');
};
const start = async (dm, p) => {
  await click(dm, '[data-project]');
  await turn(dm, 2);
  await expect(p.locator('[data-act-seat]')).toContainText('Ваш ход', { timeout: 9000 });
};
const dice = (dm, faces) =>
  dm.evaluate((faces) => {
    const rolls = [...faces];
    window.StrikeView.random = (n) => rolls.shift() ?? n;
  }, faces);
const read = (dm) => dm.evaluate(() => window.BookInventory.state());
const packets = (dm) => dm.evaluate(() => window.ActionBook.packet());
const npc = (dm) =>
  dm.evaluate((id) => {
    const a = window.Lighthouse.fights[id].actors;
    return a.slice(3).map((t) => window.EncounterHealth.value(id, t));
  }, fight);
const request = (dm, by, c, ticket = 'b'.repeat(32)) =>
  dm.evaluate(({ by, c, ticket }) => window.BookInventory.commit(by, c, ticket), { by, c, ticket });
const setup = (x) => z(x, 'setup').locator('summary').click();
const bookArea = async (dm) => {
  await act(dm, 'desk');
  await hit(dm, 'open');
};
const fit = async (x) => {
  const size = await x.locator('.act-menu').evaluate((d) => ({
    overflow: d.scrollWidth - d.clientWidth,
    small: [...d.querySelectorAll('[data-act-area] :is(button,select,summary,input[type=text])')]
      .filter((e) => e.offsetHeight && e.offsetHeight < (e.hasAttribute('data-cell') ? 24 : 44))
      .map((e) => e.outerHTML.slice(0, 50)),
  }));
  assert.ok(size.overflow <= 1, JSON.stringify(size));
  assert.deepEqual(size.small, []);
};
async function synchronized({ dm, p, q, tv }) {
  await place(dm, 3, 42);
  await start(dm, p);
  const old = await packets(dm);
  assert.equal(await request(dm, 'finn', command(choice, old.finn.token)), 'areaBlocked');
  assert.equal(
    await request(dm, 'asya', command({ ...choice, circle: 3 }, old.asya.token)),
    'spent',
  );
  assert.equal(
    await request(dm, 'asya', command({ ...choice, damage: 50 }, old.asya.token)),
    'invalid',
  );
  assert.equal(
    await request(
      dm,
      'asya',
      command({ key: 'areaApprove', choice, confirmed: true, show: true }, old.asya.token),
    ),
    'invalid',
  );
  await act(p, 'seat');
  await hit(p, 'open');
  await expect(z(p, 'cast')).toBeDisabled();
  await set(p, 'shape', 'line');
  await set(p, 'at', 41);
  await seen(p, 'reason', 'направление');
  await aim(p, 43);
  await seen(p, 'targets', 'Целей · 1');
  await set(p, 'shape', 'burst');
  await seen(p, 'targets', 'Целей · 4');
  await seen(p, 'targets', 'Ася (+2)');
  await expect(z(p, 'cast')).toBeDisabled();
  await setup(p);
  await z(p, 'name').fill('Импульс <лёд>');
  await fit(p);
  await setup(p);
  await box(p, 'risk').check();
  await hit(p, 'cast');
  await seen(p, 'wait', 'ждёт');
  await expect(dm.locator('[data-act-desk]')).toContainText('ждёт');
  assert.equal((await read(dm)).powers, undefined);
  assert.equal((await packets(dm)).finn.area, undefined);
  await expect(tv.locator('.spell-zone')).toHaveCount(0);
  await act(dm, 'desk');
  await seen(dm, 'preview', 'Импульс <лёд>');
  await expect(z(dm, 'cast')).toBeDisabled();
  await expect(z(dm, 'preview').locator('лёд')).toHaveCount(0);
  await fit(dm);
  await box(dm, 'risk').check();
  await box(dm, 'display').check();
  const prior = await read(dm),
    before = await npc(dm);
  await dm.evaluate(() => {
    const set = Storage.prototype.setItem;
    Storage.prototype.setItem = function (k, v) {
      if (k.endsWith(':inventory')) {
        Storage.prototype.setItem = set;
        throw new Error('quota');
      }
      return set.call(this, k, v);
    };
  });
  await hit(dm, 'cast');
  await expect(dm.locator('[data-act-alert]')).toContainText('не сохранила');
  assert.deepEqual(await read(dm), prior);
  assert.deepEqual(await npc(dm), before);
  assert.equal(await dm.evaluate(() => window.ActionLedger.snapshot()), null);
  await expect(tv.locator('.spell-zone')).toHaveCount(0);
  await dice(dm, [4, 5, 12, 1, 10, 6]);
  await hit(dm, 'cast');
  await seen(dm, 'summary', '4 + 5 = 9');
  await seen(dm, 'summary', '10 +1 +2 (укрытие) = 13');
  await seen(p, 'summary', 'Успех · Урон 4');
  await expect(p.locator('[data-spell-stock]')).toContainText('I 3/4');
  await expect(q.locator('#hero-hp')).toContainText('27 / 31');
  await act(q, 'seat');
  await seen(q, 'summary', '12 +1 = 13');
  await fit(q);
  await expect(z(q, 'summary')).not.toContainText(/Импульс|Ася|№4|Общий урон/);
  await expect(tv.locator('.spell-zone')).toHaveCount(25, { timeout: 9000 });
  await expect(tv.locator('.battle-key [data-zone]')).toHaveCount(4);
  await expect(tv.locator('body')).not.toContainText(/Импульс|СЛ 13|Провал|Урон|Ячейки/);
  const done = await read(dm),
    seat = await packets(dm);
  assert.deepEqual([done.life.finn.hp, done.life.tess.hp, done.life.asya.hp], [27, 15, 20]);
  assert.deepEqual(await npc(dm), [Math.max(0, before[0] - 9), before[1]]);
  assert.equal(seat.asya.budget.main, 0);
  assert.equal(seat.asya.area.out, undefined);
  assert.deepEqual(seat.asya.area.result.rows[3], { i: 3, ok: false });
  assert.equal(seat.finn.area.result.rows.length, 1);
  assert.equal(seat.finn.area.result.name, undefined);
  assert.equal(seat.finn.area.result.dice, undefined);
  assert.deepEqual(seat.asya.budget.plans, []);
  assert.equal(
    await request(dm, 'asya', command(choice, old.asya.token), prior.bags.asya.last),
    null,
  );
  assert.equal(await request(dm, 'asya', command(choice, old.asya.token)), 'actStale');
  assert.equal(await request(dm, 'asya', command(choice, seat.asya.token)), 'actSpent');
  assert.deepEqual(await read(dm), done);
  await reloadSynced(p);
  await act(p, 'seat');
  await seen(p, 'summary', '4 + 5 = 9');
  await act(dm, 'close');
  await turn(dm);
  await expect(tv.locator('.spell-zone')).toHaveCount(0, { timeout: 9000 });
}
async function withdraw({ dm, p, tv }) {
  await start(dm, p);
  await act(p, 'seat');
  await hit(p, 'open');
  await set(p, 'shape', 'cube');
  await aim(p, 79);
  await seen(p, 'risk', 'Нет целей');
  await expect(z(p, 'cast')).toBeDisabled();
  await aim(p, 28);
  await setup(p);
  await set(p, 'range', 30);
  await seen(p, 'reason', 'Вне дальности');
  await set(p, 'range', 60);
  await set(p, 'count', 0);
  await set(p, 'save', 'wis');
  await setup(p);
  // Folding the controls changes the dialog's scroll range. Exercise a
  // touch on the fully visible button and verify the proposal leaves the phone.
  await expect(z(p, 'setup')).toHaveJSProperty('open', false);
  const submit = z(p, 'cast');
  await submit.scrollIntoViewIfNeeded();
  await expect(submit).toBeInViewport({ ratio: 1 });
  await Promise.all([
    p.waitForRequest(
      (r) => r.url().endsWith('/link') && r.postDataJSON()?.change?.choice?.key === 'area',
    ),
    submit.tap(),
  ]);
  await seen(p, 'wait', 'ждёт');
  await hit(p, 'cancel');
  await seen(p, 'summary', 'отозвано');
  await hit(p, 'open');
  await hit(p, 'cast');
  await seen(p, 'wait', 'ждёт');
  await act(dm, 'desk');
  await hit(dm, 'cancel');
  await seen(p, 'summary', 'отклонил');
  await act(dm, 'close');
  await hit(p, 'open');
  await hit(p, 'cast');
  await seen(p, 'wait', 'ждёт');
  await click(dm, '[data-sight-open]');
  await click(dm, '[data-brush="4"]');
  await click(dm, '[data-sight-square="42"]');
  await click(dm, '[data-sight-save]');
  await expect(z(p, 'panel')).toBeHidden({ timeout: 9000 });
  assert.equal((await packets(dm)).asya.area.pending, null);
  await seen(p, 'summary', 'Предложение снято');
  await hit(p, 'open');
  await seen(p, 'reason', 'Нет линии');
  await set(p, 'at', 51);
  await set(p, 'shape', 'cone');
  await set(p, 'size', 60);
  await fit(p);
  await act(p, 'close');
  await click(dm, '[data-sight-open]');
  await click(dm, '[data-sight-clear]');
  await click(dm, '[data-sight-save]');
  await act(p, 'seat');
  await hit(p, 'open');
  await aim(p, 28);
  let lost = false;
  await p.route('**/link', async (r) => {
    if (!lost && r.request().postDataJSON().action === 'trade') {
      await r.fetch();
      lost = true;
    }
    return lost ? r.abort() : r.continue();
  });
  await hit(p, 'cast');
  await expect(p.locator('[data-act-offline]')).toBeVisible({ timeout: 12000 });
  await expect(z(p, 'cast')).toBeDisabled();
  await expect(dm.locator('[data-act-desk]')).toContainText('ждёт');
  await p.unroute('**/link');
  await seen(p, 'wait', 'ждёт');
  assert.equal((await read(dm)).powers, undefined);
  await turn(dm);
  await expect(z(p, 'panel')).toBeHidden({ timeout: 9000 });
  assert.equal((await packets(dm)).asya.area.pending, null);
  await expect(tv.locator('.spell-zone')).toHaveCount(0);
}

async function privateFight({ dm, p, tv, device }, entry) {
  await act(dm, 'desk');
  await click(dm, '[data-tactic="dodge"]');
  await act(dm, 'close');
  await turn(dm, 2);
  await bookArea(dm);
  await aim(dm, 43);
  await setup(dm);
  await set(dm, 'rounds', 10);
  await set(dm, 'pass', 'none');
  await setup(dm);
  await expect(z(dm, 'display')).toBeHidden();
  await box(dm, 'risk').check();
  await dice(dm, [4, 5, 3, 15, 4, 5, 20]);
  await hit(dm, 'cast');
  await seen(dm, 'summary', 'Уклонение · d20 · 3 и 15 → 15');
  await seen(dm, 'summary', 'Успех · Урон 0');
  const saved = await read(dm);
  assert.equal(saved.life.finn?.hp ?? 31, 31);
  assert.equal(saved.life.tess.hp, 15);
  assert.equal(saved.powers.asya.magic.focus.left, 10);
  assert.match(saved.powers.asya.magic.note, /Концентрация сохранена/);
  await expect(p.locator('[data-act-seat]')).toBeHidden();
  await expect(tv.locator('.spell-zone')).toHaveCount(0);
  await act(dm, 'close');
  await click(dm, '[data-dismiss]');
  await open(dm, true);
  const copy = await download(dm);
  assert.equal(copy.version, 33);
  const detail = (e) => e.actions[fight].usage.find((t) => t.who === 2).uses[0].detail;
  assert.equal(detail(copy.data.extras).shared, false);
  const x = await device(320, 568, true);
  await x.goto(entry.href);
  await open(x, true);
  for (const breakIt of [
    (r) => r.dice.push(6),
    (r) => r.rows.pop(),
    (r) => (r.rows[0].rolls[0] = 21),
    (r) => (r.map.pos[0] = 41),
    (r) => (r.rows[0].cover = 5),
    (r) => (r.dc = 90),
    (r) => (r.choice.circle = 3),
    (r) => (r.rows[0].success = true),
    (r) => (r.choice.at = 80),
  ]) {
    const bad = structuredClone(copy);
    breakIt(detail(bad.data.extras));
    await load(x, bad, false);
  }
  await load(x, { ...copy, version: 32 }, false);
  await load(x, copy, true);
  await Promise.all([x.waitForEvent('load'), click(x, '[data-restore]')]);
  await openField(x);
  await act(x, 'desk');
  await seen(x, 'summary', 'Уклонение');
  await fit(x);
  await hit(x, 'open');
  await seen(x, 'reason', 'уже потрачена');
  await fit(x);
  await act(x, 'close');
  await turn(x, 5);
  await bookArea(x);
  await set(x, 'at', 28);
  await setup(x);
  await set(x, 'count', 0);
  await set(x, 'rounds', 100);
  await set(x, 'save', 'wis');
  await expect(z(x, 'cast')).toBeDisabled();
  await box(x, 'replace').check();
  await fit(x);
  await dice(x, [20]);
  await hit(x, 'cast');
  await seen(x, 'summary', 'Без урона');
  await seen(x, 'summary', 'Мудрость');
  const after = await read(x);
  assert.equal(after.powers.asya.magic.focus.left, 100);
  assert.equal(after.powers.asya.rows[1].left, 2);
  assert.deepEqual(after.life, saved.life);
}
async function fire({ dm, p, q, tv }) {
  assert.deepEqual(
    await dm.evaluate(async () => {
      const commit = (c) => window.BookInventory.commit('asya', { type: 'growth', ...c });
      return [
        await commit({
          op: 'award',
          scope: 'each',
          versions: [0, 0, 0],
          amount: 5600,
          note: 'Путь',
        }),
        await commit({ op: 'take', versions: [1, 0, 0], boost: ['wis', 'wis'] }),
        await commit({ op: 'take', versions: [2, 1, 1], boost: [] }),
      ];
    }),
    [null, null, null],
  );
  await start(dm, p);
  await bookArea(dm);
  await setup(dm);
  await hit(dm, 'fire');
  await setup(dm);
  await aim(dm, 38);
  await seen(dm, 'preview', 'СЛ 15 · 8d6');
  await seen(dm, 'targets', 'Целей · 2');
  await dice(dm, [1, 2, 1, 2, 1, 2, 1, 1, 15, 14]);
  const before = await npc(dm);
  await hit(dm, 'cast');
  await seen(dm, 'summary', 'Успех · Урон 5');
  await seen(dm, 'summary', 'Провал · Урон 11');
  await expect(p.locator('[data-act-seat]')).toContainText('III 1/2', { timeout: 9000 });
  await act(p, 'seat');
  await seen(p, 'summary', 'Огненный шар');
  assert.deepEqual(await npc(dm), [Math.max(0, before[0] - 5), Math.max(0, before[1] - 11)]);
  await expect(tv.locator('.spell-zone')).toHaveCount(0);
  await expect(q.locator('[data-act-seat]')).not.toContainText(/спасбросок|Огненный/i);
  assert.equal((await packets(dm)).finn.area, undefined);
}
export async function checkArea(browser, entry) {
  const { launch } = await import(new URL('lighthouse.mjs', entry).href);
  protocol();
  for (const run of [synchronized, withdraw, privateFight, fire]) {
    await withDevices(launch, browser, [], async (d) => {
      await connectBattle(d);
      await run(d, entry);
    });
  }
}
