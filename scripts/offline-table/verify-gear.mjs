/* global document, innerWidth, window -- isolated browser profiles */
import assert from 'node:assert/strict';
import { expect } from '@playwright/test';
import { reloadSynced, withDevices } from './verify-devices.mjs';
import { open, load, download } from './verify-backup.mjs';

const op = (op, version, fields = {}) => ({ type: 'gear', op, version, ...fields });
const take = (version, index = 1, slot = 'weapon') =>
  op('take', version, { index, slot, max: 5, material: 'Медь' });
const token = (n) => n.toString(16).padStart(32, '0');
const sabre = 'Сабля под маяком',
  coat = 'Кожаный доспех';
export function protocol() {
  const t = globalThis.TradeRules;
  let d = t.fresh(Object.fromEntries(t.seats.map((k) => [k, { keepsake: 'Знак ' + k }])));
  const by = 'asya',
    stock = () => d.bags[by],
    version = () => stock().version;
  let n = 0;
  const act = (c, master = false) => {
    const v = t.change(d, by, c, master ? '' : token(++n));
    assert.equal(v.error, undefined, JSON.stringify(c) + ' ' + v.error);
    d = v.next;
    assert.ok(t.valid(d));
  };
  const refuse = (c, why) => {
    const before = structuredClone(d);
    assert.equal(t.change(d, by, c, token(++n)).error, why);
    assert.deepEqual(d, before);
  };
  const add = (name, count, kind = 'item') =>
    act({ type: 'add', version: version(), item: { name, kind, count } });
  add(sabre, 2);
  add(coat, 1);
  add('Медь', 1, 'supply');
  add('Медь', 8);
  const first = take(version());
  assert.ok(t.command(first));
  for (const a of [
    { by: 'finn' },
    { max: 0 },
    { max: 100 },
    { slot: '__proto__' },
    { material: '' },
    { index: 48 },
    { id: 9 },
    { item: {} },
    { version: -1 },
  ])
    assert.equal(t.command({ ...first, ...a }), false);
  refuse(take(version(), 3), 'gearItem');
  act(first);
  assert.equal(t.change(d, by, first, token(n)).next, d);
  refuse(first, 'conflict');
  const row = () => d.gear.people.asya;
  const pieces = () => row().pieces;
  const equipped = (slot) => pieces().find((p) => p.on && p.slot === slot);
  const one = equipped('weapon').id;
  const use = (action, id, data) => op(action, version(), { id, ...data });
  assert.equal(stock().items[1].count, 1);
  act(use('wear', one, { amount: 3 }));
  act(take(version()));
  const two = equipped('weapon').id;
  assert.notEqual(one, two);
  assert.equal(pieces().find((p) => p.id === one).hp, 2);
  assert.equal(equipped('weapon').hp, 5);
  assert.equal(
    stock().items.some((x) => x.name === sabre),
    false,
  );
  refuse(use('store', one), 'gearDamaged');
  act(use('equip', one, { slot: 'weapon' }));
  act(take(version(), 1, 'armor'));
  const armor = equipped('armor').id;
  act(use('wear', armor, { amount: 5 }));
  assert.equal(equipped('armor'), undefined);
  refuse(use('equip', armor, { slot: 'armor' }), 'gearBroken');
  refuse(use('repair', armor, { amount: 2 }), 'gearShort');
  const fix = use('repair', armor, { amount: 1 });
  act(fix);
  assert.equal(t.change(d, by, fix, token(n)).next, d);
  assert.equal(row().log[0].spent, 1);
  assert.equal(stock().items.find((x) => x.name === 'Медь').count, 8);
  assert.equal(
    stock().items.find((x) => x.kind === 'supply'),
    undefined,
  );
  refuse(fix, 'conflict');
  act(use('equip', armor, { slot: 'armor' }));
  assert.equal(equipped('armor').hp, 1);
  const correct = use('adjust', one, { hp: 5, max: 5, material: 'Лён' });
  refuse(correct, 'invalid');
  act(correct, true);
  act(use('stow', one));
  act(use('store', one));
  assert.equal(stock().items.at(-1).name, sabre);
  assert.equal(
    pieces().some((p) => p.id === one),
    false,
  );
  assert.equal(pieces().find((p) => p.id === two).hp, 5);
  refuse(use('store', 1), 'gearPrinted');
  assert.equal(t.view(d, 'finn').gear, undefined);
  assert.ok(!JSON.stringify(t.view(d, 'finn')).includes(sabre));
  assert.ok(JSON.stringify(t.view(d, by)).includes(coat));
  assert.equal(
    t.change(d, 'finn', op('wear', 0, { id: armor, amount: 1 }), token(111)).error,
    'gearMissing',
  );
  for (const change of [
    (r) => (r.pieces[0].hp = -1),
    (r) => r.pieces.push({ ...r.pieces[0] }),
    (r) => (r.pieces[0].name = 'Иное'),
    (r) => (r.log[0].spent = 8),
    (r) => (r.pieces[1].slot = 'bad'),
    (r) => (r.log[0].n = 0),
  ]) {
    const bad = structuredClone(d);
    change(bad.gear.people[by]);
    assert.equal(t.valid(bad), false);
  }
  act(use('equip', 1, { slot: 'weapon' }));
  act(use('wear', 1, { amount: 5 }));
  refuse(use('equip', 1, { slot: 'weapon' }), 'gearBroken');
  refuse(use('equip', 1, { slot: 'armor' }), 'gearPrinted');
  while (stock().items.length < 48) add('Бусина ' + n, 1);
  act({
    type: 'set',
    index: stock().items.findIndex((x) => x.name === sabre),
    count: 999,
    version: version(),
  });
  refuse(use('store', two), 'full');
}
const click = (x, s) => x.locator(s).first().click();
const g = (x, k) => x.locator('.gear [data-gear-' + k + ']');
const tap = (x, k) => g(x, k).first().click();
const enter = (x, prefix = '') => click(x, prefix + '[data-gear-open]');
const see = (x, t) => expect(x.locator('dialog.gear[open]')).toContainText(t, { timeout: 9500 });
const use = async (x, t) => {
  await tap(x, 'confirm');
  await see(x, t);
};
const leave = (x) => tap(x, 'close');
const close = (x) => click(x, '[data-dismiss]');
const tab = (x, t) => tap(x, 'tab="' + t + '"');
async function add(x, name, qty = 1, kind = 'item') {
  const f = x.locator('[data-new-item]');
  await f.locator('select').selectOption(kind);
  await f.locator('[name=title]').fill(name);
  await f.locator('[name=amount]').fill(String(qty));
  await f.locator('button').click();
  await expect(f.locator('[name=title]')).toHaveValue('', { timeout: 9000 });
}
async function fit(x) {
  assert.ok(
    await x.evaluate(() => {
      const d = document.querySelector('.gear[open]');
      return (
        d.scrollWidth <= d.clientWidth + 1 &&
        document.documentElement.scrollWidth <= innerWidth &&
        [...d.querySelectorAll('input,button,select,summary')].every(
          (e) => !e.offsetHeight || e.offsetHeight >= 44,
        )
      );
    }),
  );
}
async function fail(x, key) {
  await x.evaluate((k) => {
    const old = Storage.prototype.setItem;
    Storage.prototype.setItem = function (name, s) {
      if (name.endsWith(':' + k)) {
        Storage.prototype.setItem = old;
        throw new Error('quota');
      }
      old.call(this, name, s);
    };
  }, key);
}
async function restore(x, copy) {
  await load(x, copy, true);
  await Promise.all([x.waitForEvent('load'), click(x, '[data-restore]')]);
}
const stock = (x, i) => click(x, '[data-stock="' + i + '"] [data-gear-item]');
async function individual(x, player) {
  await x.goto(player.href);
  assert.deepEqual(
    await x.evaluate(() =>
      Object.fromEntries(
        Object.entries(window.LighthouseHeroes).map(([by, h]) => [
          by,
          h.weapons.map((v) => v.weaponId),
        ]),
      ),
    ),
    globalThis.GearRules.printed,
  );
  await click(x, '[data-phone-kit]');
  await expect(x.locator('[data-gear-quick]')).toBeInViewport({ ratio: 1 });
  await click(x, '[data-gear-quick]');
  await see(x, 'Выбрать из рюкзака');
  await leave(x);
  await add(x, sabre, 2);
  await add(x, 'Медь', 3, 'supply');
  await add(x, 'Скрытый шаг', 1, 'ability');
  await expect(x.locator('[data-gear-item]')).toHaveCount(2);
  await stock(x, 1);
  await see(x, '2 → 1');
  await fit(x);
  await use(x, 'Надето · ' + sabre);
  await tap(x, 'wear="3"');
  await g(x, 'qty').fill('3');
  await see(x, '5 → 2 из 5');
  await use(x, 'Износ ·');
  await tap(x, 'pick="weapon"');
  await tap(x, 'take="1"');
  await see(x, 'В запас · ' + sabre + ' · №3 · 2/5');
  await use(x, 'Надето · ' + sabre + ' №5');
  await tab(x, 'off');
  await see(x, '2 / 5');
  await tap(x, 'detail="3"');
  await expect(g(x, 'store')).toHaveCount(0);
  await tap(x, 'repair');
  await tap(x, 'all');
  await see(x, 'Медь · 3 → 0');
  await fit(x);
  await fail(x, 'kit-asya');
  await use(x, 'Лист не сохранён');
  assert.deepEqual(
    await x.evaluate(() => {
      const read = (k) => JSON.parse(localStorage.getItem('ltw:offline:lighthouse:1:' + k));
      return [read('sheetGear').people.asya.pieces[1].hp, read('kit-asya').items[1].count];
    }),
    [2, 3],
  );
  await use(x, 'Ремонт ·');
  await tap(x, 'detail="3"');
  await tap(x, 'store');
  await use(x, 'В рюкзаке · ' + sabre);
  await tap(x, 'pick="weapon"');
  await tap(x, 'equip="1"');
  await use(x, 'Надето · Боевой посох');
  await tap(x, 'wear="1"');
  await tap(x, 'all');
  await see(x, 'Сломается');
  await use(x, 'Сломано');
  await expect(x.locator('[data-weapon=quarterstaff]')).toBeDisabled();
  await tap(x, 'repair="1"');
  await see(x, 'Не хватает материала');
  await expect(g(x, 'confirm')).toBeDisabled();
  await tap(x, 'craft');
  await click(x, '[data-craft-new]');
  await click(x, '[data-craft-kit="0"]');
  await click(x, '[data-craft-close]');
  await tap(x, 'craft');
  await expect(x.locator('[data-craft-search]')).toHaveValue('Медь');
  await click(x, '[data-craft-detail="1"]');
  await click(x, '[data-craft-confirm]');
  await expect(x.locator('.craft[open]')).toContainText('Собрано · Медь × 1');
  await click(x, '[data-craft-close]');
  await tap(x, 'recheck');
  await use(x, 'Ремонт · Боевой посох');
  await expect(x.locator('[data-weapon=quarterstaff]')).toBeEnabled();
  await leave(x);
  await expect(x.locator('[data-items]')).toContainText(sabre);
  await expect(x.locator('[data-items]')).toContainText('Скрытый шаг');
  await close(x);
  await open(x, false);
  const copy = await download(x);
  assert.equal(copy.version, 23);
  const d = copy.data.extras;
  assert.equal(d.sheetCraft.cards[0].out.count, 7);
  assert.equal(d.sheetGear.people.asya.pieces[0].hp, 1);
  assert.ok(!d.asya.items.some((v) => v.kind === 'supply'));
  await load(x, { ...copy, version: 22 }, false);
  const bad = structuredClone(copy);
  bad.data.extras.sheetGear.people.asya.log[0].spent = 9;
  await load(x, bad, false);
  await restore(x, copy);
  await enter(x);
  await tab(x, 'off');
  await see(x, '1 / 5');
  await fit(x);
}
async function network({ dm, p, q, tv, device, table }, entry) {
  const responses = [];
  for (const x of [p, q, tv])
    x.on('response', (res) => {
      if (res.url().endsWith('/link'))
        responses.push(
          res
            .text()
            .then((text) => ({ x, text }))
            .catch(() => null),
        );
    });
  const b = (s) => click(dm, s),
    join = async (x, code) => {
      await x.goto(table.guest + '#' + code);
      await x.waitForURL('**/*.html');
    };
  await dm.goto(table.book);
  await b('[data-action=desk]');
  await b('[data-devices]');
  await b('[data-sharing]');
  const code = await dm.locator('[data-code=player]').innerText();
  await Promise.all([
    join(p, code),
    join(q, code),
    join(tv, await dm.locator('[data-code=tv]').innerText()),
  ]);
  await click(p, '[data-hero=asya]');
  await click(q, '[data-hero=finn]');
  await expect(dm.locator('[data-member=finn]')).toContainText('На связи');
  await b('[data-lan-back]');
  await b('[data-mode=inventory]');
  await b('[data-bag=asya]');
  await click(p, '[data-phone-kit]');
  await add(dm, sabre, 2);
  await add(dm, coat);
  await add(dm, 'Медь', 3, 'supply');
  await add(dm, 'Лён', 1, 'supply');
  await expect(p.locator('[data-items]')).toContainText('Лён');
  await enter(dm, '.cargo ');
  await expect(g(dm, 'hero')).toHaveValue('asya');
  await stock(p, 1);
  await use(p, 'Надето ·');
  await see(dm, sabre);
  await tap(dm, 'pick="armor"');
  await tap(dm, 'take="2"');
  await see(dm, 'Ремонт · Лён');
  await use(dm, 'Надето · ' + coat);
  await see(p, coat);
  await expect(g(p, 'hero')).toHaveCount(0);
  await tap(p, 'detail="3"');
  await expect(g(p, 'adjust')).toHaveCount(0);
  await tap(p, 'back');
  await tap(dm, 'wear="3"');
  await g(dm, 'qty').fill('3');
  await enter(q);
  await tap(q, 'pick="weapon"');
  await tap(q, 'equip="1"');
  await use(q, 'Надето · Длинный меч');
  await expect(q.locator('.gear')).not.toContainText(sabre);
  // Another hero's equipment must not reset the DM's open calculation.
  await expect(g(dm, 'qty')).toHaveValue('3');
  await use(dm, 'Износ ·');
  await see(p, '2 / 5');
  await tap(p, 'repair="3"');
  await tap(p, 'all');
  await see(p, 'Медь · 3 → 0');
  await tap(dm, 'wear="4"');
  await tap(dm, 'all');
  await use(dm, 'Сломано');
  await see(p, 'Сверить заново');
  await expect(g(p, 'confirm')).toHaveCount(0);
  await tap(p, 'recheck');
  await tap(p, 'all');
  await fail(dm, 'inventory');
  await use(p, 'Книга не сохранила');
  await see(p, 'Медь · 3 → 0');
  await use(p, 'Ремонт · ' + sabre);
  await tap(p, 'repair="4"');
  await g(p, 'qty').fill('2');
  await expect(g(p, 'confirm')).toBeDisabled();
  await tap(p, 'all');
  await use(p, 'Ремонт · ' + coat);
  await tap(p, 'equip="4"');
  await use(p, 'Надето · ' + coat);
  await tab(dm, 'on');
  await see(dm, '1 / 5');
  await tap(dm, 'detail="4"');
  await tap(dm, 'adjust');
  await g(dm, 'hp').fill('3');
  await use(dm, 'Правка ·');
  await see(p, '3 / 5');
  await tap(p, 'stow="4"');
  await use(p, 'Снято ·');
  await leave(p);
  await close(p);
  await reloadSynced(p);
  await enter(p);
  await tab(p, 'off');
  await see(p, '3 / 5');
  await fit(p);
  await tab(dm, 'log');
  await see(dm, 'Снято ·');
  await see(dm, 'Лён −1');
  await see(dm, 'Медь −3');
  await fit(dm);
  await leave(dm);
  await close(dm);
  await open(dm, true);
  const saved = await download(dm);
  assert.equal(saved.version, 23);
  const d = saved.data.extras.inventory;
  assert.equal(d.gear.people.asya.log.length, 9);
  assert.equal(d.gear.people.finn.log.length, 1);
  assert.equal(d.bags.asya.items.length, 2);
  assert.equal(d.bags.asya.items[1].count, 1);
  assert.equal(d.gear.people.asya.pieces.find((v) => v.name === coat).on, false);
  const other = await device(1270, 800, true);
  await other.goto(entry.href);
  await open(other, true);
  await load(other, { ...saved, version: 22 }, false);
  await restore(other, saved);
  const pop = other.waitForEvent('popup');
  await other.getByRole('button', { name: 'Лист игрока' }).click();
  const linked = await pop;
  await expect(linked.locator('[data-gear-open]').first()).toBeDisabled();
  await expect(linked.locator('body')).not.toContainText(sabre);
  await linked.close();
  await click(other, '[data-action=desk]');
  await enter(other);
  await expect(g(other, 'hero')).toHaveValue('asya');
  await see(other, sabre);
  await tab(other, 'off');
  await see(other, '3 / 5');
  const done = (await Promise.all(responses)).filter(Boolean);
  assert.ok(
    done.some((v) => v.x === p && v.text.includes(sabre)) &&
      done.some((v) => v.x === q && v.text.includes('Длинный меч')) &&
      done.some((v) => v.x === tv),
  );
  assert.ok(
    !done.some(
      (v) =>
        (v.x !== p && (v.text.includes(sabre) || v.text.includes(coat))) ||
        (v.x === tv && v.text.includes('"gear"')),
    ),
  );
}
export async function checkGear(browser, entry, player) {
  const { launch } = await import(new URL('lighthouse.mjs', entry).href);
  protocol();
  await withDevices(launch, browser, [], async (devices) => {
    await individual(await devices.device(320, 568, true), player);
    await network(devices, entry);
  });
}
