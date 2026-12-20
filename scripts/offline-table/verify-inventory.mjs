/* global document, innerWidth -- isolated browser checks */
// No network outside the two loopback listeners in the unpacked master edition.
import assert from 'node:assert/strict';
import { expect } from '@playwright/test';
import { reloadSynced, withDevices } from './verify-devices.mjs';
import { open, download, load } from './verify-backup.mjs';

const click = (page, selector) => page.locator(selector).first().click();
const close = (page) => click(page, '[data-dismiss]');
const balance = (p, n) =>
  expect(p.locator('[data-coins-link]')).toHaveText('Казна · ' + n, { timeout: 9000 });
const item = (p, name) => p.locator('[data-stock]').filter({ hasText: name });
const count = (p, name, n) =>
  expect(item(p, name).locator('output')).toHaveText(String(n), { timeout: 9000 });
const token = (n) => n.repeat(32);
const secrets = ['Личный секрет', 'Дар тишины'];
const crystal = 'Зелёный кристалл';

function protocol(createTable) {
  const r = globalThis.TradeRules;
  const initial = r.fresh(Object.fromEntries(r.seats.map((id) => [id, { keepsake: id }])));
  const give = { type: 'give', version: 0, index: 0, to: 'finn', count: 1 };
  const { request } = createTable('loopback');
  const dm = { ...request(true, { action: 'open', slot: 4 }), slot: 4, instance: token('a') };
  const { codes } = request(true, { ...dm, inventory: initial });
  const join = (role, id) => ({
    ...request(false, { action: 'join', code: codes[role] }),
    instance: token(id),
  });
  const p = join('player', 'b'),
    tv = join('tv', 'c');
  assert.equal(request(false, p).trade, null);
  const { trade } = request(false, { ...p, action: 'pick', hero: 'asya' });
  assert.deepEqual(trade.stock.items, initial.bags.asya.items);
  assert.ok(!('bags' in trade.stock));
  const order = { ...p, action: 'trade', hero: 'asya', change: give, ticket: trade.permit };
  request(false, { ...order, hero: 'tess' });
  request(false, { ...order, change: { ...give, by: 'tess' } });
  request(false, {
    ...order,
    change: { type: 'add', version: 0, item: { kind: 'ability', name: 'x', count: 1 } },
  });
  const screen = request(false, { ...order, ...tv });
  assert.ok(!screen.trade && !screen.inventory);
  assert.deepEqual(request(true, dm).trade.requests, []);
  request(false, order);
  request(false, order);
  const { requests } = request(true, dm).trade;
  assert.equal(requests.length, 1);
  const { id, by, change } = requests[0];
  assert.equal(by, 'asya');
  const { next } = r.change(initial, by, change, id);
  assert.equal(next.bags.asya.items.length, 0);
  assert.equal(next.bags.finn.items.length, 2);
  assert.equal(r.change(next, by, change, id).next, next);
  assert.equal(r.change(next, by, change, token('d')).error, 'conflict');
  assert.equal(request(true, { ...dm, results: [{ id, error: null }] }).trade.requests.length, 1);
  request(true, { ...dm, inventory: next, results: [{ id, error: null }] });
  assert.equal(request(false, order).trade.receipt.id, id);
  assert.deepEqual(request(true, dm).trade.requests, []);
  const full = structuredClone(initial);
  full.bags.finn.items = Array.from({ length: 48 }, (_, i) => ({
    kind: 'item',
    name: 'item' + i,
    count: 1,
  }));
  assert.equal(r.change(full, by, change, id).error, 'recipient');
  assert.equal(full.bags.asya.items[0].count, 1);
  assert.equal(full.bags.finn.items.length, 48);
  for (const delta of [0, 0.25, 1000000, -1])
    assert.ok(r.change(initial, by, { type: 'coins', delta, why: '' }, id).error);
}

async function add(p, name, n, kind = 'item') {
  await p.locator('[data-new-item] select').selectOption(kind);
  const title = p.locator('[data-new-item] [name=title]');
  await title.fill(name);
  await p.locator('[data-new-item] [name=amount]').fill(String(n));
  await click(p, '[data-new-item] button');
  await expect(title).toHaveValue('');
}
async function prepare(p, n, why) {
  await p.locator('[name=direction]').selectOption(n > 0 ? '1' : '-1');
  await p.locator('[name=coins]').fill(String(Math.abs(n)));
  await p.locator('[name=why]').fill(why);
}
const submit = (p) => click(p, '[data-purse] button');
async function fits(page) {
  const ok = await page.evaluate(() => {
    const panel = document.querySelector('#panel');
    return (
      document.documentElement.scrollWidth <= innerWidth &&
      panel.scrollWidth <= panel.clientWidth + 1
    );
  });
  assert.ok(ok, 'inventory fits at ' + page.viewportSize().width);
}

async function trade(dm, p, q, tv, table) {
  const b = (s) => click(dm, s);
  await dm.goto(table.book);
  await b('[data-action=desk]');
  await b('[data-devices]');
  await b('[data-sharing]');
  const player = await dm.locator('[data-code=player]').innerText();
  const screen = await dm.locator('[data-code=tv]').innerText();
  await Promise.all([
    p.goto(table.guest + '#' + player),
    q.goto(table.guest + '#' + player),
    tv.goto(table.guest + '#' + screen),
  ]);
  await click(p, '[data-hero=asya]');
  await click(q, '[data-hero=finn]');
  await b('[data-lan-back]');
  await b('[data-mode=inventory]');
  await click(q, '[data-phone-kit]');
  await click(p, '[data-phone-kit]');
  await click(p, '[data-section=new]');
  await add(p, crystal, 3, 'supply');
  await add(p, crystal, 1, 'supply');
  await count(p, crystal, 4);
  await add(p, secrets[1], 2, 'ability');
  await click(q, '[data-section=notes]');
  await q.locator('textarea').fill(secrets[0]);
  await b('[data-bag=asya]');
  await count(dm, crystal, 4);
  await expect(dm.locator('[data-items]')).not.toContainText(secrets[1]);
  await item(p, crystal).locator('[data-send-item]').click();
  await expect(p.locator('[name=stock]')).not.toContainText(secrets[1]);
  await p.locator('[name=target]').selectOption('finn');
  await p.locator('[data-give] [name=amount]').fill('2');
  await expect(p.locator('[data-give-preview]')).toContainText('Финн Меднолист');
  await expect(p.locator('[data-give-preview]')).toContainText('останется 2 из 4');
  // The relay accepts a transfer but the response to the phone disappears.
  let lost = false;
  await p.route('**/link', async (route) => {
    if (!lost && route.request().postDataJSON().action === 'trade') {
      await route.fetch();
      lost = true;
    }
    if (lost) return route.abort();
    return route.continue();
  });
  await click(p, '[data-give] button');
  await expect(p.locator('[data-lan-feed]')).toContainText('Нет связи');
  await expect(p.locator('[data-exchange]')).toHaveJSProperty('inert', true);
  await count(dm, crystal, 2);
  await expect(q.locator('textarea')).toHaveValue(secrets[0]);
  await click(q, '[data-section=items]');
  await count(q, crystal, 2);
  await p.unroute('**/link');
  await count(p, crystal, 2);
  await expect(p.locator('[data-exchange]')).toHaveJSProperty('inert', false);
  await expect(p.locator('[data-moves] p')).toHaveCount(1);
  await b('[data-bag=finn]');
  await item(q, crystal).locator('[data-edit-count]').click();
  await q.locator('.cargo-editor input').fill('5');
  await click(q, '.cargo-editor .solid');
  await count(dm, crystal, 5);
  await add(dm, 'Длинный канат', 2);
  await count(q, 'Длинный канат', 2);
  await expect(p.locator('[data-items]')).not.toContainText('Длинный канат');
  await click(p, '[data-section=coins]');
  await click(q, '[data-section=coins]');
  await prepare(dm, 10, 'За маяк');
  await submit(dm);
  const check = (n) => Promise.all([dm, p, q].map((page) => balance(page, n)));
  await check(10);
  await Promise.all([prepare(p, -7, 'Провизия'), prepare(q, -7, 'Ремонт')]);
  await Promise.all([submit(p), submit(q)]);
  await check(3);
  await expect
    .poll(async () =>
      Promise.all([p, q].map((page) => page.locator('.panel-feedback').innerText())).then((lines) =>
        lines.join(' '),
      ),
    )
    .toContain('Не хватает');
  for (const page of [dm, p, q]) {
    await expect(page.locator('.coin-row')).toHaveCount(2);
    await fits(page);
  }
  await expect(tv.locator('body')).not.toContainText(/кристалл|Казна|Ремонт|Длинный канат/);
  // A failed master write must leave both participants and the book unchanged.
  await dm.evaluate(() => {
    const original = Storage.prototype.setItem;
    Storage.prototype.setItem = function (key, value) {
      if (key.endsWith(':inventory')) {
        Storage.prototype.setItem = original;
        throw new Error('quota');
      }
      return original.call(this, key, value);
    };
  });
  await prepare(p, 4, 'Сбой записи');
  await submit(p);
  await expect(p.locator('.panel-feedback')).toContainText('не сохранила');
  await check(3);
  await expect(dm.locator('[data-entry-log]')).not.toContainText('Сбой записи');
  await reloadSynced(dm);
  await b('[data-action=desk]');
  await b('[data-mode=inventory]');
  await count(dm, crystal, 5);
  await reloadSynced(p);
  await click(p, '[data-phone-kit]');
  await count(p, crystal, 2);
  await count(p, secrets[1], 2);
  await check(3);
  await close(dm);
  await open(dm, true);
  const copy = await download(dm);
  assert.equal(copy.version, 7);
  const goods = copy.data.extras.inventory;
  assert.equal(goods.purse.coins, 3);
  assert.equal(goods.moves.length, 1);
  for (const marker of secrets) assert.ok(!JSON.stringify(copy).includes(marker));
  return copy;
}

async function restore(page, entry, copy) {
  await page.goto(entry);
  await open(page, true);
  const old = await download(page);
  const bad = structuredClone(copy);
  bad.data.extras.inventory.purse.coins = -1;
  await load(page, bad, false);
  async function restoreFile(data) {
    await load(page, data, true);
    await Promise.all([page.waitForEvent('load'), click(page, '[data-restore]')]);
    await click(page, '[data-action=desk]');
    await click(page, '[data-mode=inventory]');
  }
  await restoreFile(copy);
  await balance(page, 3);
  await count(page, crystal, 5);
  await close(page);
  await open(page, true);
  await restoreFile(old);
  await balance(page, 0);
  await expect(page.locator('[data-items]')).not.toContainText(crystal);
}

export async function checkInventory(browser, entry) {
  const { launch } = await import(new URL('lighthouse.mjs', entry).href);
  const { createTable } = await import(new URL('lan-room.mjs', entry).href);
  protocol(createTable);
  await withDevices(launch, browser, secrets, async ({ dm, p, q, tv, table, device }) => {
    const copy = await trade(dm, p, q, tv, table);
    await restore(await device(1280, 800, true), entry.href, copy);
  });
}
