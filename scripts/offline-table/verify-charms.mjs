/* global window */
import assert from 'node:assert/strict';
import { expect } from '@playwright/test';
import { withDevices, connectBattle, openField, reloadSynced } from './verify-devices.mjs';
import { open, download, load } from './verify-backup.mjs';

const mark = {
  key: 'charm',
  name: 'Щит гавани',
  to: 0,
  kind: 'ward',
  span: 10,
  price: 'spellMain',
  circle: 1,
  focus: true,
  replace: false,
};
const order = (choice, token = 'a'.repeat(32)) => ({ type: 'act', op: 'tactic', choice, token });
export function protocol() {
  const R = globalThis.CharmRules;
  assert.ok(R, 'Need timed spell effects and personal modifiers');
  const accepts = (c) => globalThis.TradeRules.command(order(c));
  assert.ok(accepts(mark));
  assert.ok(accepts({ key: 'charmEnd', n: 2 }));
  assert.ok(accepts({ key: 'charmCancel' }));
  for (const extra of [
    { span: 0 },
    { span: 601 },
    { span: 1.5 },
    { to: 5 },
    { circle: 0 },
    { focus: 1 },
    { name: '' },
    { kind: 'constructor' },
    { bonus: 50 },
    { show: true },
    { approved: true },
    { price: 'free' },
    { key: 'charmAccept' },
    { key: 'charmShow' },
    { key: 'charmEnd' },
    { name: 'Лечащее слово' },
  ])
    assert.ok(!accepts({ ...mark, ...extra }));
  assert.equal(R.mods([mark, mark]).ac, 2);
  assert.equal(R.mods([mark, { ...mark, kind: 'aim' }]).hit, 2);
  assert.equal(R.mods([{ kind: 'hex' }, { kind: 'guard' }]).save, 0);
  assert.equal(R.impact({ kind: 'slow', span: 2 }), true);
  assert.equal(R.impact({ kind: 'slow', span: 2, to: 4 }), false);
}

const click = (x, s) => x.locator(s).first().click();
const act = (x, k) => click(x, '[data-act-' + k + ']');
const fx = (x, k) => x.locator('[data-charm-' + k + ']');
const tap = async (x, k) => {
  const node = fx(x, k).first();
  await expect(node).toBeEnabled();
  if (x.viewportSize().width <= 400) await node.tap();
  else await node.click();
};
const set = (x, k, v) => fx(x, k).selectOption(String(v));
const seen = (x, k, t) => expect(fx(x, k)).toContainText(t, { timeout: 9000 });
const bar = (x, t) => expect(x.locator('[data-act-seat]')).toContainText(t, { timeout: 9000 });
const read = (dm) => dm.evaluate(() => window.BookInventory.state());
const packets = (dm) => dm.evaluate(() => window.ActionBook.packet());
const turn = async (dm, n = 1) => {
  for (let i = 0; i < n; i++) await click(dm, '[data-turn]');
};
const start = async (dm, p) => {
  await click(dm, '[data-project]');
  await turn(dm, 2);
  await bar(p, 'Ваш ход');
};
const fit = async (x) => {
  const dims = await x.locator('.act-menu').evaluate((d) => ({
    overflow: d.scrollWidth - d.clientWidth,
    small: [...d.querySelectorAll('.charms :is(button,summary,select,input:not([type=checkbox]))')]
      .filter((n) => n.offsetHeight && n.offsetHeight < 44)
      .map((n) => n.outerHTML.slice(0, 72)),
  }));
  assert.ok(dims.overflow <= 1, JSON.stringify(dims));
  assert.deepEqual(dims.small, []);
};
const fill = async (x, c) => {
  if (!(await fx(x, 'add').isVisible())) await tap(x, 'title');
  await tap(x, 'add');
  await set(x, 'to', c.to);
  await fx(x, 'name').fill(c.name);
  await set(x, 'kind', c.kind);
  await set(x, 'price', c.price);
  await fx(x, 'span').fill(String(c.span));
  if (c.focus) await fx(x, 'focus').check();
};
const note = (name, kind, to = 0, span = 10) => ({
  ...mark,
  name,
  kind,
  to,
  span,
  price: 'mark',
  circle: 0,
  focus: false,
});
const add = async (dm, c) => {
  await fill(dm, c);
  await tap(dm, 'apply');
  await seen(dm, 'list', c.name);
  await expect(fx(dm, 'form')).toBeHidden();
};
const request = (dm, by, c, ticket = 'e'.repeat(32)) =>
  dm.evaluate(({ by, c, ticket }) => window.BookInventory.commit(by, c, ticket), { by, c, ticket });
const life = (dm, op) =>
  dm.evaluate(async (op) => {
    const version = window.BookLife.current('asya').version;
    const err = await window.BookInventory.commit('asya', {
      type: 'life',
      op,
      version,
      ...(op === 'damage' ? { amount: 1 } : {}),
    });
    window.TableLAN.refresh();
    return err;
  }, op);
const ac = (x, value) =>
  expect(x.locator('[data-sheet-ac]')).toHaveText(String(value), { timeout: 9000 });

async function synchronized({ dm, p, q, tv }) {
  await start(dm, p);
  const before = await packets(dm);
  assert.equal(await request(dm, 'finn', order(mark, before.finn.token)), 'charmTarget');
  assert.equal(
    await request(dm, 'finn', order(note('Чужое', 'aim', 1), before.finn.token)),
    'charmTarget',
  );
  assert.equal(
    await request(dm, 'asya', order({ ...mark, key: 'charmShow' }, before.asya.token)),
    'invalid',
  );
  await act(p, 'seat');
  await fill(p, { ...mark, span: 0 });
  await expect(fx(p, 'apply')).toBeDisabled();
  await fx(p, 'span').fill('2');
  await fit(p);
  await tap(p, 'apply');
  await seen(p, 'notice', 'Предложение у мастера');
  await expect(dm.locator('[data-act-desk]')).toContainText('Предложения об эффектах');
  await ac(q, 11);
  const prior = await read(dm);
  assert.equal(prior.powers, undefined);
  assert.equal(prior.charms, undefined);
  assert.ok(!JSON.stringify((await packets(dm)).finn).includes(mark.name));
  await act(dm, 'desk');
  await seen(dm, 'request', 'Защита +2');
  await fit(dm);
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
  await tap(dm, 'accept');
  await expect(dm.locator('[data-act-alert]')).toContainText('не сохранила');
  assert.deepEqual(await read(dm), prior);
  assert.equal(await dm.evaluate(() => window.ActionLedger.snapshot()), null);
  await tap(dm, 'accept');
  await seen(dm, 'list', '2 р.');
  await seen(p, 'list', mark.name);
  await bar(q, 'Защита +2');
  await ac(q, 13);
  await expect(dm.locator('[data-combatant="0"] [data-hero-ac]')).toHaveText('13');
  const cast = await read(dm);
  assert.equal(cast.powers.asya.rows[1].left, 3);
  assert.equal((await packets(dm)).asya.budget.main, 0);
  assert.equal(
    await request(dm, 'asya', order(mark, before.asya.token), prior.bags.asya.last),
    null,
  );
  assert.equal(await request(dm, 'asya', order(mark, before.asya.token)), 'actStale');
  assert.deepEqual(await read(dm), cast);
  const clock = tv.locator('[data-charm-clock]');
  await expect(clock).toHaveCount(0);
  await tap(dm, 'tv');
  await expect(clock).toContainText('2 р.');
  await expect(tv.locator('body')).not.toContainText(/Щит гавани|Защита|Концентрация/);
  await act(dm, 'close');
  await reloadSynced(q);
  await ac(q, 13);
  await act(q, 'seat');
  await seen(q, 'list', 'Ася');
  await fit(q);
  await turn(dm, 5);
  await seen(q, 'list', '1 р.');
  await expect(clock).toContainText('1 р.');
  await click(dm, '[data-previous-turn]');
  await turn(dm);
  assert.equal((await read(dm)).charms.rows[0].left, 1);
  await dm.evaluate(() => {
    window.StrikeView.random = () => 1;
  });
  assert.equal(await life(dm, 'damage'), null);
  await seen(q, 'log', 'Концентрация потеряна');
  await ac(q, 11);
  await expect(clock).toHaveCount(0);
  assert.equal(await life(dm, 'undo'), null);
  await ac(q, 13);
  await expect(clock).toContainText('1 р.');
  await turn(dm, 5);
  await seen(q, 'log', 'Срок истёк');
  await ac(q, 11);
  await expect(clock).toHaveCount(0);
  assert.equal((await read(dm)).powers.asya.magic.focus, null);
  await expect(dm.locator('[data-combatant="0"] [data-hero-ac]')).toHaveText('11');
}

async function removal({ dm, p, q }) {
  await start(dm, p);
  await act(dm, 'desk');
  await add(dm, mark);
  await bar(q, mark.name);
  await act(q, 'seat');
  await tap(q, 'remove');
  await tap(q, 'keep');
  await expect(fx(q, 'end')).toHaveCount(0);
  await tap(q, 'remove');
  await tap(q, 'end');
  await seen(q, 'request', 'Снять');
  await ac(q, 13);
  await click(dm, '[data-check-ready="0"]');
  await seen(dm, 'request', 'Концентрация закончится');
  await tap(dm, 'cancel');
  await seen(q, 'notice', 'отклонил');
  await ac(q, 13);
  await tap(q, 'remove');
  await tap(q, 'end');
  await seen(dm, 'request', 'Снять');
  await tap(dm, 'accept');
  await seen(q, 'log', 'Снято');
  await ac(q, 11);
  const d = await read(dm);
  assert.equal(d.powers.asya.magic.focus, null);
  assert.equal(d.powers.asya.rows[1].left, 3);
  await fill(q, note('Цепи', 'root'));
  await expect(fx(q, 'to').locator('option')).toHaveCount(1);
  await tap(q, 'apply');
  await seen(dm, 'request', 'Скорость 0');
  await tap(q, 'cancel');
  await seen(dm, 'notice', 'отозвано');
  await add(dm, note('Рассвет', 'aim'));
  await add(dm, note('Ветер', 'aim'));
  await add(dm, note('Искра', 'power'));
  await add(dm, note('Туман', 'slow'));
  await add(dm, note('Туман', 'root'));
  await add(dm, note('Тайная печать', 'frail', 3));
  await seen(q, 'list', 'Скорость 0');
  const offer = await packets(dm);
  assert.equal(offer.finn.tactics.speed, 0);
  assert.equal(offer.finn.charms.rows.length, 4);
  assert.equal(offer.finn.charms.mods.hit, 2);
  assert.ok(!JSON.stringify(offer).includes('Тайная печать'));
  const stats = await q.evaluate(() => {
    const h = window.GrowthStats.current('finn'),
      base = window.GrowthStats.loadout('finn', window.GearRules.row(null, 'finn'));
    return [
      h.weapons[0].attack - base.weapons[0].attack,
      h.weapons[0].damage.bonus - base.weapons[0].damage.bonus,
    ];
  });
  assert.deepEqual(stats, [2, 2]);
  await act(dm, 'close');
  await turn(dm);
  const scene = await dm.evaluate(() => window.StrikeBook.scene());
  assert.equal(scene.targets.find((t) => t.index === 0).ac, 11);
}

async function area({ dm, p, q, tv, device }, entry) {
  await click(dm, '[data-piece="3"]');
  await dm.locator('.move-square').nth(42).click();
  await click(dm, '[data-confirm-move]');
  await start(dm, p);
  await act(dm, 'desk');
  await add(dm, note('Оберег', 'guard', 0, 5));
  await act(dm, 'close');
  const z = (x, k) => x.locator('[data-area-' + k + ']');
  await act(p, 'seat');
  await z(p, 'open').click();
  await z(p, 'at').selectOption('43');
  await z(p, 'setup').locator('summary').click();
  await z(p, 'name').fill('Сети');
  await z(p, 'count').selectOption('0');
  await z(p, 'impact').selectOption('root');
  await z(p, 'rounds').selectOption('10');
  await expect(z(p, 'span')).toBeHidden();
  await z(p, 'setup').locator('summary').click();
  await z(p, 'risk').locator('input').check();
  await z(p, 'cast').click();
  await expect(z(p, 'wait')).toContainText('ждёт');
  await act(dm, 'desk');
  await expect(z(dm, 'preview')).toContainText('Скорость 0 · 10 р.');
  await z(dm, 'risk').locator('input').check();
  await dm.evaluate(() => {
    const dice = [10, 1, 20, 4];
    window.StrikeView.random = () => dice.shift();
  });
  await z(dm, 'cast').click();
  await expect(z(dm, 'summary')).toContainText('10 +1 +2 (эффект) = 13');
  await seen(dm, 'list', 'Тэс');
  await seen(p, 'list', 'Смотритель');
  await act(q, 'seat');
  await expect(z(q, 'summary')).toContainText('Успех');
  await expect(fx(q, 'list')).not.toContainText('Сети');
  await expect(tv.locator('[data-charm-clock]')).toHaveCount(0);
  const held = (await read(dm)).charms.rows;
  assert.deepEqual(
    held.filter((t) => t.focus).map((t) => t.to),
    ['dock-keeper-a', 'tess'],
  );
  await act(dm, 'close');
  await click(dm, '[data-dismiss]');
  await open(dm, true);
  const copy = await download(dm);
  assert.equal(copy.version, 34);
  const x = await device(320, 568, true);
  await x.goto(entry.href);
  await open(x, true);
  for (const change of [
    (t) => t[0].left--,
    (t) => (t[0].n = t[1].n),
    (t) => (t[1].to = 'unknown'),
    (t) => (t[1].name = 'Подмена'),
    (t) => (t[0].kind = '__proto__'),
    (t) => (t[0].shown = 1),
    (t) => (t[0].amount = 99),
  ]) {
    const broken = structuredClone(copy);
    change(broken.data.extras.inventory.charms.rows);
    await load(x, broken, false);
  }
  await load(x, { ...copy, version: 33 }, false);
  await load(x, copy, true);
  await Promise.all([x.waitForEvent('load'), click(x, '[data-restore]')]);
  await openField(x);
  await act(x, 'desk');
  await seen(x, 'list', 'Сети');
  await fit(x);
  await expect(fx(x, 'tv')).toHaveCount(0);
  await tap(x, 'remove="3"');
  await tap(x, 'end="3"');
  await seen(x, 'log', 'Снято');
  assert.equal((await read(x)).powers.asya.magic.focus.left, 10);
  await tap(x, 'remove="2"');
  await tap(x, 'end="2"');
  await expect(fx(x, 'list')).not.toContainText('Сети');
  assert.equal((await read(x)).powers.asya.magic.focus, null);
  assert.equal(
    await request(x, 'asya', { type: 'calendar', op: 'set', rev: 0, at: 1090 }, ''),
    null,
  );
  await seen(x, 'log', 'Срок истёк');
  assert.equal((await read(x)).charms.rows.length, 0);
}

async function link({ dm, p, q }) {
  await start(dm, p);
  await act(dm, 'desk');
  const spell = (k) => dm.locator('[data-spell-' + k + ']');
  await spell('pick').selectOption('spellMain');
  await spell('name').fill('Страж <ветра>');
  await spell('time').selectOption('10');
  await spell('cast').click();
  await expect(spell('link')).toBeVisible();
  await spell('link').click();
  await expect(fx(dm, 'span')).toBeDisabled();
  await set(dm, 'to', 0);
  await tap(dm, 'apply');
  await seen(dm, 'list', 'Страж <ветра>');
  await ac(q, 13);
  assert.equal((await read(dm)).powers.asya.rows[1].left, 3);
  await act(dm, 'close');
  await turn(dm, 5);
  await act(dm, 'desk');
  await fill(dm, { ...mark, name: 'Новая защита' });
  await expect(fx(dm, 'apply')).toBeDisabled();
  await fx(dm, 'replace').check();
  await tap(dm, 'apply');
  await seen(dm, 'list', 'Новая защита');
  await seen(dm, 'log', 'Концентрация завершена');
  assert.equal((await read(dm)).powers.asya.rows[1].left, 2);
  await act(dm, 'close');
  await act(p, 'seat');
  await seen(p, 'list', 'Новая защита');
  await tap(p, 'remove');
  let offline = false;
  await p.route('**/link', async (route) => {
    if (!offline && route.request().postData()?.includes('charmEnd')) {
      await route.fetch();
      offline = true;
    }
    return offline ? route.abort() : route.continue();
  });
  await tap(p, 'end');
  await expect(p.locator('[data-act-offline]')).toBeVisible({ timeout: 12000 });
  await ac(q, 13);
  await p.unroute('**/link');
  await seen(p, 'request', 'Снять');
  await turn(dm);
  await expect(fx(p, 'request')).toBeHidden({ timeout: 9000 });
  assert.equal((await packets(dm)).asya.charms.ask, null);
  assert.equal((await read(dm)).charms.rows.length, 1);
}
async function weapon({ dm, q }) {
  await click(dm, '[data-piece="3"]');
  await dm.locator('.move-square').nth(22).click();
  await click(dm, '[data-confirm-move]');
  await click(dm, '[data-project]');
  await act(dm, 'desk');
  await add(dm, note('Панцирь', 'ward', 3));
  await add(dm, note('Прицел', 'aim'));
  await add(dm, note('Сила', 'power'));
  await bar(q, 'Урон оружия +2');
  await act(dm, 'close');
  await click(dm, '[data-strike-open]');
  await expect(dm.locator('dialog.strike')).toContainText('Против защиты 13');
  await click(dm, '.strike [data-strike-settings] summary');
  await dm.locator('.strike [name=first]').fill('5');
  await click(dm, '[data-strike-roll]');
  await expect(dm.locator('dialog.strike')).toContainText('Промах');
  const record = await dm.evaluate(() => window.StrikeJournal.read()[0]);
  assert.equal(record.charmAC, 2);
  assert.equal(record.roll.ac, 13);
  assert.deepEqual(record.roll.profile, { count: 1, sides: 8, hit: 7, bonus: 5 });
}
export async function checkCharms(browser, entry) {
  const { launch } = await import(new URL('lighthouse.mjs', entry).href);
  protocol();
  for (const run of [weapon, link, area, synchronized, removal]) {
    await withDevices(launch, browser, [], async (d) => {
      await connectBattle(d);
      await run(d, entry);
    });
  }
}
