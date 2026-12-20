/* global window, document -- Separate book, player, TV and offline browser contexts. */
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { expect } from '@playwright/test';
import { withDevices } from './verify-devices.mjs';
import { open, download, load } from './verify-backup.mjs';

const harbor = 'Фонарная Гавань',
  garden = 'Сад На Спине Черепахи',
  ship = 'Дом-корабль «Чайник»';
const secret = 'План встречи на пристани';
const click = (x, s) => x.locator(s).first().click();
const close = (x) => click(x, '[data-dismiss]');
const pin = (x, name) => x.locator(`[data-pin][aria-label^="${name}"]`);
const here = (x, name) =>
  expect(x.locator('[data-chart-current]')).toHaveText(name, { timeout: 8000 });
const chart = (x) => click(x, '[data-open-chart]');
const route = (x) => x.evaluate(() => window.TableWorld.current().route);
async function restore(x, d) {
  await load(x, d, true);
  await Promise.all([x.waitForEvent('load'), click(x, '[data-restore]')]);
}
async function layout(x) {
  const problems = await x.evaluate(() => {
    const panel = document.querySelector('#panel');
    const width = panel.scrollWidth - panel.clientWidth;
    const pins = [...panel.querySelectorAll('[data-pin]')].map((b) => b.getBoundingClientRect());
    return [
      width > 1,
      pins.some((r) => r.width < 43 || r.height < 43),
      pins.some((r, i) =>
        pins
          .slice(i + 1)
          .some((b) => b.x < r.right && r.x < b.right && b.y < r.bottom && r.y < b.bottom),
      ),
    ];
  });
  assert.deepEqual(problems, [false, false, false]);
}
// Polling as a guest must never authorize a visit, reopen a hidden name or expose a plan.
function roles(createTable) {
  const { request } = createTable('loopback');
  const book = { ...request(true, { action: 'open', slot: 0 }), slot: 0, instance: 'a'.repeat(32) };
  const map = {
    ...globalThis.SeaChart.empty(),
    sites: [
      { name: harbor, x: 0.11, y: 0.15 },
      { name: garden, x: 0.623, y: 0.15 },
    ],
    route: [0],
  };
  const send = (chart = map) => request(true, { ...book, chart });
  const { codes } = send();
  const player = {
    ...request(false, { action: 'join', code: codes.player }),
    instance: 'b'.repeat(32),
  };
  const tv = { ...request(false, { action: 'join', code: codes.tv }), instance: 'c'.repeat(32) };
  const poll = (data = {}) => request(false, { ...player, ...data });
  assert.equal(poll().chart, undefined);
  assert.equal(request(false, tv).chart, undefined);
  const seat = poll({ action: 'pick', hero: 'asya' });
  assert.deepEqual(seat.chart, map);
  const proposal = {
    action: 'suggest',
    hero: 'asya',
    chartVersion: seat.chartVersion,
    destination: 1,
  };
  assert.equal(poll({ ...proposal, hero: 'finn' }).error, 'destination');
  assert.equal(poll({ ...proposal, destination: 0 }).error, 'destination');
  assert.equal(poll({ ...proposal, destination: 2 }).error, 'destination');
  assert.equal(poll({ ...proposal, chart: { ...map, route: [0, 1] } }).suggestion, 1);
  assert.deepEqual(poll().chart, map);
  assert.deepEqual(send().proposals, [{ by: 'asya', destination: 1, name: garden }]);
  const move = { ...map, route: [0, 1] };
  assert.equal(send(move).proposals.length, 0);
  assert.equal(poll({ ...proposal, destination: 0 }).error, 'destination');
  assert.deepEqual(poll().chart, move);
  for (const bad of [
    { ...map, notes: secret },
    { ...map, sites: [{ ...map.sites[0], page: 4 }] },
    { ...map, sites: [map.sites[0], map.sites[0]] },
    { ...map, route: [2] },
    { ...map, route: Array(121).fill(1) },
  ]) {
    send(bad);
    assert.deepEqual(poll().chart, globalThis.SeaChart.empty());
  }
}
async function offline(device, entry, player) {
  const dm = await device(1280, 800, true),
    b = (s) => click(dm, s);
  await dm.goto(entry.href);
  await b('[data-action=desk]');
  await b('[data-mode=voyage]');
  await b('[data-arrived]');
  await expect(dm.locator('[data-stop]')).toHaveCount(1);
  await dm.fill('[name=wish-asya]', secret);
  await b('[data-party] button');
  await expect
    .poll(() => dm.evaluate(() => window.TableWorld.current().party.asya?.wish))
    .toBe(secret);
  await close(dm);
  await open(dm, true);
  const old = await download(dm);
  assert.equal(old.version, 4);
  await close(dm);
  const popup = dm.waitForEvent('popup');
  await dm.getByRole('button', { name: 'Лист игрока' }).click();
  const sheet = await popup;
  await chart(sheet);
  await expect(sheet.locator('[data-chart-sheet]')).toContainText('ещё не открыл');
  await b('[data-action=atlas]');
  await b('[data-action=place-orchard]');
  await b('[data-action=journey]');
  await expect(dm.locator('.chart-action')).toContainText(garden);
  await b('[data-discover]');
  await expect(dm.locator('[data-conceal]')).toBeVisible();
  assert.deepEqual(await route(dm), [0]);
  await expect(sheet.locator('[data-chart-sheet]')).not.toContainText(garden);
  await b('[data-share-chart]');
  await here(sheet, harbor);
  await b('[data-travel]');
  await here(sheet, garden);
  await expect(dm.locator('[data-travel]')).toHaveCount(0);
  await expect(dm.locator('[data-conceal]')).toHaveCount(0);
  await close(dm);
  await b('[data-action=chapter-2]');
  await b('[data-action=next]');
  assert.deepEqual(await route(dm), [0, 6]);
  await b('[data-action=desk]');
  await b('[data-mode=chart]');
  await b('[data-chart-tv]');
  const projected = dm.waitForEvent('popup');
  await b('[data-project]');
  const display = await projected;
  await expect(display.locator('.chart-position')).toContainText(garden);
  await b('[data-chart-control]');
  await pin(dm, harbor).click();
  await b('[data-travel]');
  await here(sheet, harbor);
  await expect(display.locator('.chart-position')).toContainText(harbor);
  await b('[data-undo-stop]');
  await expect(display.locator('.chart-position')).toContainText(garden);
  await display.close();
  await here(sheet, garden);
  await sheet.reload();
  await expect(sheet.locator('[data-open-chart]')).toContainText(garden);
  const pending = dm.waitForEvent('download');
  await b('[data-chart-file]');
  const file = await pending;
  const text = await readFile(await file.path(), 'utf8');
  assert.ok(!text.includes(secret) && !text.includes(ship) && !text.includes('festival'));
  const data = JSON.parse(text);
  assert.deepEqual(data.route, [0, 1]);
  await sheet.close();
  const alone = await device(320, 568, true);
  await alone.goto(player.href);
  await chart(alone);
  const put = (d) =>
    alone.locator('[data-chart-sheet] input').setInputFiles({
      name: 'map.json',
      mimeType: 'application/json',
      buffer: Buffer.from(JSON.stringify(d)),
    });
  await put(old);
  await expect(alone.locator('.panel-feedback')).toContainText('файл карты');
  alone.once('dialog', (d) => d.accept());
  await put(data);
  await here(alone, garden);
  await layout(alone);
  await close(alone);
  await open(alone, false);
  const saved = await download(alone);
  assert.equal(saved.version, 12);
  assert.deepEqual(saved.data.extras.sheetChart, data);
  assert.ok(!JSON.stringify(saved).includes(secret));
  await load(alone, { ...saved, version: 11 }, false);
  const invalid = structuredClone(saved);
  invalid.data.extras.sheetChart.route.push(4);
  await load(alone, invalid, false);
  await restore(alone, saved);
  await chart(alone);
  await here(alone, garden);
  await close(dm);
  await open(dm, true);
  const copy = await download(dm);
  assert.equal(copy.version, 12);
  assert.equal(copy.data.extras.world.party.asya.wish, secret);
  await load(dm, { ...copy, version: 4 }, false);
  await restore(dm, old);
  assert.deepEqual(await route(dm), [0]);
  assert.equal(await dm.evaluate(() => window.ChartBook.snapshot().sites.length), 0);
  await open(dm, true);
  await restore(dm, copy);
  assert.deepEqual(await route(dm), [0, 6]);
  assert.deepEqual(await dm.evaluate(() => window.ChartBook.snapshot()), data);
}
async function network({ dm, p, q, tv, table, device }) {
  const b = (s) => click(dm, s);
  const join = async (x, code) => {
    await x.goto(table.guest + '#' + code);
    await x.waitForURL('**/*.html');
  };
  await dm.goto(table.book);
  await b('[data-action=desk]');
  await b('[data-mode=voyage]');
  await dm.fill('[name=wish-finn]', secret);
  await b('[data-party] button');
  await expect
    .poll(() => dm.evaluate(() => window.TableWorld.current().party.finn?.wish))
    .toBe(secret);
  await b('[data-devices]');
  await b('[data-sharing]');
  const code = await dm.locator('[data-code=player]').innerText();
  await Promise.all([join(p, code), join(q, code)]);
  await click(p, '[data-hero=asya]');
  await click(q, '[data-hero=finn]');
  await Promise.all([chart(p), chart(q)]);
  await b('[data-lan-back]');
  await b('[data-mode=chart]');
  await b('[data-travel]');
  await here(q, harbor);
  await pin(dm, garden).click();
  await b('[data-discover]');
  await expect(pin(p, garden)).toBeVisible();
  await b('[data-conceal]');
  await expect(pin(p, garden)).toHaveCount(0);
  await b('[data-discover]');
  await pin(dm, ship).click();
  await b('[data-discover]');
  await here(p, harbor);
  // A proposal is scoped to the exact map revision. Both players need
  // the latest coast before their simultaneous choices are comparable.
  await Promise.all([p, q].map((x) => expect(pin(x, ship)).toBeVisible()));
  await pin(p, garden).tap();
  await pin(q, ship).tap();
  await Promise.all([click(p, '[data-suggest]'), click(q, '[data-suggest]')]);
  await expect(dm.locator('.chart-votes button')).toHaveCount(2);
  await click(q, '[data-cancel-suggest]');
  await expect(dm.locator('.chart-votes button')).toHaveCount(1);
  await b('.chart-votes button');
  assert.deepEqual(await route(dm), [0]);
  await b('[data-travel]');
  for (const x of [p, q]) {
    await here(x, garden);
    await layout(x);
    await expect(x.locator('[data-chart-sheet]')).not.toContainText('Облачная Кузница');
    await expect(x.locator('[data-cancel-suggest]')).toHaveCount(0);
  }
  await close(dm);
  await b('[data-action=desk]');
  await b('[data-devices]');
  await join(tv, await dm.locator('[data-code=tv]').innerText());
  await expect(dm.locator('[data-member=tv]')).toContainText('На связи');
  await b('[data-lan-back]');
  await b('[data-mode=chart]');
  await b('[data-chart-tv]');
  await expect(tv.locator('.frame-idle')).toBeVisible();
  await expect(tv.locator('.chart-overlay')).toHaveCount(0);
  await b('[data-project]');
  const position = tv.locator('.chart-position');
  await expect(position).toContainText(garden);
  for (const [width, height] of [
    [320, 480],
    [568, 320],
    [1280, 800],
  ]) {
    await dm.setViewportSize({ width, height });
    await expect(dm.locator('[data-focus-party]')).toBeInViewport();
    assert.ok(
      await dm.evaluate(
        () =>
          document.querySelector('#cast-preview').getBoundingClientRect().bottom <=
          document.querySelector('.cast-actions').getBoundingClientRect().top + 1,
      ),
    );
  }
  await b('[data-focus-party]');
  await expect(tv.locator('.frame-map')).toHaveAttribute('data-zoom', '2');
  await dm.locator('#cast-preview .frame-map').press('ArrowLeft');
  await expect(tv.locator('.map-spot')).toBeVisible();
  assert.deepEqual(await route(dm), [0, 6]);
  await b('[data-unpin]');
  await b('[data-chart-control]');
  await q.route('**/link', (r) => r.abort());
  await expect(q.locator('[data-chart-sheet]')).toContainText('Нет связи');
  await expect(q.locator('[data-suggest]')).toHaveCount(0);
  await pin(dm, ship).click();
  await b('[data-travel]');
  await here(p, ship);
  await expect(position).toContainText(ship);
  await q.unroute('**/link');
  await here(q, ship);
  await click(q, '[data-chart-zoom]');
  await expect(q.locator('.chart-canvas')).toHaveClass(/wide/);
  await pin(dm, harbor).click();
  await b('[data-travel]');
  await here(q, harbor);
  await click(q, '[data-locate]');
  await expect(pin(q, harbor)).toBeInViewport();
  await click(q, '.chart-history summary');
  await expect(q.locator('[data-track]')).toHaveCount(4);
  await click(q, '[data-track="1"]');
  await here(q, harbor);
  await expect(q.locator('.chart-action')).toContainText(garden);
  await b('[data-share-chart]');
  await expect(position).toHaveCount(0);
  for (const x of [p, q]) await expect(x.locator('[data-pin]')).toHaveCount(0);
  await b('[data-share-chart]');
  await expect(position).toContainText(harbor);
  await b('[data-chart-tv]');
  await b('[data-idle]');
  await expect(tv.locator('.frame-idle')).toBeVisible();
  await expect(position).toHaveCount(0);
  await here(q, harbor);
  await close(p);
  await click(p, '#choose-hero');
  await click(p, '[data-exit]');
  const late = await device(375, 812);
  await join(late, code);
  await click(late, '[data-hero=asya]');
  await chart(late);
  await here(late, harbor);
  await expect(late.locator('.chart-history summary')).toContainText('4');
  assert.equal((await fetch(table.guest + 'chart-book.js')).status, 404);
  assert.equal((await fetch(table.guest + 'art/archipelago.webp')).status, 404);
}
export async function checkWorldMap(browser, entry, player) {
  const { launch } = await import(new URL('lighthouse.mjs', entry).href);
  const { createTable } = await import(new URL('lan-room.mjs', entry).href);
  roles(createTable);
  await withDevices(launch, browser, [secret], async (devices) => {
    await offline(devices.device, entry, player);
    await network(devices);
  });
}
