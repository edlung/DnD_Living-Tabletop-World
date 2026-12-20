/* global document, innerWidth -- isolated Playwright pages. */
import assert from 'node:assert/strict';
import { expect } from '@playwright/test';
import { open, download, load } from './verify-backup.mjs';
import { withDevices } from './verify-devices.mjs';

const draft = 'Тайный лагерь на отмели',
  place = 'У старого маяка',
  supply = 'Свёрток с яблоками',
  secret = 'Ночной гость с письмом';
function protocol() {
  const t = globalThis.TradeRules,
    r = globalThis.CampRules;
  const team = t.fresh(Object.fromEntries(r.ids.map((k) => [k, { keepsake: k }])));
  const plan = {
    kind: 'long',
    place,
    minutes: 480,
    members: ['finn', 'tess'],
    food: 1,
    water: 1,
    ease: 1,
    recover: true,
  };
  const cmd = (op, rev, data) => ({ type: 'camp', op, rev, ...data });
  const post = cmd('plan', 0, { value: plan });
  const finish = cmd('finish', 1, { clock: 0, quests: 0, weather: 0, versions: [0, 0, 0] });
  const spend = cmd('stock', 1, { food: 2, water: 2, add: false });
  const tired = cmd('fatigue', 1, { members: ['finn'], delta: 1 });
  const watch = cmd('answer', 1, { hero: 'finn', cycle: 1, value: 'watch' });
  const ticket = 'a'.repeat(32);
  for (const c of [post, finish, cmd('cancel', 1)]) {
    assert.equal(t.command(c), false);
    assert.equal(t.change(team, 'asya', c, ticket).error, 'invalid');
  }
  for (const value of [
    { minutes: 0 },
    { minutes: 1441 },
    { food: -1 },
    { water: 1.1 },
    { ease: 7 },
    { members: [] },
    { members: ['asya', 'asya'] },
    { place: 'x'.repeat(101) },
    { place: 'x\ny' },
    { recover: 'yes' },
    { kind: 'manual' },
    { extra: 1 },
  ]) {
    assert.equal(t.command({ ...post, value: { ...plan, ...value } }, true), false);
  }
  const a = t.change(team, 'finn', post).next;
  assert.ok(t.valid(a));
  assert.ok(t.change(a, 'asya', tired, ticket).error);
  assert.ok(t.change(a, 'asya', watch, ticket).error);
  assert.ok(t.change(a, 'asya', { ...watch, hero: 'asya' }, ticket).error);
  for (const c of [spend, finish]) assert.equal(t.change(a, 'finn', c).error, 'campEmpty');
  const b = t.change(a, 'finn', { ...spend, add: true }, ticket).next;
  assert.equal(t.change(b, 'finn', { ...spend, add: true }, ticket).next, b);
  assert.equal(t.change(b, 'finn', spend).error, 'campChanged');
  const c = t.change(b, 'finn', tired, 'b'.repeat(32)).next;
  const d = t.change(c, 'tess', { ...watch, hero: 'tess' }, 'c'.repeat(32)).next;
  assert.equal(t.change(d, 'finn', watch, 'd'.repeat(32)).error, 'campChanged');
  for (const update of [{ clock: 1 }, { quests: 2 }, { weather: 4 }, { versions: [2, 0, 0] }])
    assert.equal(t.change(d, 'finn', { ...finish, rev: 4, ...update }).error, 'campChanged');
  const rest = { ...finish, rev: 4 },
    end = t.change(d, 'finn', rest).next;
  assert.equal(t.change(end, 'finn', rest).error, 'campChanged');
  assert.equal(end.adventure.camp.people.finn.fatigue, 0);
  assert.equal(end.adventure.camp.people.asya.last, null);
  assert.equal(end.adventure.clock.now, 1560);
  assert.deepEqual(end.bags, d.bags);
  assert.deepEqual(end.purse, team.purse);
  assert.equal(end.life, undefined);
  assert.equal(end.adventure.camp.plan, null);
  assert.equal(t.change(end, 'finn', { ...spend, rev: 5 }).error, 'campEmpty');
  const transfer = cmd('pack', 5, { item: 0, count: 1, resource: 'food', version: 0 });
  assert.ok(t.change(end, 'asya', transfer, ticket).error);
  let state = end;
  for (let i = 5; i < 32; i++) {
    state = t.change(state, 'finn', { ...spend, rev: i, add: true }).next;
  }
  assert.equal(state.adventure.camp.log.length, 24);
  assert.equal(state.adventure.camp.log.at(-1).rev, 9);
  const bad = structuredClone(state);
  bad.adventure.camp.people.finn.fatigue = 7;
  assert.equal(t.valid(bad), false);
  assert.ok(r.valid(state.adventure.camp));
}
const click = (x, s) => x.locator(s).first().click();
const cp = (x, k) => click(x, '.camp [data-camp-' + k + ']');
const enter = (x, s = '') => click(x, s + '[data-camp-open]');
const exit = (x) => cp(x, 'close');
const close = (x) => click(x, '[data-dismiss]');
const see = (x, text) =>
  expect(x.locator('dialog.camp[open]')).toContainText(text, { timeout: 9000 });
const go = (x, k) => cp(x, 'go=' + k);
const reply = (x, k, id) => click(x, '[data-camp-reply=' + k + '][data-who=' + id + ']');
const accept = (x) => x.once('dialog', (d) => d.accept());
const power = (x, value) =>
  expect(x.locator('[data-power="0"] output')).toHaveText(value, { timeout: 9000 });
async function publish(x) {
  await cp(x, 'publish');
  await expect(x.locator('[data-camp-form]')).toHaveCount(0);
}
async function restore(x, copy) {
  await load(x, copy, true);
  await Promise.all([x.waitForEvent('load'), click(x, '[data-restore]')]);
}
async function fit(x) {
  assert.ok(
    await x.evaluate(() => {
      const el = document.querySelector('dialog.camp');
      return (
        document.documentElement.scrollWidth <= innerWidth &&
        el.scrollWidth <= el.clientWidth + 1 &&
        [
          ...el.querySelectorAll('button,summary,select,input:not([type=checkbox]),label.cp-check'),
        ].every((b) => b.offsetHeight >= 44) &&
        [...el.querySelectorAll('nav button')].every((b) => b.offsetHeight <= 48)
      );
    }),
  );
}
async function spendPower(x) {
  await click(x, '[data-phone-powers]');
  await power(x, '2 / 2');
  await click(x, '[data-power="0"] [data-use]');
  await power(x, '1 / 2');
}
async function separate(x, url) {
  await x.goto(url.href);
  await spendPower(x);
  await enter(x, '#panel ');
  await go(x, 'stock');
  await cp(x, 'amount="1"');
  await cp(x, 'apply');
  await see(x, 'Запас обновлён');
  await go(x, 'main');
  await cp(x, 'kind=long');
  await x.fill('.camp [name=place]', draft);
  await fit(x);
  await exit(x);
  await x.reload();
  await open(x, false);
  await expect(x.locator('[data-export]')).toBeDisabled();
  await click(x, '[data-pending] button');
  await expect(x.locator('.camp [name=place]')).toHaveValue(draft);
  await x.fill('.camp [name=place]', '<b>Берег</b>');

  await publish(x);
  await see(x, '<b>Берег</b>');
  await expect(x.locator('.camp h3 b')).toHaveCount(0);
  await exit(x);
  await open(x, false);
  const copy = await download(x);
  assert.equal(copy.version, 18);
  await load(x, { ...copy, version: 17 }, false);
  const bad = structuredClone(copy);
  bad.data.extras.sheetAdventure.camp.plan.members = [];
  await load(x, bad, false);
  await restore(x, copy);
  await enter(x);
  await x.evaluate(() => {
    const original = Storage.prototype.setItem;
    Storage.prototype.setItem = function (k, v) {
      if (k.endsWith(':sheetPowers')) {
        Storage.prototype.setItem = original;
        throw Error('quota');
      }
      return original.call(this, k, v);
    };
  });
  accept(x);
  await cp(x, 'finish');
  await see(x, 'Лист не сохранён');
  await exit(x);
  await open(x, false);
  assert.deepEqual(await download(x), copy);
  await close(x);
  await enter(x);
  accept(x);
  await cp(x, 'finish');
  await see(x, 'День 2 · 02:00');
  await exit(x);
  await click(x, '[data-phone-powers]');
  await power(x, '2 / 2');
}
async function linked(dm, entry) {
  await dm.goto(entry.href);
  const next = dm.waitForEvent('popup');
  await dm.getByRole('button', { name: 'Лист игрока' }).click();
  const p = await next;
  await enter(p);
  await cp(p, 'ask=short');
  await see(p, 'Нужен привал');
  await click(dm, '[data-action=desk]');
  await enter(dm);
  await see(dm, 'Нужен привал');
  await cp(dm, 'kind=short');
  await publish(dm);
  await see(p, 'Ответили');
  await cp(p, 'reply=ready');
  await see(dm, 'Ответили · 1 из 3');
  accept(dm);
  await cp(dm, 'cancel');
  await see(p, 'Предложить остановку');
  await see(p, '18:00');
  await p.close();
}
async function network({ dm, p, q, tv, device, table }, entry) {
  const responses = [];
  for (const [x, key] of [
    [p, 'p'],
    [q, 'q'],
    [tv, 'tv'],
  ])
    x.on('response', (res) => {
      if (res.url().endsWith('/link'))
        responses.push(
          res
            .text()
            .then((text) => ({ text, key }))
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
  await b('[data-mode=calendar]');
  await b('[data-cal-add]');
  await dm.fill('[name=title]', secret);
  await b('[data-cal-save]');
  await expect(dm.locator('[data-cal-event]')).toContainText(secret);
  await b('[data-mode=chart]');
  await enter(dm);
  await click(p, '[data-phone-kit]');
  await click(p, '[data-section=new]');
  await p.selectOption('[data-new-item] select', 'supply');
  await p.fill('[data-new-item] [name=title]', supply);
  await p.fill('[data-new-item] [name=amount]', '4');
  await click(p, '[data-new-item] button');
  await expect(p.locator('[data-new-item] [name=title]')).toHaveValue('');
  await click(p, '[data-section=items]');
  await enter(p, '#panel ');
  await expect(p.locator('.camp [name=item]')).toContainText(supply);
  await p.fill('.camp [name=count]', '3');
  // Lose the response after the transfer is accepted. Keep only one debit and credit.
  let lost = false;
  await p.route('**/link', async (r) => {
    if (!lost && r.request().postDataJSON().action === 'trade') {
      await r.fetch();
      lost = true;
    }
    return lost ? r.abort() : r.continue();
  });
  accept(p);
  await cp(p, 'transfer');
  await see(p, 'Нет связи');
  await expect(p.locator('[data-camp-transfer]')).toBeDisabled();
  await expect(dm.locator('.cp-meters')).toContainText('Еда3', { timeout: 9000 });
  await p.unroute('**/link');
  await expect(p.locator('[data-camp-status]')).not.toContainText('Нет связи', { timeout: 9000 });
  await expect(p.locator('.camp [name=item]')).toContainText('× 1', { timeout: 9000 });
  await exit(p);
  await expect(p.locator('[data-stock]').filter({ hasText: supply }).locator('output')).toHaveText(
    '1',
  );
  await close(p);
  await spendPower(p);
  await enter(p, '#panel ');
  await enter(q);
  await cp(q, 'ask=long');
  await see(dm, 'Финн · Нужен ночлег');
  await cp(dm, 'kind=long');
  await dm.fill('.camp [name=place]', draft);
  await expect(p.locator('.camp')).not.toContainText(draft);
  await dm.fill('.camp [name=place]', place);
  await cp(dm, 'time=dawn');
  await publish(dm);
  await see(dm, secret);
  await see(p, place);
  await see(q, place);
  await fit(q);
  await expect(p.locator('[data-camp-finish],[data-camp-edit]')).toHaveCount(0);
  await expect(p.locator('.camp')).not.toContainText(secret);
  await expect(dm.locator('[data-camp-finish]')).toBeDisabled();
  await Promise.all([reply(p, 'watch', 'asya'), reply(q, 'watch', 'finn')]);
  await see(dm, 'Ответили · 2 из 3');
  await see(p, 'Смены дежурных');
  await see(q, 'Ответили · 2 из 3');
  await Promise.all([go(q, 'fatigue'), go(p, 'fatigue')]);
  await expect(p.locator('[data-camp-tired=finn]')).toHaveCount(0);
  await Promise.all([cp(p, 'tired=asya'), cp(q, 'tired=finn')]);
  await see(q, 'Ася · 1 / 6');
  await see(p, 'Финн · 1 / 6');
  await go(q, 'stock');
  await q.fill('.camp [name=water]', '3');
  await cp(q, 'apply');
  await see(q, 'Запас обновлён');
  await expect(dm.locator('[data-camp-finish]')).toBeEnabled({ timeout: 9000 });
  const z = await device(370, 800);
  await join(z, code);
  await click(z, '[data-hero=tess]');
  await enter(z);
  await see(z, place);
  await see(z, 'Ответили · 2 из 3');
  await reply(z, 'ready', 'tess');
  await see(dm, 'Ответили · 3 из 3');
  dm.once('dialog', (d) => d.dismiss());
  await cp(dm, 'finish');
  await see(dm, 'День 1 · 18:00');
  await see(dm, 'Еда · 3 → 0');
  accept(dm);
  await cp(dm, 'finish');
  await Promise.all([dm, p, q, z].map((x) => see(x, 'День 2 · 06:00')));
  await see(p, 'Ася · вы · 0 / 6');
  await exit(p);
  await power(p, '2 / 2');
  await go(q, 'log');
  await see(q, 'Расход · Еда 3 · вода 3');
  await exit(dm);
  await close(dm);
  await open(dm, true);
  const saved = await download(dm);
  assert.equal(saved.version, 18);
  const state = saved.data.extras.inventory,
    stop = state.adventure.camp;
  assert.equal(state.adventure.clock.now, 1800);
  assert.equal(stop.food + stop.water, 0);
  assert.equal(stop.plan, null);
  assert.equal(stop.log.filter((x) => x.text.startsWith('Из рюкзака')).length, 1);
  assert.equal(state.bags.asya.items.find((row) => row.name === supply).count, 1);
  const other = await device(1200, 800, true);
  await other.goto(entry.href);
  await open(other, true);
  const bad = structuredClone(saved);
  bad.data.extras.inventory.adventure.camp.water = -1;
  await load(other, bad, false);
  await restore(other, saved);
  await click(other, '[data-action=desk]');
  await enter(other);
  await go(other, 'log');
  await see(other, place);
  const frames = (await Promise.all(responses)).filter(Boolean);
  for (const who of ['p', 'q', 'tv']) assert.ok(frames.some(({ key }) => key === who));
  assert.ok(frames.some(({ key, text }) => key === 'q' && text.includes(place)));
  assert.ok(
    !frames.some(
      ({ key, text }) =>
        text.includes(draft) ||
        text.includes(secret) ||
        (key !== 'p' && text.includes(supply)) ||
        (key === 'tv' &&
          (text.includes(place) || text.includes('"camp"') || text.includes('"adventure"'))),
    ),
  );
}
export async function checkCamp(browser, entry, player) {
  const { launch } = await import(new URL('lighthouse.mjs', entry).href);
  protocol();
  await withDevices(launch, browser, [draft], async (devices) => {
    await separate(await devices.device(320, 568, true), player);
    await linked(await devices.device(1200, 820, true), entry);
    await network(devices, entry);
  });
}
