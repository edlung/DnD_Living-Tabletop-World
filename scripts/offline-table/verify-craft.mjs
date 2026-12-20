/* global document, innerWidth -- isolated browser profiles */
import assert from 'node:assert/strict';
import { expect } from '@playwright/test';
import { reloadSynced, withDevices } from './verify-devices.mjs';
import { open, load, download } from './verify-backup.mjs';
const cmd = (op, data) => ({ type: 'craft', op, ...data });
const kit = cmd('kit', { index: 0 });
const ticket = (n) => n.toString(16).padStart(32, '0');
function protocol() {
  const t = globalThis.TradeRules,
    r = globalThis.CraftRules;
  const s = t.fresh(Object.fromEntries(t.seats.map((k) => [k, { keepsake: 'Личная вещь ' + k }])));
  assert.equal(t.command(kit, true), true);
  assert.equal(t.command(kit), false);
  assert.equal(t.change(s, 'asya', kit, ticket(1)).error, 'invalid');
  const a = t.change(s, 'finn', kit).next;
  assert.ok(t.valid(a));
  assert.ok(t.change(a, 'asya', kit).error);
  const use = (id, qty = 1, version = 0) => cmd('use', { id, qty, version, terms: 1 });
  const request = cmd('plan', { id: 4, terms: 1, qty: 2, prior: 0 });
  const b = t.change(a, 'asya', request, ticket(2)).next;
  assert.equal(t.view(b, 'asya').craft.plans[0].qty, 2);
  assert.equal(t.view(b, 'finn').craft.plans.length, 0);
  assert.equal(r.visible(b.craft).plans.length, 0);
  assert.ok(!JSON.stringify(t.view(b, 'finn')).includes('Личная вещь asya'));
  assert.equal(t.change(b, 'asya', use(4), ticket(3)).error, 'craftShort');
  for (const c of [
    { ...use(1), by: 'finn' },
    { ...use(1), out: {} },
    { ...use(1), need: [] },
    use(1, 1.5),
    use(0),
    use(1, 1000),
    use(1, 0),
  ])
    assert.equal(t.command(c), false);
  const c = t.change(b, 'asya', use(1, 4), ticket(3)).next;
  assert.equal(c.bags.asya.items[1].count, 4);
  assert.equal(c.craft.cards[0].out.count, 4);
  assert.equal(t.change(c, 'asya', use(1, 4), ticket(3)).next, c);
  assert.equal(t.change(c, 'asya', use(1, 4), ticket(4)).error, 'conflict');
  assert.equal(t.change(c, 'finn', use(1, 5), ticket(4)).error, 'craftEmpty');
  const d = t.change(c, 'asya', use(2, 3, c.seq), ticket(4)).next;
  const e = t.change(d, 'asya', use(4, 2, d.seq), ticket(5)).next;
  assert.equal(e.craft.plans.length, 0);
  assert.deepEqual(
    e.bags.asya.items.slice(1).map((x) => [x.name, x.count]),
    [
      ['Лён', 1],
      ['Фонарь', 2],
    ],
  );
  assert.deepEqual(
    e.craft.log[0].need.map((x) => x.count),
    [4, 2],
  );
  assert.equal(t.change(e, 'asya', use(5, 1, e.seq), ticket(6)).error, 'craftShort');
  const f = t.change(e, 'asya', use(3, 1, e.seq), ticket(6)).next;
  const g = t.change(f, 'asya', use(5, 1, f.seq), ticket(7)).next;
  assert.deepEqual(
    g.bags.asya.items.slice(1).map((x) => [x.name, x.count]),
    [
      ['Фонарь', 1],
      ['Штормовой фонарь', 1],
    ],
  );
  assert.equal(g.craft.log[0].need[0].name, 'Фонарь');
  assert.deepEqual(g.purse, s.purse);
  const bad = structuredClone(g);
  bad.craft.log[0].need[0].count++;
  assert.equal(t.valid(bad), false);
  const toggle = cmd('toggle', { id: 4, rev: 1 });
  assert.equal(t.command(toggle), false);
  const h = t.change(g, 'finn', toggle).next;
  assert.equal(t.change(h, 'asya', use(4, 1, g.seq), ticket(8)).error, 'craftClosed');
  const opened = t.change(h, 'finn', { ...toggle, rev: h.craft.seq }).next;
  assert.equal(t.change(opened, 'asya', use(4, 1, g.seq), ticket(9)).error, 'craftChanged');
  const input = {
    mode: 'make',
    place: '',
    open: true,
    out: { name: 'Лампа', kind: 'item', count: 1 },
    need: [{ name: 'Медь', kind: 'supply', count: 1 }],
  };
  const save = (card) => cmd('save', { id: 0, rev: 0, card });
  assert.equal(t.command(save(input), true), true);
  assert.equal(t.command(save(input)), false);
  for (const card of [
    { ...input, need: [] },
    { ...input, need: [input.out] },
    { ...input, need: [...input.need, ...input.need] },
    { ...input, out: { ...input.out, kind: 'ability' } },
    { ...input, mode: 'upgrade' },
  ])
    assert.equal(t.command(save(card), true), false);
}
const click = (x, s) => x.locator(s).first().click();
const m = (x, k) => click(x, '.craft [data-craft-' + k + ']');
const enter = (x, prefix = '') => click(x, prefix + '[data-craft-open]');
const leave = (x) => m(x, 'close');
const close = (x) => click(x, '[data-dismiss]');
const see = (x, t) => expect(x.locator('dialog.craft[open]')).toContainText(t, { timeout: 9500 });
const field = (x, k) => x.locator('.craft [name="' + k + '"]');
const accept = (x) => x.once('dialog', (d) => d.accept());
async function fit(x) {
  assert.ok(
    await x.evaluate(() => {
      const root = document.querySelector('dialog.craft');
      return (
        document.documentElement.scrollWidth <= innerWidth &&
        root.scrollWidth <= root.clientWidth + 1 &&
        [...root.querySelectorAll('button,input,select')].every(
          (n) => !n.offsetHeight || n.offsetHeight >= 44,
        )
      );
    }),
    'Craft panel at ' + x.viewportSize().width,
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

const control = (x, k) => x.locator('.craft [data-craft-' + k + ']');

const draftName = 'Черновик медника у башни';
const base = 'Фонарь',
  upgraded = 'Штормовой фонарь';
const detail = (x, i) => m(x, 'detail="' + i + '"');
const tab = (x, k) => m(x, 'tab="' + k + '"');
const save = async (x, quick = false) => {
  accept(x);
  await m(x, quick ? 'quick' : 'save');
  await see(x, 'Запись опубликована');
};
const populate = async (x, solo = false) => {
  await m(x, 'new');
  if (!solo) accept(x);
  await m(x, 'kit="0"');
  await see(x, 'Набор добавлен');
};
const use = async (x, text) => {
  await m(x, 'confirm');
  await see(x, text);
};
const collect = async (x, i, label) => {
  await m(x, 'follow="' + i + '"');
  await use(x, 'Собрано · ' + label);
};
async function independent(x, sheet) {
  await x.goto(sheet.href);
  await enter(x);
  await populate(x, true);
  await m(x, 'new');
  await m(x, 'create="upgrade"');
  await field(x, 'name-out').fill('Походная лампа');
  await control(x, 'copy="0"').selectOption('3');
  await control(x, 'copy="1"').selectOption('0');
  await m(x, 'add');
  await control(x, 'copy="2"').selectOption('0');
  await expect(control(x, 'save')).toBeDisabled();
  await fit(x);
  await leave(x);
  await x.reload();
  await open(x, false);
  await expect(x.locator('[data-export]')).toBeDisabled();
  await close(x);
  await enter(x);
  await expect(field(x, 'name-out')).toHaveValue('Походная лампа');
  await m(x, 'erase="2"');
  await m(x, 'save');
  await see(x, 'Запись сохранена');
  await detail(x, 7);
  await see(x, 'Основа · Предмет');
  await m(x, 'plan');
  await see(x, 'В плане · Походная лампа');
  await detail(x, 7);
  await m(x, 'follow="4"');
  await see(x, 'Не хватает 2');
  await collect(x, 1, 'Медь × 2');
  await collect(x, 2, 'Лён × 1');
  await fail(x, 'kit-asya');
  await use(x, 'Лист не сохранён');
  const before = await x.evaluate(() => {
    const read = (k) => JSON.parse(localStorage.getItem('ltw:offline:lighthouse:1:' + k));
    return [read('sheetCraft').log.length, read('kit-asya').items.map((v) => v.count)];
  });
  assert.deepEqual(before, [2, [1, 2, 1]]);
  await use(x, 'Создано · Фонарь');
  await see(x, 'Походная лампа');
  await collect(x, 1, 'Медь × 1');
  await fit(x);
  await leave(x);
  await open(x, false);
  const copy = await download(x);
  assert.equal(copy.version, 22);
  const { sheetCraft, asya } = copy.data.extras;
  assert.equal(sheetCraft.plans[0].id, 7);
  assert.equal(asya.items[1].name, base);
  await load(x, { ...copy, version: 21 }, false);
  const bad = structuredClone(copy);
  bad.data.extras.sheetCraft.log[0].out.count = 23;
  await load(x, bad, false);
  await restore(x, copy);
  await enter(x);
  await detail(x, 7);
  await use(x, 'Улучшено · Походная лампа');
  await m(x, 'log');
  await see(x, 'Расход · Фонарь × 1, Медь × 1');
  await leave(x);
  await click(x, '[data-phone-kit]');
  await expect(x.locator('[data-items]')).toContainText('Походная лампа');
  await expect(x.locator('[data-items]')).not.toContainText(base);
}
async function linked(dm, entry) {
  await dm.goto(entry.href);
  const popup = dm.waitForEvent('popup');
  await dm.getByRole('button', { name: 'Лист игрока' }).click();
  const p = await popup;
  await click(dm, '[data-action=desk]');
  await enter(dm);
  await populate(dm);
  await enter(p);
  await see(p, 'войдите по коду');
  await detail(p, 1);
  await expect(control(p, 'confirm')).toHaveCount(0);
  await detail(dm, 1);
  await m(dm, 'plus');
  await use(dm, 'Собрано · Медь × 2');
  await see(p, 'Осталось 6');
  await m(p, 'return');
  await m(p, 'log');
  await see(p, 'Собрано · Медь × 2');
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
  await enter(dm, '.cargo ');
  await click(p, '[data-phone-kit]');
  await enter(p, '.cargo ');
  await enter(q);
  await see(p, 'Сбор и ремесло');
  await expect(control(p, 'new')).toHaveCount(0);
  await populate(dm);
  await expect(control(dm, 'hero')).toHaveValue('asya');
  for (const x of [p, q]) {
    await see(x, 'Старый причал');
    await fit(x);
    await expect(control(x, 'change')).toHaveCount(0);
  }
  await tab(p, 'make');
  await detail(p, 4);
  await m(p, 'plus');
  await expect(control(p, 'confirm')).toBeDisabled();
  await m(p, 'plan');
  await see(dm, 'В плане · Фонарь × 2');
  await expect(q.locator('dialog.craft')).not.toContainText('В плане');
  await detail(p, 4);
  await collect(p, 1, 'Медь × 4');
  await collect(p, 2, 'Лён × 2');
  await see(p, 'В рюкзаке · 4 → 0');
  await fit(p);
  await fail(dm, 'inventory');
  await use(p, 'Книга не сохранила');
  await use(p, 'Создано · Фонарь × 2');
  await tab(p, 'upgrade');
  await detail(p, 5);
  await collect(p, 2, 'Лён × 1');
  await collect(p, 3, 'Морское стекло × 1');
  await see(p, 'В рюкзаке · 2 → 1');
  await use(p, 'Улучшено · Штормовой фонарь × 1');
  await leave(p);
  const items = p.locator('[data-items]');
  await expect(items).toContainText(upgraded);
  await expect(items).toContainText(base);
  await close(p);
  await reloadSynced(p);
  await enter(p);
  await m(p, 'log');
  await see(p, 'Улучшено · Штормовой фонарь × 1');
  await m(p, 'log');
  await see(q, 'Осталось · 4');
  await m(dm, 'change="1"');
  await field(dm, 'place').fill(draftName);
  await field(dm, 'count-out').fill('6');
  for (const x of [p, q]) {
    await detail(x, 1);
    await m(x, 'max');
    await expect(control(x, 'qty')).toHaveValue('4');
  }
  await Promise.all([m(p, 'confirm'), m(q, 'confirm')]);
  await Promise.all([p, q].map((x) => see(x, /Собрано · Медь|осталось меньше материала/)));
  const [winner, loser] = (await control(p, 'back').count()) ? [q, p] : [p, q];
  await see(winner, 'Собрано · Медь × 4');
  await expect(control(loser, 'confirm')).toBeDisabled();
  await m(loser, 'back');
  await m(loser, 'available');
  await expect(control(loser, 'detail="1"')).toHaveCount(0);
  await m(loser, 'available');
  await detail(loser, 1);
  await see(dm, 'Учесть новый остаток');
  await expect(control(dm, 'save')).toBeDisabled();
  await m(dm, 'sync');
  await expect(field(dm, 'count-out')).toHaveValue('2');
  await field(dm, 'place').fill('Дальняя пристань');
  await save(dm, true);
  await see(loser, 'Условия изменились');
  await expect(control(loser, 'confirm')).toHaveCount(0);
  await m(loser, 'recheck');
  await see(loser, 'Осталось 2');
  await m(loser, 'back');
  await tab(dm, 'make');
  await tab(winner, 'make');
  await detail(winner, 4);
  await detail(dm, 4);
  await m(dm, 'toggle');
  await see(winner, 'приостановлены');
  await m(winner, 'return');
  await m(dm, 'back');
  for (const x of [dm, p, q]) {
    await m(x, 'log');
    await see(x, 'Журнал работ · 7');
    await see(x, 'Расход · Фонарь × 1, Лён × 1, Морское стекло × 1');
    await fit(x);
    await leave(x);
  }
  await close(dm);
  await open(dm, true);
  const saved = await download(dm);
  assert.equal(saved.version, 22);
  const data = saved.data.extras.inventory;
  assert.equal(data.craft.cards[0].out.count, 2);
  assert.equal(data.craft.plans.length, 0);
  assert.equal(data.craft.log.length, 7);
  assert.equal(data.purse.coins, 0);
  assert.equal(data.bags.asya.items.find((v) => v.name === base).count, 1);
  assert.equal(data.bags.asya.items.find((v) => v.name === upgraded).count, 1);
  const other = await device(1280, 800, true);
  await other.goto(entry.href);
  await open(other, true);
  await load(other, { ...saved, version: 21 }, false);
  await restore(other, saved);
  await click(other, '[data-action=desk]');
  await enter(other);
  await see(other, 'Дальняя пристань');
  const captured = (await Promise.all(frames)).filter(Boolean);
  assert.ok(
    captured.some((v) => v.tv) && captured.some((v) => v.other && v.text.includes(upgraded)),
  );
  assert.ok(
    !captured.some(
      (v) =>
        v.text.includes(draftName) ||
        (v.tv &&
          (v.text.includes('"craft"') ||
            v.text.includes('Дальняя пристань') ||
            v.text.includes(upgraded))) ||
        (v.other && v.text.includes('"plans":[{"by":"asya"')),
    ),
  );
}
export async function checkCraft(browser, entry, player) {
  const { launch } = await import(new URL('lighthouse.mjs', entry).href);
  protocol();
  await withDevices(launch, browser, [draftName], async (devices) => {
    await independent(await devices.device(320, 568, true), player);
    await linked(await devices.device(1200, 800, true), entry);
    await network(devices, entry);
  });
}
