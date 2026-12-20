/* global document, innerWidth -- Playwright test pages */
import assert from 'node:assert/strict';
import { expect } from '@playwright/test';
import { open, download, load } from './verify-backup.mjs';
import { withDevices } from './verify-devices.mjs';

const publicNote = 'На мосту идём по одному',
  draft = 'Черновик про зыбучий песок',
  hidden = 'Неожиданное прибытие флотилии';
function protocol() {
  const r = globalThis.WeatherRules,
    t = globalThis.TradeRules;
  const actors = Object.fromEntries(globalThis.QuestRules.heroes.map((k) => [k, { keepsake: k }]));
  const start = t.fresh(actors);
  const fog = { ...r.preset('fog'), screen: true, note: publicNote };
  const set = { type: 'weather', op: 'set', rev: 0, tick: 0, value: fog };
  const step = { type: 'weather', op: 'travel', rev: 1, tick: 0, clock: 0, quests: 0, minutes: 35 };
  const token = 'a'.repeat(32);
  for (const c of [set, step]) {
    assert.equal(t.command(c), false);
    assert.equal(t.change(start, 'finn', c, token).error, 'invalid');
    assert.equal(t.command(c, true), true);
  }
  assert.equal(r.change(globalThis.QuestRules.fresh(), set, true).error, 'weatherInput');
  for (const partial of [
    { note: 'x'.repeat(241) },
    { note: 'x\ny' },
    { sky: 'toString' },
    { wind: 'space' },
    { sight: 31 },
    { aim: 1 },
    { pace: 120 },
    { step: 0 },
    { screen: 1 },
    { ground: '' },
    { ticks: 5 },
  ])
    assert.equal(t.command({ ...set, value: { ...fog, ...partial } }, true), false);
  for (const minutes of [0, -1, 0.1, 10081])
    assert.equal(t.command({ ...step, minutes }, true), false);
  const a = t.change(start, 'finn', set).next;
  assert.deepEqual(t.view(a, 'asya').adventure.weather, a.adventure.weather);
  assert.equal(t.change(a, 'tess', set).error, 'weatherStale');
  assert.equal(t.change(a, 'tess', { ...set, rev: 1 }).error, 'weatherSame');
  const tv = r.project(a.adventure, 'battle');
  assert.ok(r.validScreen(tv));
  assert.equal(Object.hasOwn(tv, 'note'), false);
  assert.equal(r.project(a.adventure, 'place'), null);
  assert.equal(r.validScreen({ ...tv, at: 20 }), false);
  const b = t.change(a, 'asya', step).next;
  assert.equal(b.adventure.clock.now, 1080 + 53);
  assert.equal(t.change(b, 'asya', step).error, 'weatherStale');
  assert.deepEqual(a.adventure.weather, b.adventure.weather);
  assert.deepEqual(b.bags, start.bags);
  const c = t.change(a, 'finn', { ...set, rev: 1, value: { ...r.preset('snow'), pace: 0 } }).next;
  assert.equal(r.project(c.adventure, 'map'), null);
  assert.equal(t.change(c, 'tess', { ...step, rev: 2 }).error, 'weatherRoute');
  let d = c;
  for (let rev = 2; rev < 16; rev++)
    d = t.change(d, 'asya', { ...set, rev, value: { ...fog, note: String(rev) } }).next;
  assert.equal(d.adventure.weather.rows.length, 12);
  assert.equal(d.adventure.weather.rows.at(-1).value.note, '4');
  assert.ok(t.valid(d));
  const invalid = structuredClone(d);
  invalid.adventure.weather.rows[1].at = -1;
  assert.equal(t.valid(invalid), false);
}
const click = (x, s) => x.locator(s).first().click();
const wx = (x, k) => click(x, '[data-wx-' + k + ']');
const close = (x) => click(x, '[data-dismiss]');
const leave = (x) => wx(x, 'close');
const flight = (x) => click(x, '#panel [data-wx-open]');
const see = (x, text) =>
  expect(x.locator('dialog.wx[open]')).toContainText(text, { timeout: 9000 });
async function save(x) {
  await wx(x, 'save');
  await expect(x.locator('[data-wx-form]')).toHaveCount(0, { timeout: 8500 });
}
async function restore(x, d) {
  await load(x, d, true);
  await Promise.all([x.waitForEvent('load'), click(x, '[data-restore]')]);
}
async function fit(x) {
  assert.ok(
    await x.evaluate(() => {
      const root = document.querySelector('.wx');
      return (
        document.documentElement.scrollWidth <= innerWidth &&
        root.scrollWidth <= root.clientWidth + 1 &&
        [...root.querySelectorAll('button,input:not([type=checkbox]),select,summary')].every(
          (n) => !n.offsetHeight || n.offsetHeight >= 44,
        )
      );
    }),
  );
}
async function offline(x, player) {
  await x.goto(player.href);
  await click(x, '[data-open-calendar]');
  await click(x, '[data-cal-plus="10"]');
  await expect(x.locator('.cal-head')).toContainText('18:10');
  await close(x);
  await open(x, false);
  const old = await download(x);
  assert.equal(old.version, 16);
  await close(x);
  await wx(x, 'open');
  await wx(x, 'edit');
  await wx(x, 'sky=rain');
  await expect(x.locator('[name=screen]')).toHaveCount(0);
  const text = '<b>Мост</b> ' + 'я'.repeat(220);
  await x.fill('.wx [name=note]', text);
  await fit(x);
  await leave(x);
  await x.reload();
  await open(x, false);
  await expect(x.locator('[data-export]')).toBeDisabled();
  await click(x, '[data-pending] button');
  await expect(x.locator('.wx [name=note]')).toHaveValue(text);
  await save(x);
  await see(x, '<b>Мост</b>');
  await see(x, '19:25');
  await fit(x);
  await x.fill('[data-wx-minutes]', '0');
  await expect(x.locator('[data-wx-travel]')).toBeDisabled();
  await x.fill('[data-wx-minutes]', '15');
  await see(x, '18:29');
  x.once('dialog', (v) => v.accept());
  await wx(x, 'travel');
  await expect(x.locator('.wx-now')).toContainText('18:29');
  await wx(x, 'edit');
  await wx(x, 'sky=clear');
  await x.fill('.wx [name=note]', '');
  await save(x);
  await click(x, '.wx-history summary');
  await see(x, text);
  await wx(x, 'copy');
  await expect(x.locator('.wx [name=note]')).toHaveValue(text);
  await wx(x, 'cancel');
  await leave(x);
  await open(x, false);
  const copy = await download(x);
  assert.equal(copy.version, 17);
  const bad = structuredClone(copy);
  bad.data.extras.sheetAdventure.weather.rows[1].value.screen = true;
  await load(x, bad, false);
  await load(x, { ...copy, version: 16 }, false);
  await restore(x, old);
  await wx(x, 'open');
  await see(x, 'Указать погоду');
  await leave(x);
  await open(x, false);
  await restore(x, copy);
  await wx(x, 'open');
  await see(x, 'Ясно');
  await see(x, '18:29');
}
async function linked(dm, entry) {
  await dm.goto(entry.href);
  const wait = dm.waitForEvent('popup');
  await dm.getByRole('button', { name: 'Лист игрока' }).click();
  const p = await wait;
  await wx(p, 'open');
  await see(p, 'Мастер ещё не указал');
  await click(dm, '[data-action=desk]');
  await wx(dm, 'open');
  await wx(dm, 'edit');
  await wx(dm, 'sky=fog');
  await dm.check('.wx [name=screen]');
  await save(dm);
  await see(p, 'Туман');
  await leave(dm);
  await close(dm);
  const popup = dm.waitForEvent('popup');
  await click(dm, '[data-action=cast]');
  await click(dm, '[data-kind=map]');
  await click(dm, '[data-project]');
  const tv = await popup;
  await expect(tv.locator('#wx-screen')).toContainText('Туман');
  await close(dm);
  await click(dm, '[data-action=desk]');
  await wx(dm, 'open');
  await wx(dm, 'edit');
  await wx(dm, 'sky=cloud');
  await dm.uncheck('.wx [name=screen]');
  await save(dm);
  await expect(tv.locator('#wx-screen')).toBeHidden();
  await see(p, 'Облачно');
  await p.reload();
  await wx(p, 'open');
  await see(p, 'Облачно');
  await p.close();
  await tv.close();
}
async function concurrent(dm, entry) {
  const other = await dm.context().newPage();
  for (const x of [dm, other]) {
    await x.goto(entry.href);
    await click(x, '[data-action=desk]');
    await wx(x, 'open');
    await wx(x, 'edit');
  }
  await wx(dm, 'sky=storm');
  await wx(other, 'sky=fog');
  await other.fill('.wx [name=note]', publicNote);
  await save(dm);
  await expect(other.locator('[data-wx-conflict]')).toContainText('Гроза');
  await expect(other.locator('[data-wx-save]')).toBeDisabled();
  await leave(dm);
  await close(dm);
  await click(dm, '[data-action=cast]');
  await click(dm, '[data-kind=battle]');
  await click(dm, '[data-private-battle]');
  await click(dm, '[data-piece="0"]');
  await click(dm, '.move-square[aria-label="К8"]');
  const movement = dm.locator('[data-wx-distance]');
  await expect(movement).toContainText('80 фт');
  await wx(other, 'keep');
  await expect(other.locator('.wx [name=note]')).toHaveValue(publicNote);
  await save(other);
  await expect(movement).toContainText('40 фт');
  await expect(dm.locator('[data-destination]')).toContainText('Б3 → К8');
  await click(dm, '[data-cancel-move]');
  await other.close();
}
async function network({ dm, p, q, tv, device, table }, entry) {
  const b = (s) => click(dm, s),
    responses = [];
  for (const x of [p, q, tv])
    x.on('response', (res) => {
      if (res.url().endsWith('/link'))
        responses.push(
          res
            .text()
            .then((text) => ({ text, tv: x === tv }))
            .catch(() => null),
        );
    });
  const join = async (x, code) => {
    await x.goto(table.guest + '#' + code);
    await x.waitForURL('**/*.html');
  };
  await dm.goto(table.book);
  await b('[data-action=desk]');
  await b('[data-devices]');
  await b('[data-sharing]');
  const code = await dm.locator('[data-code=player]').innerText();
  await Promise.all([join(p, code), join(tv, await dm.locator('[data-code=tv]').innerText())]);
  await click(p, '[data-hero=asya]');
  await expect(dm.locator('[data-member=asya]')).toContainText('На связи');
  await b('[data-lan-back]');
  await b('[data-mode=calendar]');
  await b('[data-cal-add]');
  await dm.fill('[name=title]', hidden);
  await b('[data-cal-save]');
  await expect(dm.locator('[data-cal-event]')).toBeVisible();
  await b('[data-mode=chart]');
  await b('[data-travel]');
  await click(p, '[data-open-chart]');
  await flight(p);
  await flight(dm);
  await wx(dm, 'edit');
  await wx(dm, 'sky=storm');
  await dm.fill('.wx [name=note]', draft);
  await see(p, 'Мастер ещё не указал');
  await dm.fill('.wx [name=note]', publicNote);
  await dm.check('.wx [name=screen]');
  await save(dm);
  await see(p, publicNote);
  await expect(p.locator('[data-wx-edit],[data-wx-travel]')).toHaveCount(0);
  await see(dm, hidden);
  await expect(p.locator('.wx')).not.toContainText(hidden);
  await p.fill('[data-wx-minutes]', '15');
  await see(p, '18:30');
  dm.once('dialog', (d) => d.dismiss());
  await wx(dm, 'travel');
  await expect(dm.locator('.wx-now')).toContainText('18:00');
  dm.once('dialog', (d) => d.accept());
  await wx(dm, 'travel');
  await expect(p.locator('.wx-now')).toContainText('20:00', { timeout: 9000 });
  await expect(p.locator('[data-wx-minutes]')).toHaveValue('15');
  await leave(dm);
  await expect(dm.locator('[data-chart-current]')).toContainText('Фонарная Гавань');
  await join(q, code);
  await click(q, '[data-hero=finn]');
  await wx(q, 'open');
  await see(q, 'Гроза');
  await fit(q);
  await q.route('**/link', (r) => r.abort());
  await see(q, 'Нет связи');
  await flight(dm);
  await wx(dm, 'edit');
  await wx(dm, 'sky=fog');
  await save(dm);
  await see(p, 'Туман');
  await q.unroute('**/link');
  await see(q, 'Туман');
  await expect(q.locator('[data-wx-status]')).toBeEmpty();
  await leave(p);
  await close(p);
  await leave(dm);
  await close(dm);
  await b('[data-action=cast]');
  await b('[data-kind=battle]');
  await b('[data-private-battle]');
  await expect(tv.locator('#wx-screen')).toBeHidden();
  await flight(dm);
  await wx(dm, 'edit');
  await wx(dm, 'sky=storm');
  await save(dm);
  await leave(dm);
  await b('[data-piece="0"]');
  await b('.move-square[aria-label="К8"]');
  await expect(dm.locator('[data-wx-distance]')).toContainText('80 фт');
  await b('[data-cancel-move]');
  await b('[data-project]');
  await expect(tv.locator('#wx-screen')).toContainText('Стрельба с помехой', { timeout: 9000 });
  await click(p, '[data-lan-feed]');
  await expect(p.locator('.lan-view .battle-view')).toBeVisible();
  await flight(p);
  await expect(p.locator('[data-wx-origin]')).toHaveValue('2');
  await expect(p.locator('[data-far=true]')).toHaveCount(2);
  await see(p, '35 фт');
  await fit(p);
  await b('[data-piece="0"]');
  await b('.move-square[aria-label="К8"]');
  await expect(dm.locator('[data-confirm-move]')).toBeDisabled();
  await dm.locator('[data-walk-place]').check();
  await b('[data-confirm-move]');
  await expect(p.locator('[data-wx-targets]')).toContainText('К8', { timeout: 9000 });
  await b('[data-kind=map]');
  await b('[data-project]');
  await expect(tv.locator('#wx-screen')).toContainText('вдвое дольше', { timeout: 9000 });
  await expect(p.locator('.wx-range')).toBeHidden();
  await b('[data-idle]');
  await expect(tv.locator('#wx-screen')).toBeHidden({ timeout: 9000 });
  await close(dm);
  await open(dm, true);
  const copy = await download(dm);
  assert.equal(copy.version, 17);
  const a = await device(1230, 810, true);
  await a.goto(entry.href);
  await open(a, true);
  const bad = structuredClone(copy);
  bad.data.extras.inventory.adventure.weather.rows[0].value.step = -10;
  await load(a, bad, false);
  await restore(a, copy);
  await click(a, '[data-action=desk]');
  await wx(a, 'open');
  await see(a, publicNote);
  await see(a, 'Гроза');
  const parsed = (await Promise.all(responses)).filter(Boolean);
  assert.ok(
    parsed.some((v) => !v.tv && v.text.includes(publicNote)) &&
      parsed.some((v) => v.tv && v.text.includes('"weather"')),
  );
  assert.ok(
    !parsed.some(
      ({ text, tv }) =>
        text.includes(hidden) ||
        text.includes(draft) ||
        (tv && [publicNote, '"adventure"', '"note"', '"clock"'].some((s) => text.includes(s))),
    ),
  );
}
export async function checkWeather(browser, entry, player) {
  const { launch } = await import(new URL('lighthouse.mjs', entry).href);
  protocol();
  await withDevices(launch, browser, [draft], async (devices) => {
    await offline(await devices.device(320, 568, true), player);
    await linked(await devices.device(1280, 800, true), entry);
    await concurrent(await devices.device(1280, 800, true), entry);
    await network(devices, entry);
  });
}
