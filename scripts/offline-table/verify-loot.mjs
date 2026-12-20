/* global document, innerWidth -- isolated portable browsers */
import assert from 'node:assert/strict';
import { expect } from '@playwright/test';
import { open, download, load } from './verify-backup.mjs';
import { reloadSynced, withDevices } from './verify-devices.mjs';

const cmd = (op, rev, fields = {}) => ({ type: 'loot', op, rev, ...fields });
const item = { name: 'Сигнальный огонь', kind: 'supply', count: 3 };
const offer = { source: 'Побережье', road: 0, items: [item], coins: 25, xp: 150 };
const publish = cmd('start', 0, { offer });
const wish = cmd('wish', 1, { id: 1, picks: [0] });
const award = cmd('award', 3, { id: 1, shares: [[1, 0, 2]] });
function protocol() {
  const t = globalThis.TradeRules;
  const team = t.fresh(Object.fromEntries(t.seats.map((k) => [k, { keepsake: k }])));
  const a = 'a'.repeat(32),
    b = 'b'.repeat(32);
  assert.equal(t.command(publish, true), true);
  for (const c of [
    publish,
    award,
    cmd('cancel', 1, { id: 1 }),
    cmd('empty', 0, { source: 'Тропа', road: 0 }),
  ]) {
    assert.equal(t.command(c), false);
    assert.equal(t.change(team, 'finn', c, a).error, 'invalid');
  }
  for (const bad of [
    { ...wish, hero: 'finn' },
    { ...wish, picks: [1, 1] },
    { ...publish, offer: { ...offer, xp: -1 } },
    { ...publish, offer: { ...offer, items: [item, item] } },
    { ...publish, offer: { ...offer, guide: 'Секрет' } },
    { ...award, shares: [[1, 2, 0.1]] },
  ])
    assert.equal(t.command(bad, true), false);
  const live = t.change(team, 'finn', publish).next;
  assert.ok(t.valid(live));
  assert.equal(live.purse.coins, 0);
  const one = t.change(live, 'asya', wish, a).next;
  assert.equal(t.change(one, 'asya', wish, a).next, one);
  assert.ok(t.change(one, 'asya', wish, b).error);
  const both = t.change(one, 'finn', wish, b).next;
  assert.deepEqual(both.adventure.loot.live.answers.asya.picks, [0]);
  assert.ok(t.change(both, 'finn', { ...award, rev: 2 }).error);
  assert.ok(t.change(both, 'finn', { ...award, shares: [[1, 2, 1]] }).error);
  for (const reason of ['rich', 'recipient', 'xpCeiling']) {
    const full = structuredClone(both);
    if (reason === 'rich') full.purse.coins = 999999;
    if (reason === 'recipient') full.bags.asya.items.push({ ...item, count: 998 });
    if (reason === 'xpCeiling')
      Object.assign(
        full,
        t.change(full, 'asya', {
          type: 'growth',
          op: 'set',
          scope: 'one',
          amount: 999998,
          note: '',
          versions: [0],
        }).next,
      );
    const before = structuredClone(full);
    assert.equal(t.change(full, 'finn', award).error, reason);
    assert.deepEqual(full, before);
  }
  const done = t.change(both, 'finn', award).next;
  assert.ok(t.valid(done));
  assert.ok(t.change(done, 'finn', award).error);
  assert.equal(done.purse.coins, 25);
  assert.equal(done.bags.asya.items.at(-1).count, 2);
  assert.equal(done.bags.finn.items.at(-1).count, 1);
  assert.equal(done.bags.tess.items.length, 1);
  assert.equal(done.growth.asya.xp, 1050);
  assert.equal(done.growth.tess.level, 3);
  assert.equal(done.adventure.loot.live, null);
  const bad = structuredClone(done);
  bad.adventure.loot.log[0].shares[0][1] = 1;
  assert.equal(t.valid(bad), false);
}
const click = (x, s) => x.locator(s).first().click();
const lt = (x, k) => click(x, '.loot [data-loot-' + k + ']');
const enter = (x, prefix = '') => click(x, prefix + '[data-loot-open]');
const leave = (x) => lt(x, 'close');
const close = (x) => click(x, '[data-dismiss]');
const see = (x, t) => expect(x.locator('dialog.loot[open]')).toContainText(t, { timeout: 9500 });
const field = (x, k) => x.locator('.loot [name="' + k + '"]');
const accept = (x) => x.once('dialog', (d) => d.accept());
const privateText = 'Секрет за ширмой у причала';
const reward = 'Спасли лодку';
async function fit(x) {
  assert.ok(
    await x.evaluate(() => {
      const root = document.querySelector('dialog.loot');
      return (
        document.documentElement.scrollWidth <= innerWidth &&
        root.scrollWidth <= root.clientWidth + 1 &&
        [...root.querySelectorAll('button,input,select')].every(
          (n) => !n.offsetHeight || n.offsetHeight >= 44,
        )
      );
    }),
    'Loot panel at ' + x.viewportSize().width,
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
async function draft(x) {
  await lt(x, 'new');
  await expect(x.locator('[data-loot-publish]')).toBeDisabled();
  await field(x, 'source').fill(reward);
  await field(x, 'name-0').fill(item.name);
  await field(x, 'kind-0').selectOption(item.kind);
  await field(x, 'count-0').fill('3');
  await field(x, 'coins').fill('25');
  await field(x, 'xp').fill('302');
  await field(x, 'scope').selectOption('split');
  await see(x, 'Остаток без начисления · 2');
}
async function independent(x, sheet) {
  await x.goto(sheet.href);
  await enter(x);
  await expect(x.locator('[data-loot-draw]')).toHaveCount(0);
  await draft(x);
  await fit(x);
  await leave(x);
  await x.reload();
  await open(x, false);
  await expect(x.locator('[data-export]')).toBeDisabled();
  await close(x);
  await enter(x);
  await expect(field(x, 'name-0')).toHaveValue(item.name);
  await lt(x, 'publish');
  await lt(x, 'give="0-finn"');
  await field(x, 'share-0-asya').fill('2');
  await expect(x.locator('[data-loot-award]')).toBeDisabled();
  await see(x, 'Лишних · 2');
  const key = 'ltw:offline:lighthouse:1:kit-asya';
  await x.evaluate(
    ([k, v]) => localStorage.setItem(k, JSON.stringify({ items: [v], notes: '' })),
    [key, { ...item, count: 998 }],
  );
  await field(x, 'share-0-finn').fill('1');
  await see(x, 'Ася · Сигнальный огонь · У получателя нет места');
  await expect(x.locator('[data-loot-award]')).toBeDisabled();
  await x.evaluate((k) => localStorage.removeItem(k), key);
  await field(x, 'share-0-asya').fill('1');
  await see(x, 'На месте · Сигнальный огонь × 1');
  await field(x, 'share-0-asya').fill('2');
  await fit(x);
  await fail(x, 'sheetGrowth');
  accept(x);
  await lt(x, 'award');
  await see(x, 'Лист не сохранён');
  assert.deepEqual(
    await x.evaluate(() =>
      ['kit-asya', 'kit-finn', 'purse', 'sheetGrowth'].map((k) =>
        localStorage.getItem('ltw:offline:lighthouse:1:' + k),
      ),
    ),
    [null, null, null, null],
  );
  await leave(x);
  await enter(x);
  await expect(field(x, 'share-0-finn')).toHaveValue('1');
  accept(x);
  await lt(x, 'award');
  await see(x, 'Награды выданы');
  await fit(x);
  await leave(x);
  await open(x, false);
  const saved = await download(x);
  assert.equal(saved.version, 20);
  const data = saved.data.extras;
  assert.equal(data.asya.items.at(-1).count, 2);
  assert.equal(data.purse.coins, 25);
  assert.equal(data.sheetGrowth.finn.xp, 1000);
  await load(x, { ...saved, version: 19 }, false);
  const bad = structuredClone(saved);
  bad.data.extras.sheetAdventure.loot.log[0].shares[0][1] = 1;
  await load(x, bad, false);
  await restore(x, saved);
  await enter(x);
  await see(x, 'Награды выданы');
  await expect(x.locator('[data-loot-award]')).toHaveCount(0);
  await lt(x, 'amounts');
  await field(x, 'coins').fill('12');
  await lt(x, 'publish');
  accept(x);
  await lt(x, 'cancel');
  await see(x, 'Раздача отменена');
  accept(x);
  await lt(x, 'empty');
  await see(x, 'Ничего не нашли');
  await lt(x, 'history');
  await see(x, 'Последние раздачи · 3');
  await leave(x);
  await click(x, '[data-phone-kit]');
  await expect(x.locator('[data-coins-link]')).toHaveText('Казна · 25');
}
async function linked(dm, entry) {
  await dm.goto(entry.href);
  const popup = dm.waitForEvent('popup');
  await dm.getByRole('button', { name: 'Лист игрока' }).click();
  const p = await popup;
  await click(dm, '[data-action=desk]');
  await click(dm, '[data-fight]');
  await click(dm, '[data-private-battle]');
  await enter(dm, '[data-roster] ');
  await lt(dm, 'draw');
  await expect(field(dm, 'source')).toHaveValue('После боя');
  await lt(dm, 'discard');
  await leave(dm);
  await close(dm);
  await click(dm, '[data-road-open]');
  await click(dm, '[data-road-draw]');
  await click(dm, '[data-road-publish]');
  await click(dm, '[data-road-end]');
  await click(dm, '[data-road-summary="4"]');
  accept(dm);
  await click(dm, '[data-road-publish]');
  await enter(dm, '.road ');
  await draft(dm);
  await lt(dm, 'publish');
  await enter(p, 'loot-link[mode=active] ');
  await see(p, reward);
  await lt(p, 'wish="0"');
  await see(dm, 'Хотят взять · Ася');
  await lt(dm, 'match');
  await expect(field(dm, 'share-0-asya')).toHaveValue('3');
  accept(dm);
  await lt(dm, 'award');
  await see(p, 'Начисления в книге');
  await expect(field(p, 'place')).toHaveValue('');
  await leave(dm);
  await enter(dm, '.road ');
  await see(dm, 'Награды выданы');
  await expect(dm.locator('[data-loot-new]')).toHaveCount(0);
  await leave(p);
  await expect(p.locator('[data-open-growth]')).toContainText('Опыт 900');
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
            .then((text) => ({ text, tv: x === tv }))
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
  await enter(dm);
  await enter(p);
  await enter(q);
  await field(p, 'place').fill('В лодке');
  await field(q, 'place').fill('На берегу');
  await Promise.all([lt(p, 'ask'), lt(q, 'ask')]);
  await see(dm, 'В лодке');
  await see(dm, 'На берегу');
  await draft(dm);
  await lt(dm, 'add');
  await field(dm, 'name-1').fill(privateText);
  await lt(q, 'retract');
  await see(dm, 'Поиск изменился');
  await expect(dm.locator('[data-loot-publish]')).toBeDisabled();
  await lt(dm, 'sync');
  await field(dm, 'name-1').fill('<b>Подзорная труба</b>');
  await lt(dm, 'publish');
  await see(p, reward);
  await see(q, reward);
  await expect(p.locator('.loot h4 b')).toHaveCount(2);
  await expect(p.locator('[data-loot-award],[data-loot-cancel],[data-loot-new]')).toHaveCount(0);
  await fit(q);
  let lost = false;
  await p.route('**/link', async (route) => {
    if (!lost && route.request().postDataJSON().action === 'trade') {
      await route.fetch();
      lost = true;
    }
    return lost ? route.abort() : route.continue();
  });
  await Promise.all([lt(p, 'wish="1"'), lt(q, 'wish="1"')]);
  await see(p, 'Нет связи');
  await expect(p.locator('[data-loot-pass]')).toBeDisabled();
  await see(dm, 'На всех не хватит');
  await p.unroute('**/link');
  await expect(p.locator('[data-loot-wish="1"]')).toHaveAttribute('aria-pressed', 'true', {
    timeout: 9500,
  });
  await lt(p, 'wish="0"');
  await see(dm, 'Хотят взять · Ася');
  await lt(dm, 'match');
  await expect(field(dm, 'share-0-asya')).toHaveValue('3');
  await expect(field(dm, 'share-1-asya')).toHaveValue('0');
  const z = await device(360, 740);
  await join(z, code);
  await click(z, '[data-hero=tess]');
  await enter(z, 'loot-link[mode=active] ');
  await see(z, reward);
  await lt(z, 'pass');
  await see(dm, 'Тэс пас');
  await expect(field(dm, 'share-0-asya')).toHaveValue('3');
  await field(dm, 'share-0-asya').fill('2');
  await field(dm, 'share-0-finn').fill('1');
  await lt(dm, 'give="1-finn"');
  dm.once('dialog', (d) => d.dismiss());
  await lt(dm, 'award');
  await expect(dm.locator('[data-loot-award]')).toBeEnabled();
  await fail(dm, 'inventory');
  accept(dm);
  await lt(dm, 'award');
  await see(dm, 'не сохранила');
  await expect(p.locator('[data-open-growth]')).toContainText('Опыт 900');
  accept(dm);
  await lt(dm, 'award');
  for (const x of [p, q, z, dm]) await see(x, 'Награды выданы');
  await expect(field(p, 'place')).toHaveValue('');
  await see(p, 'Ася · Сигнальный огонь × 2');
  await fit(q);
  await leave(p);
  await leave(q);
  await leave(z);
  await reloadSynced(p);
  await enter(p);
  await see(p, 'Награды выданы');
  await leave(p);
  for (const [x, n] of [
    [p, 2],
    [q, 1],
    [z, 0],
  ]) {
    await expect(x.locator('[data-open-growth]')).toContainText('Опыт 1000');
    await click(x, '[data-phone-kit]');
    await expect(x.locator('[data-coins-link]')).toHaveText('Казна · 25');
    const row = x.locator('[data-stock]').filter({ hasText: item.name });
    if (n) await expect(row.locator('output')).toHaveText(String(n));
    else await expect(row).toHaveCount(0);
  }
  await leave(dm);
  await close(dm);
  await open(dm, true);
  const saved = await download(dm);
  assert.equal(saved.version, 20);
  const data = saved.data.extras.inventory;
  assert.deepEqual(data.adventure.loot.log[0].shares, [
    [1, 0, 2],
    [1, 0, 0],
  ]);
  assert.equal(data.purse.log.length, 1);
  assert.equal(data.growth.tess.version, 1);
  const other = await device(1280, 800, true);
  await other.goto(entry.href);
  await open(other, true);
  await restore(other, saved);
  await click(other, '[data-action=desk]');
  await enter(other);
  await see(other, 'Награды выданы');
  const captured = (await Promise.all(frames)).filter(Boolean);
  assert.ok(captured.some((f) => f.tv) && captured.some((f) => f.text.includes(reward)));
  assert.ok(
    !captured.some(
      (f) =>
        f.text.includes(privateText) ||
        (f.tv &&
          (f.text.includes(reward) || f.text.includes('"loot"') || f.text.includes('В лодке'))),
    ),
  );
}
export async function checkLoot(browser, entry, player) {
  const { launch } = await import(new URL('lighthouse.mjs', entry).href);
  protocol();
  await withDevices(launch, browser, [privateText], async (devices) => {
    await independent(await devices.device(320, 568, true), player);
    await linked(await devices.device(1200, 800, true), entry);
    await network(devices, entry);
  });
}
