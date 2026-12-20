/* global document, innerWidth -- isolated Playwright pages */
import assert from 'node:assert/strict';
import { expect } from '@playwright/test';
import { open, download, load } from './verify-backup.mjs';
import { withDevices } from './verify-devices.mjs';

const sign = 'Между сосен блестит мокрая нить.';
const truth = 'Ловцы укрылись за лодкой';
const hint = 'Только мастеру · в лодке спит часовой';
const guide = { kind: 'Засада', dc: 14, truth, hint };
const scene = { place: 'У кромки леса', sign, skill: 'perception' };
const cmd = (op, rev, data = {}) => ({ type: 'road', op, rev, ...data });
const start = cmd('start', 0, { scene, guide });
function protocol() {
  const t = globalThis.TradeRules,
    r = globalThis.RoadRules;
  const team = t.fresh(
    Object.fromEntries(['finn', 'tess', 'asya'].map((k) => [k, { keepsake: k }])),
  );
  const ticket = 'a'.repeat(32);
  const finish = cmd('finish', 1, { outcome: 'Идём дальше', minutes: 30, clock: 0, quests: 0 });
  for (const c of [
    start,
    cmd('reveal', 1),
    cmd('screen', 1),
    finish,
    cmd('reset', 1, { hero: 'finn' }),
  ]) {
    assert.equal(t.command(c), false);
    assert.equal(t.change(team, 'finn', c, ticket).error, 'invalid');
  }
  assert.equal(t.command(start, true), true);
  for (const bad of [
    { ...start, scene: { ...scene, sign: ' ' } },
    { ...start, scene: { ...scene, skill: '__proto__' } },
    { ...start, guide: { ...guide, dc: -1 } },
    { ...finish, minutes: 1441 },
    { ...start, gear: 'x' },
  ])
    assert.equal(t.command(bad, true), false);
  const a = t.change(team, 'finn', start).next;
  assert.ok(t.valid(a));
  assert.equal(r.project(a.adventure, 'map'), null);
  const view = t.view(a, 'asya').adventure;
  assert.equal(view.road.live.sign, sign);
  assert.ok(!JSON.stringify(view).includes(truth));
  assert.ok(!JSON.stringify(view).includes('Засада'));
  const answer = cmd('act', 1, { id: 1, hero: 'asya', action: 'Обойти' });
  assert.ok(t.change(a, 'finn', answer, ticket).error);
  assert.equal(t.command({ ...answer, action: 'x'.repeat(121) }), false);
  assert.equal(t.command(cmd('roll', 1, { id: 1, hero: 'asya', face: 20 })), false);
  const b = t.change(a, 'asya', answer, ticket).next;
  assert.equal(t.change(b, 'asya', answer, ticket).next, b);
  assert.ok(t.change(b, 'asya', answer, 'f'.repeat(32)).error);
  const c = t.change(b, 'finn', { ...answer, hero: 'finn' }, 'b'.repeat(32)).next;
  assert.equal(c.adventure.road.live.answers.asya.action, 'Обойти');
  assert.ok(t.change(c, 'finn', finish).error);
  const e = t.change(c, 'finn', cmd('screen', 3)).next;
  assert.equal(r.project(e.adventure, 'map'), sign);
  assert.equal(r.project(e.adventure, 'battle'), null);
  const f = t.change(e, 'finn', cmd('reveal', 4)).next;
  assert.ok(t.view(f, 'tess').adventure.road.live.reveal.includes(truth));
  assert.ok(!JSON.stringify(t.view(f, 'asya')).includes(hint));
  assert.ok(t.change(f, 'finn', { ...finish, rev: 5, clock: 1 }).error);
  const out = t.change(f, 'finn', { ...finish, rev: 5 }).next;
  assert.equal(out.adventure.clock.now, 1110);
  assert.equal(out.adventure.road.live, null);
  assert.equal(out.adventure.road.log[0].outcome, 'Идём дальше');
  assert.deepEqual(out.bags, f.bags);
  assert.deepEqual(out.purse, team.purse);
  assert.equal(out.life, undefined);
  assert.equal(out.adventure.camp, undefined);
  assert.equal(r.project(out.adventure, 'map'), null);
  assert.ok(t.change(out, 'finn', { ...finish, rev: 5 }).error);
  let last = out;
  for (let i = 0; i < 14; i++) {
    const rev = last.adventure.road.seq;
    const a = t.change(last, 'finn', { ...start, rev }).next;
    last = t.change(a, 'finn', { ...finish, rev: rev + 1, clock: 1, minutes: 0 }).next;
  }
  assert.equal(last.adventure.road.log.length, 12);
  assert.ok(!JSON.stringify(last).includes(hint));
  const bad = structuredClone(last);
  bad.adventure.road.log[0].answers.asya.roll = { face: 21, bonus: 1 };
  assert.equal(t.valid(bad), false);
}
const click = (x, s) => x.locator(s).first().click();
const rd = (x, k) => click(x, '.road [data-road-' + k + ']');
const enter = (x, prefix = '') => click(x, prefix + '[data-road-open]');
const leave = (x) => rd(x, 'close');
const close = (x) => click(x, '[data-dismiss]');
const see = (x, label) =>
  expect(x.locator('dialog.road[open]')).toContainText(label, { timeout: 9500 });
const accept = (x) => x.once('dialog', (d) => d.accept());
const dismiss = (x) => x.once('dialog', (d) => d.dismiss());
const submit = async (x) => {
  await rd(x, 'publish');
  await expect(x.locator('[data-road-form]')).toHaveCount(0, { timeout: 6500 });
};
async function restore(x, data) {
  await load(x, data, true);
  await Promise.all([x.waitForEvent('load'), click(x, '[data-restore]')]);
}
async function fit(x) {
  assert.ok(
    await x.evaluate(() => {
      const root = document.querySelector('dialog.road');
      return (
        document.documentElement.scrollWidth <= innerWidth &&
        root.scrollWidth <= root.clientWidth + 1 &&
        [...root.querySelectorAll('button,input,select,summary,textarea')].every(
          (b) => !b.offsetHeight || b.offsetHeight >= 44,
        )
      );
    }),
  );
}
async function standalone(x, sheet) {
  await x.goto(sheet.href);
  await enter(x);
  await expect(x.locator('[data-road-draw]')).toHaveCount(0);
  await rd(x, 'new');
  await expect(x.locator('[data-road-publish]')).toBeDisabled();
  await x.fill('.road [name=sign]', '<b>Следы</b>\nна песке');
  await fit(x);
  await leave(x);
  await x.reload();
  await open(x, false);
  await expect(x.locator('[data-export]')).toBeDisabled();
  await click(x, '[data-pending] button');
  await expect(x.locator('.road [name=sign]')).toHaveValue('<b>Следы</b>\nна песке');
  await submit(x);
  await see(x, '<b>Следы</b> на песке');
  await expect(x.locator('.rd-clue h3 b')).toHaveCount(0);
  await expect(x.locator('[data-road-screen],[data-road-reveal]')).toHaveCount(0);
  await rd(x, 'act="0"');
  await see(x, 'Действие записано');
  await rd(x, 'roll=asya');
  await see(x, 'Бросок учтён');
  await fit(x);
  await leave(x);
  await open(x, false);
  const save = await download(x);
  assert.equal(save.version, 19);
  const state = save.data.extras.sheetAdventure.road;
  assert.ok(state.live.answers.asya.roll.face > 0);
  await load(x, { ...save, version: 18 }, false);
  const bad = structuredClone(save);
  bad.data.extras.sheetAdventure.road.guide = guide;
  await load(x, bad, false);
  await restore(x, save);
  await enter(x);
  await expect(x.locator('.road [data-road-result]')).toBeVisible();
  await rd(x, 'end');
  await rd(x, 'summary="2"');
  await x.fill('.road [name=minutes]', '1450');
  await expect(x.locator('[data-road-publish]')).toBeDisabled();
  await x.fill('.road [name=minutes]', '480');
  await fit(x);
  accept(x);
  await submit(x);
  await see(x, 'День 2 · 02:00');
  await rd(x, 'log');
  await see(x, 'Обошли стороной');
  await see(x, 'Осмотреться');
  await fit(x);
}
async function publish(dm) {
  await dm.selectOption('[data-road-pick]', '4');
  await rd(dm, 'choose');
  await dm.fill('.road [name=sign]', sign);
  await dm.fill('.road [name=truth]', truth);
  await dm.fill('.road [name=hint]', hint);
  await submit(dm);
  await see(dm, hint);
}
async function linked(dm, entry) {
  await dm.goto(entry.href);
  const next = dm.waitForEvent('popup');
  await dm.getByRole('button', { name: 'Лист игрока' }).click();
  const p = await next;
  const popup = dm.waitForEvent('popup');
  await click(dm, '[data-action=cast]');
  await click(dm, '[data-kind=map]');
  await click(dm, '[data-project]');
  const tv = await popup;
  await close(dm);
  await click(dm, '[data-action=desk]');
  await enter(dm);
  await rd(dm, 'draw');
  await expect(dm.locator('.road [name=truth]')).not.toHaveValue('');
  await rd(dm, 'discard');
  await publish(dm);
  await enter(p);
  await see(p, sign);
  await expect(p.locator('.road')).not.toContainText(truth);
  await rd(p, 'roll=asya');
  await see(dm, 'd20 · ');
  await expect(tv.locator('#road-screen')).toBeHidden();
  accept(dm);
  await rd(dm, 'screen');
  await expect(tv.locator('#road-screen')).toHaveText(sign);
  accept(dm);
  await rd(dm, 'reveal');
  await see(p, truth);
  await expect(p.locator('.road')).not.toContainText(hint);
  await rd(dm, 'end');
  await rd(dm, 'summary="1"');
  accept(dm);
  await submit(dm);
  await see(p, 'Договорились');
  await expect(tv.locator('#road-screen')).toBeHidden();
  await tv.close();
  await p.close();
}
async function network({ dm, p, q, tv, device, table }, entry) {
  const frames = [];
  let revealed = false,
    screen = false;
  function trace(x, role) {
    x.on('response', (res) => {
      if (!res.url().endsWith('/link')) return;
      const meta = { role, revealed, screen };
      frames.push(
        res
          .text()
          .then((text) => ({ ...meta, text }))
          .catch(() => null),
      );
    });
  }
  trace(p, 'Ася');
  trace(q, 'Финн');
  trace(tv, 'tv');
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
  await close(dm);
  await b('[data-action=cast]');
  await b('[data-kind=map]');
  await b('[data-project]');
  await expect(tv.locator('.frame-map')).toBeVisible();
  await close(dm);
  await b('[data-action=desk]');
  await b('[data-mode=chart]');
  await enter(dm);
  await click(q, '[data-open-chart]');
  await enter(q, '#panel ');
  await publish(dm);
  await see(q, sign);
  await enter(p);
  await see(p, sign);
  await fit(q);
  await expect(p.locator('[data-road-end],[data-road-reveal],[data-road-roll=finn]')).toHaveCount(
    0,
  );
  await expect(p.locator('.road')).not.toContainText('Засада');
  await expect(tv.locator('#road-screen')).toBeHidden();
  await p.fill('.road [name=action]', 'Проверяю кусты');
  await rd(q, 'act="1"');
  await see(p, 'Финн · В укрытие');
  await expect(p.locator('.road [name=action]')).toHaveValue('Проверяю кусты');
  await click(p, '[data-road-reply] button');
  await see(dm, 'Проверяю кусты');
  await Promise.all([rd(p, 'act="3"'), rd(q, 'act="2"')]);
  await see(dm, 'Ася · Обойти');
  await see(dm, 'Финн · Переговоры');
  let lost = false;
  await p.route('**/link', async (request) => {
    if (!lost && request.request().postDataJSON().action === 'trade') {
      await request.fetch();
      lost = true;
    }
    return lost ? request.abort() : request.continue();
  });
  await Promise.all([rd(p, 'roll=asya'), rd(q, 'roll=finn')]);
  await see(p, 'Нет связи');
  await expect(p.locator('[data-road-roll=asya]')).toBeDisabled();
  await expect(dm.locator('.road output')).toHaveCount(2, { timeout: 9500 });
  await p.unroute('**/link');
  await expect(p.locator('[data-road-result]')).toBeVisible({ timeout: 9500 });
  await expect(p.locator('[data-road-roll]')).toHaveCount(0);
  const total = await p.locator('[data-road-result]').innerText();
  await see(dm, total);
  const z = await device(360, 740);
  trace(z, 'Тэс');
  await join(z, code);
  await click(z, '[data-hero=tess]');
  await enter(z);
  await see(z, total);
  await expect(z.locator('.road')).not.toContainText(truth);
  dismiss(dm);
  await rd(dm, 'reveal');
  await expect(dm.locator('[data-road-reveal]')).toBeVisible();
  screen = true;
  accept(dm);
  await rd(dm, 'screen');
  await expect(tv.locator('#road-screen')).toHaveText(sign);
  await leave(dm);
  await close(dm);
  await open(dm, true);
  const saved = await download(dm);
  assert.equal(saved.version, 19);
  const s = saved.data.extras.inventory.adventure.road;
  assert.equal(s.guide.hint, hint);
  assert.equal(s.seq, 8);
  assert.equal(s.live.reveal, '');
  const other = await device(1280, 800, true);
  await other.goto(entry.href);
  await open(other, true);
  const bad = structuredClone(saved);
  bad.data.extras.inventory.adventure.road.live.answers.finn.roll.face = 42;
  await load(other, bad, false);
  await restore(other, saved);
  await click(other, '[data-action=desk]');
  await enter(other);
  await see(other, hint);
  await see(other, total);
  await close(dm);
  await b('[data-action=desk]');
  await enter(dm);
  revealed = true;
  accept(dm);
  await rd(dm, 'reveal');
  await see(z, truth);
  await see(q, truth);
  await expect(tv.locator('#road-screen')).toHaveText(sign);
  await b('.road details:has([data-road-fight]) summary');
  await rd(dm, 'fight');
  await expect(dm.locator('[data-private-now]')).toBeVisible();
  await expect(tv.locator('.frame-map')).toBeVisible();
  await enter(dm, '[data-roster] ');
  await see(dm, truth);
  await rd(dm, 'end');
  await rd(dm, 'summary="2"');
  await rd(dm, 'delay="30"');
  await rd(z, 'act="4"');
  await see(dm, 'Встреча изменилась');
  await expect(dm.locator('[data-road-publish]')).toBeDisabled();
  await rd(dm, 'sync');
  await expect(dm.locator('.road [name=outcome]')).toHaveValue('Обошли стороной');
  dismiss(dm);
  await rd(dm, 'publish');
  await see(dm, '18:00');
  accept(dm);
  await submit(dm);
  for (const x of [dm, p, q, z]) await see(x, '18:30');
  await expect(tv.locator('#road-screen')).toBeHidden({ timeout: 9500 });
  await rd(p, 'log');
  await see(p, 'Тэс · Помочь');
  await see(p, total);
  const captures = (await Promise.all(frames)).filter(Boolean);
  for (const role of ['Ася', 'Финн', 'Тэс', 'tv'])
    assert.ok(captures.some((f) => f.role === role && f.text.includes(sign)));
  assert.ok(
    !captures.some(
      (f) =>
        f.text.includes(hint) ||
        (!f.revealed && f.text.includes(truth)) ||
        (f.role === 'tv' &&
          (f.text.includes(truth) ||
            f.text.includes('Проверяю кусты') ||
            f.text.includes('"adventure"') ||
            (!f.screen && f.text.includes(sign)))),
    ),
  );
}
export async function checkRoad(browser, entry, player) {
  const { launch } = await import(new URL('lighthouse.mjs', entry).href);
  protocol();
  await withDevices(launch, browser, [hint], async (devices) => {
    await standalone(await devices.device(320, 568, true), player);
    await linked(await devices.device(1200, 800, true), entry);
    await network(devices, entry);
  });
}
