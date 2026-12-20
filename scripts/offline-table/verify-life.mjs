/* global document, innerWidth -- independent book and phone profiles */
import assert from 'node:assert/strict';
import { expect } from '@playwright/test';
import { withDevices } from './verify-devices.mjs';
import { open, download, load } from './verify-backup.mjs';

const click = (p, s) => p.locator(s).first().click();
const close = (p) => click(p, '[data-dismiss]');
const edit = (p) => click(p, '[data-adjust-hp]');
const submit = (p) => click(p, '.adjust-hp [type=submit]');
const hero = (p, id) => click(p, '[data-hero=' + id + ']');
const count = (p, hp, max = 24) =>
  expect(p.locator('#hero-hp')).toHaveText(hp + ' / ' + max, { timeout: 10000 });
async function prepare(p, mode, amount) {
  await click(p, '[name=direction][value="' + mode + '"]');
  await p.fill('.adjust-hp [name=amount]', String(amount));
}
async function apply(p, mode, amount) {
  await prepare(p, mode, amount);
  await submit(p);
  await expect(p.locator('.adjust-hp')).toHaveCount(0, { timeout: 9000 });
}
const secret = 'Секретный текст мастера';
const mark = 'Светлячки <зов>';
async function connected({ dm, p, q, tv, device, table }, entry) {
  const b = (s) => click(dm, s),
    D = (s) => dm.locator(s);
  await dm.goto(table.book);
  await b('[data-action=desk]');
  await b('[data-devices]');
  await b('[data-sharing]');
  const code = await D('[data-code=player]').innerText(),
    screen = await D('[data-code=tv]').innerText();
  const join = async (x, c = code) => {
    await x.goto(table.guest + '#' + c);
    await x.waitForURL('**/*.html');
  };
  await Promise.all([join(p), join(q), join(tv, screen)]);
  await hero(p, 'asya');
  await hero(q, 'finn');
  await b('[data-lan-back]');
  await edit(p);
  await p.fill('.adjust-hp [name=amount]', '7');
  await submit(p);
  await count(p, 17);
  await expect(D('[data-live-hero=asya]')).toContainText('17 / 24');
  await click(p, '#choose-hero');
  await click(p, '[data-exit]');
  const other = await device(390, 844);
  await join(other);
  await hero(other, 'asya');
  await count(other, 17);
  await b('[data-live-hero=asya]');
  await apply(dm, '1', 3);
  await count(other, 20);
  await close(dm);
  await b('[data-action=cast]');
  await b('[data-kind=battle]');
  await b('[data-private-battle]');
  await b('[data-remote-hp=asya]');
  await apply(dm, 'temp', 5);
  await expect(other.locator('[data-life-temp]')).toContainText('5');
  await edit(other);
  await apply(other, '-1', 8);
  await count(other, 17);
  await expect(D('[data-remote-hp=asya]')).toHaveText('17 / 24');

  const tags = D('[data-life-key=asya] [data-life-tags]').first();
  await click(other, '.life-links [data-life-link=states]');
  await other.fill('[data-condition-form] input', mark);
  await click(other, '[data-condition-form] button');
  await expect(tags).toContainText(mark);
  await expect(other.locator('[data-remove-state]')).toHaveCount(1);
  await b('[data-remote-hp=asya]');
  await click(dm, '[data-life-tab=states]');
  await b('[data-add-state="Испуг"]');
  await expect(other.locator('[data-current-states]')).toContainText('Испуг');
  await expect(other.locator('[data-life-renew]')).toBeVisible();
  await click(other, '[data-life-renew]');
  await click(other, '[data-remove-state="Испуг"]');
  await expect(tags).not.toContainText('Испуг');
  await expect(tags).toContainText(mark);
  await b('[data-cancel-health]');
  await close(other);
  await click(other, '[data-undo-hp]');
  await expect(tags).toContainText('Испуг');
  await expect(tv.locator('body')).not.toContainText(mark);
  await expect(q.locator('body')).not.toContainText(mark);
  // A pending phone preview cannot overwrite newer damage from the combat row.
  await edit(other);
  await prepare(other, '1', 10);
  await b('[data-remote-hp=asya]');
  await apply(dm, '-1', 4);
  await count(other, 13);
  await expect(other.locator('.adjust-hp [type=submit]')).toBeDisabled();
  await expect(other.locator('.adjust-hp [name=amount]')).toHaveValue('10');
  await click(other, '[data-life-renew]');
  await expect(other.locator('#hp-preview')).toContainText('13 → 23');
  await submit(other);
  await count(other, 23);
  // The server saw the damage, the response was lost. No duplicate on reconnect.
  let lost = false;
  await other.route('**/link', async (route) => {
    if (!lost && route.request().postDataJSON().action === 'trade') {
      await route.fetch();
      lost = true;
    }
    return lost ? route.abort() : route.continue();
  });
  await click(other, '[data-hp="-1"]');
  await expect(other.locator('[data-lan-feed]')).toContainText('Нет связи');
  await expect(other.locator('[data-hp="-1"]')).toBeDisabled();
  await expect(D('[data-remote-hp=asya]')).toHaveText('22 / 24');
  await other.unroute('**/link');
  await count(other, 22);
  await expect(other.locator('[data-hp="-1"]')).toBeEnabled();
  await dm.evaluate(() => {
    const write = Storage.prototype.setItem;
    Storage.prototype.setItem = function (k, v) {
      if (k.endsWith(':inventory')) {
        Storage.prototype.setItem = write;
        throw new Error('quota');
      }
      write.call(this, k, v);
    };
  });
  await edit(other);
  await prepare(other, '-1', 7);
  await submit(other);
  await expect(other.locator('[data-life-feedback]')).toContainText('не сохранила');
  await count(other, 22);
  await close(other);
  await close(dm);
  await open(dm, true);
  const saved = await download(dm);
  assert.equal(saved.version, 9);
  assert.equal(saved.data.extras.inventory.life.asya.hp, 22);
  assert.deepEqual(saved.data.extras.inventory.life.asya.states, [mark, 'Испуг']);
  const standalone = await device(1280, 800, true);
  await standalone.goto(entry.href);
  await open(standalone, true);
  await load(standalone, { ...saved, version: 8 }, false);
  await expect(standalone.locator('[data-backup-status]')).toContainText('версии 9');
  const bad = structuredClone(saved);
  bad.data.extras.inventory.life.asya.hp = 30;
  await load(standalone, bad, false);
  await restore(standalone, saved);
  await click(standalone, '[data-action=desk]');
  await click(standalone, '[data-mode=life]');
  const row = standalone.locator('[data-life-key=asya]');
  await expect(row.locator('button')).toHaveText('22 / 24');
  await expect(row).toContainText(mark);
  await fits(standalone);
}
async function fits(p) {
  const result = await p.evaluate(() => {
    const d = document.querySelector('dialog[open]');
    return [
      document.documentElement.scrollWidth <= innerWidth + 1,
      d.scrollWidth <= d.clientWidth + 1,
      [
        ...d.querySelectorAll(
          '.life-view button,.life-view input:not([type=radio]),[data-life-open]',
        ),
      ].filter((b) => b.offsetWidth && (b.offsetHeight < 44 || b.offsetWidth < 44)).length,
    ];
  });
  assert.deepEqual(result, [true, true, 0]);
}
async function restore(page, copy) {
  await load(page, copy, true);
  await Promise.all([page.waitForEvent('load'), click(page, '[data-restore]')]);
}
async function local(p, entry) {
  await p.goto(entry.href);
  await edit(p);
  await prepare(p, '-1', 1.5);
  await expect(p.locator('.adjust-hp [type=submit]')).toBeDisabled();
  await fits(p);
  await apply(p, 'temp', 4);
  await edit(p);
  await apply(p, '-1', 2);
  await count(p, 24);
  await expect(p.locator('[data-life-temp]')).toContainText('2');
  await click(p, '[data-undo-hp]');
  await expect(p.locator('[data-life-temp]')).toContainText('4');
  await edit(p);
  await apply(p, '-1', 100);
  await count(p, 0);
  await expect(p.locator('[data-zero]')).toBeVisible();
  await edit(p);
  await apply(p, '1', 35);
  await count(p, 24);
  await edit(p);
  await apply(p, 'set', 12);
  await click(p, '.life-links [data-life-link=states]');
  await fits(p);
  await p.fill('[data-condition-form] input', 'Сохранить черновик');
  await click(p, '[data-add-state="Отравление"]');
  await expect(p.locator('[data-remove-state]')).toHaveCount(1);
  await expect(p.locator('[data-condition-form] input')).toHaveValue('Сохранить черновик');
  await expect(p.locator('[data-add-state="Отравление"]')).toBeDisabled();
  await p.fill('[data-condition-form] input', 'отравление');
  await click(p, '[data-condition-form] button');
  await expect(p.locator('[data-life-feedback]')).toContainText('уже');
  await p.setViewportSize({ width: 568, height: 320 });
  await fits(p);
  await click(p, '[data-life-tab=log]');
  await expect(p.locator('[data-life-pane=log]')).toContainText('Отравление');
  await close(p);
  await open(p, false);
  const saved = await download(p);
  assert.equal(saved.version, 9);
  const bad = structuredClone(saved);
  bad.data.party.find((v) => v.hero === 'asya').hp = 24;
  await load(p, bad, false);
  await restore(p, saved);
  await count(p, 12);
  await expect(p.locator('[data-life-flags]')).toContainText('Отравление');
  await open(p, false);
  const original = structuredClone(saved);
  delete original.data.extras;
  original.version = 1;
  await restore(p, original);
  await count(p, 12);
  await expect(p.locator('[data-life-flags]')).toBeHidden();
}
function protocol() {
  const t = globalThis.TradeRules,
    r = globalThis.LifeRules;
  const start = t.fresh(Object.fromEntries(t.seats.map((id) => [id, { keepsake: id }])));
  const damage = { type: 'life', op: 'damage', version: 0, amount: 4 };
  const id = 'b'.repeat(32);
  for (const bad of [
    { hero: 'finn' },
    { amount: -1 },
    { amount: NaN },
    { amount: 1.2 },
    { op: 'set', amount: 25 },
    { secret },
    { version: -2 },
  ]) {
    assert.ok(t.change(start, 'asya', { ...damage, ...bad }, id).error);
  }
  const { next } = t.change(start, 'asya', damage, id);
  assert.equal(t.change(next, 'asya', damage, id).next, next);
  assert.equal(t.change(next, 'asya', damage).error, 'lifeChanged');
  assert.equal(next.life.asya.hp, 20);
  assert.equal(next.bags.asya.version, 0);
  assert.deepEqual(t.view(next, 'finn').life, r.initial('finn'));
  const dm = t.change(start, 'finn', damage).next;
  assert.equal(
    t.change(dm, 'finn', { type: 'life', op: 'undo', version: 1 }, id).error,
    'lifeChanged',
  );
  assert.equal(r.valid({ other: r.initial('finn') }), false);
}
export async function checkLife(browser, entry, sheet) {
  const { launch } = await import(new URL('lighthouse.mjs', entry).href);
  protocol();
  await withDevices(launch, browser, [secret], async (devices) => {
    await local(await devices.device(320, 568, true), sheet);
    await connected(devices, entry);
  });
}
