/* global window */
import assert from 'node:assert/strict';
import { expect } from '@playwright/test';
import { withDevices, connectBattle, reloadSynced, openField } from './verify-devices.mjs';
import { open, download, load } from './verify-backup.mjs';

const save = { stat: 'dex', dc: 13, when: 'end', pass: 'end' };
const burn = { op: 'damage', when: 'start', count: 1, die: 6, plus: 2, save };
const choice = {
  key: 'charm',
  name: 'Угли',
  to: 0,
  kind: 'note',
  span: 4,
  price: 'spellMain',
  circle: 1,
  focus: true,
  replace: false,
  pulse: burn,
};
export function protocol() {
  const R = globalThis.PulseRules;
  assert.ok(R, 'Health and repeat saves need turn-bound effects');
  const accepts = (pulse) =>
    globalThis.TradeRules.command({
      type: 'act',
      op: 'tactic',
      token: 'c'.repeat(32),
      choice: { ...choice, pulse },
    });
  assert.ok(accepts(burn));
  assert.ok(globalThis.CharmRules.impact({ kind: 'slow', span: 2, pulse: burn }));
  for (const change of [
    { op: 'set' },
    { when: 'each' },
    { count: -1 },
    { count: 1.1 },
    { die: 100 },
    { plus: 1000 },
    { amount: 12 },
    { to: 3 },
    { rolls: [4] },
    { save: { ...save, dc: 31 } },
    { save: { ...save, stat: '__proto__' } },
    { save: { ...save, pass: 'half' } },
    { save: { ...save, ok: true } },
  ])
    assert.ok(!accepts({ ...burn, ...change }));
  assert.ok(!accepts(null));
  const check = {
    auto: false,
    rolls: [12],
    mod: 1,
    cover: 0,
    fatigue: 0,
    dodge: false,
    bound: false,
  };
  assert.equal(R.outcome(burn, 'start', null, [5], false).amount, 7);
  assert.equal(R.outcome(burn, 'end', check, [], false).ended, true);
  const half = { ...burn, save: { ...save, when: 'start', pass: 'half' } };
  assert.equal(R.outcome(half, 'start', check, [5], false).amount, 3);
  assert.equal(R.outcome(half, 'start', check, [5], true).amount, 1);
}

const click = (x, s) => x.locator(s).first().click();
const act = (x, k) => click(x, '[data-act-' + k + ']');
const field = (x, k) => x.locator('[data-charm-' + k + ']');
const see = (x, k, t) => expect(field(x, k)).toContainText(t, { timeout: 9000 });
const trigger = async (x, k) => {
  const el = field(x, k).first();
  await expect(el).toBeEnabled();
  if (x.viewportSize().width <= 400) await el.tap();
  else await el.click();
};
const turn = async (dm, n = 1) => {
  for (let i = 0; i < n; i++) await click(dm, '[data-turn]');
};
const read = (dm) => dm.evaluate(() => window.BookInventory.state());
const packet = (dm) => dm.evaluate(() => window.ActionBook.packet());
const start = async (dm, p) => {
  await click(dm, '[data-project]');
  await turn(dm, 2);
  await expect(p.locator('[data-act-seat]')).toContainText('Ваш ход', { timeout: 9000 });
};
const dice = (dm, values) =>
  dm.evaluate((values) => {
    window.StrikeView.random = (n) => {
      const value = values.shift();
      if (!value || value > n) throw new Error('Unexpected roll');
      return value;
    };
  }, values);
async function life(dm, by, op, value) {
  const error = await dm.evaluate(
    async ({ by, op, value }) => {
      const version = window.BookLife.current(by).version;
      const err = await window.BookInventory.commit(by, {
        type: 'life',
        op,
        version,
        ...(typeof value === 'string' ? { label: value } : { amount: value }),
      });
      window.TableLAN.refresh();
      return err;
    },
    { by, op, value },
  );
  assert.ok(!error, error);
}
const control = (x, key, root = 'charms') =>
  x.locator('[data-act-' + root + '] [data-pulse-' + key + ']');
const adjust = async (x, opts, root) => {
  for (const [key, value] of Object.entries(opts)) {
    const el = control(x, key, root);
    if (['plus', 'dc'].includes(key)) await el.fill(String(value));
    else await el.selectOption(String(value));
  }
};
async function add(x, name, to, opts, cost = false, kind, span = 4) {
  if (!(await field(x, 'add').isVisible())) await trigger(x, 'title');
  await trigger(x, 'add');
  await field(x, 'to').selectOption(String(to));
  await field(x, 'price').selectOption(cost ? 'spellMain' : 'mark');
  await field(x, 'name').fill(name);
  await field(x, 'span').fill(String(span));
  if (cost) await field(x, 'focus').check();
  if (kind) await field(x, 'kind').selectOption(kind);
  await adjust(x, opts);
  if (!kind) await expect(field(x, 'kind')).toHaveValue('note');
  await trigger(x, 'apply');
  if (x.viewportSize().width > 400) await see(x, 'list', name);
  else await see(x, 'notice', 'Предложение у мастера');
}
async function symbols(x) {
  const missing = await x.evaluate(() => {
    const t = window.TableSymbols;
    const all = (list, map) => list.filter((k) => !map[k] || !t.has(map[k]));
    return [
      ...all(Object.keys(window.ActionRules.keys), t.actions),
      ...all([...Object.keys(window.CharmRules.kinds), 'damage', 'heal', 'save'], t.effects),
      ...all(window.LifeRules.conditions, t.conditions),
    ];
  });
  assert.deepEqual(missing, []);
}
async function fit(x, selector) {
  const metrics = await x
    .locator(selector)
    .first()
    .evaluate((e) => {
      const menu = e.closest('dialog');
      const icon = window.getComputedStyle(e, '::before');
      return {
        mask: icon.maskImage || icon.webkitMaskImage,
        width: menu.scrollWidth - menu.clientWidth,
        small: [...menu.querySelectorAll('.pulse-form :is(input,select)')].some(
          (n) => n.offsetHeight && n.offsetHeight < 44,
        ),
      };
    });
  assert.match(metrics.mask, /svg\+xml/);
  assert.ok(metrics.width <= 1);
  assert.equal(metrics.small, false);
}
async function linked({ dm, p, q, tv, device }, entry) {
  await life(dm, 'finn', 'temp', 3);
  await start(dm, p);
  await symbols(dm);
  await symbols(q);
  const command = {
    type: 'act',
    op: 'tactic',
    token: (await packet(dm)).asya.token,
    choice: { ...choice, pulse: { ...burn, save: { ...save, dc: 30 } } },
  };
  assert.equal(
    await dm.evaluate((c) => window.BookInventory.commit('asya', c, 'e'.repeat(32)), command),
    'charmStale',
  );
  await act(p, 'seat');
  await fit(p, '[data-tactic=dash]');
  await add(p, 'Угли', 0, { op: 'damage', stat: 'dex', plus: 2 }, true);
  assert.equal((await read(dm)).charms, undefined);
  await act(dm, 'desk');
  await see(dm, 'request', 'Урон 1d6 +2 в начале');
  await see(dm, 'request', 'СЛ 13 в конце');
  await trigger(dm, 'accept');
  await see(dm, 'list', 'Угли');
  await act(dm, 'close');
  await act(q, 'seat');
  await see(q, 'list', 'Угли');
  await turn(dm, 2);
  const before = await read(dm);
  await dice(dm, [5]);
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
  await turn(dm);
  assert.deepEqual(await read(dm), before);
  await dice(dm, [5, 1, 2, 18]);
  await turn(dm);
  await see(q, 'events', 'Здоровье 31 → 27 · Временные 3 → 0');
  await fit(q, '[data-pulse-result=damage] strong');
  await see(p, 'events', 'Урон · Применено');
  const events = (await packet(dm)).asya.charms.events;
  assert.equal(events.length, 1);
  for (const k of ['faces', 'check', 'from', 'after', 'amount', 'temp', 'buffer', 'pulse'])
    assert.ok(!(k in events[0]));
  await expect(tv.locator('body')).not.toContainText('Угли');
  await click(dm, '[data-previous-turn]');
  await turn(dm);
  assert.equal((await read(dm)).life.finn.hp, 27);
  // Release over the same counter after the network result has replaced it.
  await act(q, 'close');
  const strip = q.locator('[data-act-seat]');
  await expect(strip).toContainText('Ваш ход', { timeout: 9000 });
  await strip.evaluate((el) => el.scrollIntoView({ block: 'center' }));
  const counter = await strip.locator('span b').first().boundingBox();
  await q.mouse.move(counter.x + counter.width / 2, counter.y + counter.height / 2);
  await q.mouse.down();
  await turn(dm);
  await expect(strip).toContainText('Провал', { timeout: 9000 });
  await q.mouse.up();
  await see(q, 'events', 'Провал');
  await see(q, 'events', '1 +1 = 2');
  await reloadSynced(q);
  await act(q, 'seat');
  await see(q, 'events', 'Провал');
  await click(dm, '[data-dismiss]');
  await open(dm, true);
  const copy = await download(dm);
  assert.equal(copy.version, 35);
  const x = await device(320, 568, true);
  await x.goto(entry.href);
  await open(x, true);
  for (const corrupt of [
    (c) => c.beats.events[0].check.rolls.push(21),
    (c) => (c.beats.events[1].faces[0] = 9),
    (c) => c.beats.events.push(c.beats.events[0]),
    (c) => (c.beats.seen['dock-keepers'][0] = 0),
    (c) => (c.rows[0].pulse.save.dc = 0),
    (c) => delete c.beats,
  ]) {
    const bad = structuredClone(copy);
    corrupt(bad.data.extras.inventory.charms);
    await load(x, bad, false);
  }
  await load(x, { ...copy, version: 34 }, false);
  await load(x, copy, true);
  await Promise.all([x.waitForEvent('load'), click(x, '[data-restore]')]);
  await openField(x);
  await dice(x, [2, 18]);
  await click(x, '[data-previous-turn]');
  await turn(x);
  assert.equal((await read(x)).charms.beats.events.length, 2);
  await turn(x, 5);
  const after = await read(x);
  assert.equal(after.life.finn.hp, 23);
  assert.equal(after.charms.beats.events.length, 4);
  assert.equal(after.charms.rows.length, 0);
  assert.equal(after.powers.asya.magic.focus, null);
  assert.equal(after.powers.asya.rows[1].left, 3);
  await act(x, 'desk');
  await see(x, 'events', 'Успех · Эффект снят');
  await fit(x, '[data-pulse-result=save] strong');
}

export async function checkPulses(browser, entry) {
  const { launch } = await import(new URL('lighthouse.mjs', entry).href);
  protocol();
  for (const run of [staggered, recovery, area, concentration, linked]) {
    await withDevices(launch, browser, [], async (d) => {
      await connectBattle(d);
      await run(d, entry);
    });
  }
}

async function recovery({ dm, p, q, tv }) {
  // Manual and inherited effects don't consume another slot. A target gets
  // one end phase now, but not a second start phase for this same turn.
  await life(dm, 'finn', 'damage', 4);
  await act(dm, 'desk');
  await add(dm, 'Родник', 0, { op: 'heal', count: 0, plus: 10, when: 'end' });
  await add(dm, 'Холод', 0, { op: 'damage', stat: 'dex', time: 'start', pass: 'half', plus: 2 });
  await add(dm, 'Кислота', 3, { op: 'damage', count: 0, plus: 2 });
  await add(dm, 'Покой', 3, { op: 'heal', count: 0, plus: 5, when: 'end' });
  await act(dm, 'close');
  await dice(dm, []);
  await turn(dm);
  const hidden = await read(dm);
  assert.equal(hidden.life.finn.hp, 31);
  assert.equal(hidden.charms.beats.events.length, 1);
  assert.equal(hidden.charms.beats.events[0].shared, false);
  await click(dm, '[data-project]');
  await expect(q.locator('[data-act-seat]')).toBeVisible();
  assert.deepEqual((await packet(dm)).finn.charms.events, []);
  await turn(dm, 2);
  const npc = () =>
    dm.evaluate(() => {
      const id = 'dock-keepers',
        a = window.Lighthouse.fights[id].actors[3];
      return a.hp - window.EncounterHealth.value(id, a);
    });
  assert.equal(await npc(), 2);
  await turn(dm);
  assert.equal(await npc(), 0);
  await act(q, 'seat');
  await dice(dm, [18, 5]);
  await turn(dm);
  await see(q, 'events', '½ за успех');
  await see(q, 'events', '31 → 28');
  await turn(dm);
  await see(q, 'events', 'Лечение 3');
  await see(q, 'events', 'По эффекту 10 · Достигнут максимум здоровья');
  await fit(q, '[data-pulse-result=heal] strong');
  assert.equal((await read(dm)).life.finn.hp, 31);
  await life(dm, 'finn', 'add', 'Окаменение');
  await dice(dm, [5]);
  await turn(dm, 4);
  await see(q, 'events', 'Автопровал');
  await see(q, 'events', '½ за окаменение');
  assert.equal((await read(dm)).life.finn.hp, 28);
  assert.equal((await packet(dm)).asya.charms.events.length, 0);
  await expect(tv.locator('body')).not.toContainText('Кислота');
  await expect(p.locator('[data-act-seat]')).not.toContainText('Родник');
}
async function area({ dm, p, q }) {
  await click(dm, '[data-piece="3"]');
  await dm.locator('.move-square').nth(42).click();
  await click(dm, '[data-confirm-move]');
  await start(dm, p);
  await act(p, 'seat');
  const z = (x, k) => x.locator('[data-area-' + k + ']');
  const settings = z(p, 'setup').locator('summary');
  await z(p, 'open').click();
  await z(p, 'at').selectOption('43');
  await settings.click();
  await z(p, 'name').fill('Туман');
  await z(p, 'count').selectOption('0');
  await z(p, 'impact').selectOption('root');
  await z(p, 'rounds').selectOption('10');
  await adjust(p, { op: 'save', when: 'end', stat: 'wis' }, 'area');
  await expect(control(p, 'roll', 'area')).toBeHidden();
  await expect(control(p, 'dc', 'area')).toBeDisabled();
  await expect(z(p, 'preview')).toContainText('Мудрость · СЛ 13 в конце');
  await settings.click();
  await z(p, 'risk').locator('input').check();
  await z(p, 'cast').tap();
  await expect(z(p, 'wait')).toContainText('ждёт', { timeout: 9000 });
  await act(dm, 'desk');
  await expect(z(dm, 'preview')).toContainText('Мудрость · СЛ 13');
  await z(dm, 'risk').locator('input').check();
  await dice(dm, [1, 20, 20, 1, 19, 1, 19]);
  await z(dm, 'cast').click();
  await see(dm, 'list', 'Туман');
  await act(dm, 'close');
  await act(q, 'seat');
  await see(q, 'list', 'Туман');
  await turn(dm, 2);
  const state = await read(dm);
  assert.deepEqual(
    state.charms.rows.map((r) => r.to),
    ['finn'],
  );
  assert.equal(state.powers.asya.magic.focus.left, 10);
  await see(p, 'events', 'Успех');
  assert.deepEqual((await packet(dm)).finn.charms.events, []);
  await turn(dm, 2);
  await see(q, 'events', 'Провал');
  await turn(dm, 5);
  await expect(field(q, 'list')).not.toContainText('Туман');
  await see(q, 'events', 'Успех');
  assert.equal((await read(dm)).powers.asya.magic.focus, null);
}
async function concentration({ dm, p }) {
  await start(dm, p);
  await act(dm, 'desk');
  await add(dm, 'Ожог', 2, { op: 'damage', count: 0, plus: 2, when: 'end' });
  await add(dm, 'Сияние', 0, { op: 'heal', count: 0, plus: 3 }, true);
  await act(dm, 'close');
  await dice(dm, [1]);
  await turn(dm, 3);
  const state = await read(dm);
  assert.equal(state.life.asya.hp, 22);
  assert.equal(state.powers.asya.magic.focus, null);
  assert.match(state.powers.asya.magic.note, /потеряна/);
  assert.equal(state.charms.beats.events.length, 1);
  assert.ok(!(await packet(dm)).finn.charms.rows.length);
  await expect(p.locator('[data-act-seat]')).toContainText('Ожог');
}

// Each save must use the HP after the previous effect even though the book
// persists all NPC changes only once, together with the new turn.
async function staggered({ dm, p }) {
  await start(dm, p);
  await act(dm, 'desk');
  await add(dm, 'Огонь', 3, { op: 'damage', count: 0, plus: 100 });
  await add(dm, 'Сеть', 3, { op: 'save', stat: 'dex' });
  await add(dm, 'Вода', 3, { op: 'heal', count: 0, plus: 6, when: 'end' });
  await add(dm, 'Путы', 3, { op: 'save', stat: 'str', when: 'end' });
  await act(dm, 'close');
  await dice(dm, [18]);
  await turn(dm);
  const first = (await read(dm)).charms.beats.events[0];
  assert.equal(first.from, 0);
  assert.equal(first.check.auto, true);
  assert.deepEqual(first.check.rolls, []);
  await turn(dm);
  const state = (await read(dm)).charms;
  const result = state.beats.events[0];
  assert.equal(result.from, 6);
  assert.equal(result.check.auto, false);
  assert.deepEqual(result.check.rolls, [18]);
  assert.ok(!state.rows.some((t) => t.name === 'Путы'));
  assert.equal((await packet(dm)).asya.turn, 4);
}
