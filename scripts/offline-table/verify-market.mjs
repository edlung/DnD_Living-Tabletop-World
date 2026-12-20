/* global document, innerWidth -- isolated portable table */
import assert from 'node:assert/strict';
import { expect } from '@playwright/test';
import { reloadSynced, withDevices } from './verify-devices.mjs';
import { open, load, download } from './verify-backup.mjs';
const cmd = (op, data) => ({ type: 'market', op, ...data });
const good = { name: 'Сигнальный огонь', kind: 'supply', count: 3, buy: 7, sell: 4 };
const shop = { name: 'Лавка на пристани', place: 'Порт', open: true, coins: 30, goods: [good] };
const add = cmd('save', { id: 0, rev: 0, shop });
const buy = cmd('buy', { shop: 1, terms: 1, index: 0, qty: 2, version: 0 });
const ticket = (n) => n.toString(16).padStart(32, '0');
function protocol() {
  const t = globalThis.TradeRules;
  const s = t.fresh(Object.fromEntries(t.seats.map((k) => [k, { keepsake: 'Тайная вещь ' + k }])));
  assert.equal(t.command(add, true), true);
  for (const c of [add, cmd('toggle', { id: 1, rev: 1 }), cmd('remove', { id: 1, rev: 1 })]) {
    assert.equal(t.command(c), false);
    assert.equal(t.change(s, 'asya', c, ticket(1)).error, 'invalid');
  }
  for (const bad of [
    { ...buy, hero: 'finn' },
    { ...buy, cost: 1 },
    { ...buy, qty: 0 },
    { ...buy, qty: 1.25 },
    { ...buy, index: -1 },
    { ...add, shop: { ...shop, goods: [good, good] } },
    { ...add, shop: { ...shop, goods: [{ ...good, kind: 'ability' }] } },
    { ...add, shop: { ...shop, goods: [{ ...good, sell: 8 }] } },
    { ...add, shop: { ...shop, goods: [{ ...good, buy: 0 }] } },
  ])
    assert.equal(t.command(bad, true), false);
  const a = t.change(s, 'finn', add).next;
  assert.ok(t.valid(a));
  assert.equal(t.change(a, 'asya', buy, ticket(1)).error, 'poor');
  const full = t.change(a, 'finn', { type: 'coins', delta: 20, why: 'Начало' }).next;
  const b = t.change(full, 'asya', buy, ticket(1)).next;
  assert.equal(b.purse.coins, 6);
  assert.equal(b.bags.asya.items[1].count, 2);
  assert.equal(b.market.shops[0].goods[0].count, 1);
  assert.equal(b.market.shops[0].coins, 44);
  assert.equal(t.change(b, 'asya', buy, ticket(1)).next, b);
  assert.ok(t.change(b, 'asya', buy, ticket(2)).error);
  assert.equal(t.change(b, 'finn', buy, ticket(3)).error, 'marketStock');
  const sell = cmd('sell', { ...buy, op: 'sell', slot: 1, version: b.bags.asya.version, qty: 1 });
  assert.ok(t.change(b, 'finn', { ...sell, slot: 0, version: 0 }, ticket(4)).error);
  const c = t.change(b, 'asya', sell, ticket(4)).next;
  assert.equal(c.bags.asya.items[1].count, 1);
  assert.equal(c.purse.coins, 10);
  assert.equal(c.market.shops[0].coins, 40);
  assert.equal(c.market.shops[0].goods[0].count, 2);
  assert.equal(c.market.log.length, 2);
  const revision = cmd('save', {
    id: 1,
    rev: 3,
    shop: { ...shop, coins: 40, goods: [{ ...good, buy: 9, count: 2 }] },
  });
  assert.ok(t.change(c, 'finn', { ...revision, rev: 1 }).error);
  const d = t.change(c, 'finn', revision).next;
  assert.equal(d.market.shops[0].goods[0].was.buy, 7);
  assert.ok(t.change(d, 'finn', { ...buy, qty: 1 }, ticket(5)).error);
  const q = cmd('ask', { shop: 1, terms: 4, slot: 0, version: 0 });
  const e = t.change(d, 'finn', q, ticket(6)).next;
  assert.equal(e.market.asks.length, 1);
  assert.ok(!JSON.stringify(t.view(e, 'asya')).includes('Тайная вещь finn'));
  assert.equal(t.view(e, 'finn').market.asks.length, 1);
  assert.ok(t.change(e, 'asya', cmd('dismiss', { id: 5 }), ticket(7)).error);
  const closed = t.change(e, 'asya', cmd('toggle', { id: 1, rev: 4 })).next;
  assert.ok(t.change(closed, 'finn', { ...buy, terms: 6, qty: 1 }, ticket(8)).error);
  const bad = structuredClone(closed);
  bad.market.log[0].total = 99;
  assert.ok(!t.valid(bad));
}
const click = (x, s) => x.locator(s).first().click();
const m = (x, k) => click(x, '.market [data-market-' + k + ']');
const enter = (x, prefix = '') => click(x, prefix + '[data-market-open]');
const leave = (x) => m(x, 'close');
const close = (x) => click(x, '[data-dismiss]');
const see = (x, t) => expect(x.locator('dialog.market[open]')).toContainText(t, { timeout: 9500 });
const field = (x, k) => x.locator('.market [name="' + k + '"]');
const accept = (x) => x.once('dialog', (d) => d.accept());
async function fit(x) {
  assert.ok(
    await x.evaluate(() => {
      const root = document.querySelector('dialog.market');
      return (
        document.documentElement.scrollWidth <= innerWidth &&
        root.scrollWidth <= root.clientWidth + 1 &&
        [...root.querySelectorAll('button,input,select')].every(
          (n) => !n.offsetHeight || n.offsetHeight >= 44,
        )
      );
    }),
    'Market panel at ' + x.viewportSize().width,
  );
}
async function fail(x, suffix) {
  await x.evaluate((s) => {
    const old = Storage.prototype.setItem;
    Storage.prototype.setItem = function (k, value) {
      if (k.endsWith(':' + s)) {
        Storage.prototype.setItem = old;
        throw new Error('quota');
      }
      old.call(this, k, value);
    };
  }, suffix);
}
async function restore(x, copy) {
  await load(x, copy, true);
  await Promise.all([x.waitForEvent('load'), click(x, '[data-restore]')]);
}

const control = (x, k) => x.locator('.market [data-market-' + k + ']');
const preset = async (x, i = 0) => {
  await m(x, 'new');
  await m(x, 'preset="' + i + '"');
};
const save = async (x) => {
  accept(x);
  await m(x, 'save');
  await see(x, 'Ассортимент опубликован');
};
const manage = (x) => m(x, 'tab="manage"');
const sell = (x) => m(x, 'tab="sell"');
const distinct = 'Брошь лесной совы';
const draftName = 'За ширмой у фонарщика';
async function independent(x, sheet) {
  await x.goto(sheet.href);
  await enter(x);
  await preset(x);
  await field(x, 'sell-0').fill('8');
  await expect(control(x, 'save')).toBeDisabled();
  await fit(x);
  await leave(x);
  await x.reload();
  await open(x, false);
  await expect(x.locator('[data-export]')).toBeDisabled();
  await close(x);
  await enter(x);
  await expect(field(x, 'sell-0')).toHaveValue('8');
  await field(x, 'sell-0').fill('4');
  await m(x, 'copy-button');
  await field(x, 'buy-4').fill('15');
  await field(x, 'sell-4').fill('10');
  await m(x, 'save');
  await see(x, 'Лавка сохранена');
  await m(x, 'order="0"');
  await see(x, 'Не хватает монет');
  await expect(control(x, 'confirm')).toBeDisabled();
  await m(x, 'back');
  await sell(x);
  await m(x, 'order="0"');
  await see(x, 'Казна · 0 → 10');
  await fail(x, 'purse');
  await m(x, 'confirm');
  await see(x, 'Лист не сохранён');
  assert.deepEqual(
    await x.evaluate(() => {
      const get = (k) => JSON.parse(localStorage.getItem('ltw:offline:lighthouse:1:' + k));
      return [get('sheetMarket').log.length, get('purse'), get('kit-asya')];
    }),
    [0, null, null],
  );
  await m(x, 'confirm');
  await see(x, 'Продано');
  await m(x, 'tab="buy"');
  await m(x, 'order="1"');
  await control(x, 'qty').fill('0');
  await expect(control(x, 'confirm')).toBeDisabled();
  await control(x, 'qty').fill('100');
  await see(x, 'Доступно · 5');
  await m(x, 'max');
  await see(x, 'Казна · 10 → 0');
  await fit(x);
  await m(x, 'confirm');
  await see(x, 'Свеча × 5');
  await leave(x);
  await open(x, false);
  const saved = await download(x);
  assert.equal(saved.version, 21);
  const { sheetMarket, purse, asya } = saved.data.extras;
  assert.equal(sheetMarket.log.length, 2);
  assert.equal(purse.coins, 0);
  assert.deepEqual(asya.items, [{ kind: 'supply', count: 5, name: 'Свеча' }]);
  await load(x, { ...saved, version: 20 }, false);
  const bad = structuredClone(saved);
  bad.data.extras.sheetMarket.log[0].total += 1;
  await load(x, bad, false);
  await restore(x, saved);
  await enter(x);
  await m(x, 'log');
  await see(x, 'Последние сделки · 2');
  await fit(x);
}
async function linked(dm, entry) {
  await dm.goto(entry.href);
  const popup = dm.waitForEvent('popup');
  await dm.getByRole('button', { name: 'Лист игрока' }).click();
  const p = await popup;
  await click(dm, '[data-action=desk]');
  await enter(dm);
  await preset(dm);
  await save(dm);
  await enter(p);
  await see(p, shop.name);
  await expect(control(p, 'order')).toHaveCount(0);
  await see(p, 'войдите на телефоне по коду');
  await preset(dm, 1);
  await save(dm);
  await see(p, 'Купить за 3 · Походная лавка');
  await control(p, 'search').fill('паёк');
  await m(p, 'other');
  await see(p, 'У тракта');
  await expect(control(p, 'search')).toHaveValue('Сухой паёк');
  await manage(dm);
  await m(dm, 'toggle');
  await see(p, 'Лавка закрыта');
  await p.close();
}
async function network({ dm, p, q, tv, table, device }, entry) {
  const frames = [];
  for (const x of [p, q, tv])
    x.on('response', (res) => {
      if (res.url().endsWith('/link'))
        frames.push(
          res
            .text()
            .then((text) => ({ text, tv: x === tv, other: x === q }))
            .catch(() => null),
        );
    });
  const b = (s) => click(dm, s);
  const join = async (x, code) => {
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
  await dm.locator('[name=direction]').selectOption('1');
  await dm.locator('[name=coins]').fill('50');
  await dm.locator('[name=why]').fill('За маяк');
  await b('[data-purse] button');
  await click(p, '[data-phone-kit]');
  await click(p, '[data-section=new]');
  await p.locator('[data-new-item] select').selectOption('item');
  await p.locator('[data-new-item] [name=title]').fill(distinct);
  await p.locator('[data-new-item] [name=amount]').fill('1');
  await click(p, '[data-new-item] button');
  await expect(dm.locator('[data-items]')).toContainText(distinct);
  await enter(dm, '.cargo ');
  await enter(p, '.cargo ');
  await enter(q);
  await see(p, 'Пока нет лавок');
  await preset(dm);
  await field(dm, 'place').fill(draftName);
  await see(q, 'Пока нет лавок');
  await field(dm, 'place').fill('У причала');
  await field(dm, 'count-0').fill('1');
  accept(dm);
  await m(dm, 'quick');
  await see(dm, 'Ассортимент опубликован');
  await expect(control(dm, 'hero')).toHaveValue('asya');
  for (const x of [p, q]) {
    await see(x, 'Казна · 50');
    await fit(x);
    await expect(control(x, 'new')).toHaveCount(0);
  }
  await sell(p);
  accept(p);
  await m(p, 'ask="1"');
  await see(dm, distinct);
  await see(p, 'Ждём оценки мастера');
  await expect(q.locator('dialog.market')).not.toContainText(distinct);
  const early = (await Promise.all(frames)).filter(Boolean);
  assert.ok(early.some((f) => f.other && f.text.includes(shop.name)));
  assert.ok(!early.some((f) => f.other && f.text.includes(distinct)));
  await m(dm, 'appraise');
  await expect(field(dm, 'name-4')).toHaveValue(distinct);
  await save(dm);
  await see(p, 'Продать за 1');
  await m(p, 'order="1"');
  await see(p, 'В лавке · 0 → 1');
  await m(p, 'confirm');
  await see(p, 'Продано');
  await see(q, 'Казна · 51');
  await m(p, 'tab="buy"');
  for (const x of [p, q]) await m(x, 'order="0"');
  await manage(dm);
  await m(dm, 'edit');
  await field(dm, 'buy-0').fill('9');
  await Promise.all([m(p, 'confirm'), m(q, 'confirm')]);
  await see(dm, 'Учесть новые записи');
  await expect(control(dm, 'save')).toBeDisabled();
  await m(dm, 'sync');
  await expect(field(dm, 'count-0')).toHaveValue('0');
  await expect(field(dm, 'coins')).toHaveValue('106');
  await expect(field(dm, 'buy-0')).toHaveValue('9');
  await Promise.all([p, q].map((x) => see(x, /Куплено|недостаточно товара/)));
  const [winner, loser] = (await control(p, 'back').count()) ? [q, p] : [p, q];
  await see(winner, 'Куплено');
  await see(loser, 'недостаточно товара');
  await expect(control(loser, 'confirm')).toBeDisabled();
  await m(loser, 'back');
  await m(loser, 'order="1"');
  await save(dm);
  await see(loser, 'Проверьте товар и цену заново');
  await expect(control(loser, 'confirm')).toHaveCount(0);
  await m(loser, 'back');
  // The two phones poll independently. Wait for both to see the new terms
  // before starting a fresh sale. The stale order above must still fail.
  await Promise.all([winner, loser].map((x) => see(x, 'Раньше · 7')));
  await m(loser, 'stock');
  await expect(loser.locator('.mk-item').filter({ hasText: good.name })).toHaveCount(0);
  await sell(winner);
  await m(winner, 'order="1"');
  await m(winner, 'confirm');
  await see(winner, 'Продано');
  for (const x of [p, q, dm]) {
    await see(x, 'Казна · 48');
    await m(x, 'log');
    await see(x, 'Последние сделки · 3');
    await fit(x);
    await leave(x);
  }
  await expect(p.locator('[data-coins-link]')).toHaveText('Казна · 48');
  await close(p);
  await reloadSynced(p);
  await enter(p);
  await see(p, 'Казна · 48');
  await close(dm);
  await open(dm, true);
  const saved = await download(dm);
  assert.equal(saved.version, 21);
  const data = saved.data.extras.inventory;
  assert.equal(data.market.log.length, 3);
  assert.equal(data.market.shops[0].goods[0].count, 1);
  assert.equal(data.market.shops[0].coins, 102);
  assert.equal(data.bags.asya.items.length, 1);
  assert.equal(data.bags.finn.items.length, 1);
  assert.equal(data.purse.coins, 48);
  const other = await device(1280, 800, true);
  await other.goto(entry.href);
  await open(other, true);
  await load(other, { ...saved, version: 20 }, false);
  await restore(other, saved);
  await click(other, '[data-action=desk]');
  await enter(other);
  await see(other, 'Казна · 48');
  const captured = (await Promise.all(frames)).filter(Boolean);
  assert.ok(captured.some((f) => f.tv));
  assert.ok(
    !captured.some(
      (f) =>
        f.text.includes(draftName) ||
        (f.tv &&
          (f.text.includes('"market"') || f.text.includes(distinct) || f.text.includes(shop.name))),
    ),
  );
}
export async function checkMarket(browser, entry, player) {
  const { launch } = await import(new URL('lighthouse.mjs', entry).href);
  protocol();
  await withDevices(launch, browser, [draftName], async (devices) => {
    await independent(await devices.device(320, 568, true), player);
    await linked(await devices.device(1200, 800, true), entry);
    await network(devices, entry);
  });
}
