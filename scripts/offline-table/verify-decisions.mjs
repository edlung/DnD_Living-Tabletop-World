/* global window, document, innerWidth -- isolated Playwright contexts */
import assert from 'node:assert/strict';
import { expect } from '@playwright/test';
import { open, download, load } from './verify-backup.mjs';
import { withDevices } from './verify-devices.mjs';

const choice = 'Помогли смотрителям без боя';
const effect = 'Смотрители помогли с припасами';
const impact = 'В дороге поделились хлебом с соседями';
const secret = 'Частная заметка о будущем совете';
const privateDraft = 'Только в редакторе игрока';
function protocol() {
  const t = globalThis.TradeRules,
    r = globalThis.DecisionRules;
  const base = t.fresh(Object.fromEntries(r.heroes.map((k) => [k, { keepsake: k }])));
  const write = {
    type: 'decision',
    op: 'write',
    kind: 'decision',
    text: choice,
    place: 'Гавань',
    who: '',
    id: 0,
    rev: 0,
    base: 0,
    parent: 0,
    ref: '',
  };
  const root = { ...write, ref: 's1' };
  const follow = { ...write, kind: 'effect', text: effect, parent: 1, base: 1 };
  const end = { type: 'decision', op: 'close', id: 1, rev: 1, closed: true };
  const erase = { type: 'decision', op: 'remove', id: 1, rev: 1 };
  const token = 'a'.repeat(32),
    other = 'b'.repeat(32);
  for (const c of [
    root,
    end,
    { ...write, who: 'dm' },
    { ...write, by: 'dm' },
    { ...write, confirmed: true },
    { ...write, kind: 'impact' },
    { ...write, text: ' ' },
    { ...write, text: 'д'.repeat(4001) },
    { ...follow, text: 'я'.repeat(1201) },
    { ...follow, parent: 2 },
    { ...follow, secret },
  ])
    assert.equal(t.command(c), false);
  assert.equal(t.command({ ...root, ref: 's37' }, true), false);
  const pending = t.change(base, 'asya', write, token).next;
  assert.equal(pending.decisions.rows[0].confirmed, false);
  assert.equal(t.change(pending, 'asya', follow, other).error, 'decisionParent');
  assert.equal(t.change(pending, 'finn', erase, other).error, 'decisionAccess');
  const a = t.change(base, 'asya', root).next;
  assert.equal(a.decisions.rows[0].ref, 's1');
  assert.equal(t.view(a, 'tess').decisions.rows[0].ref, '');
  assert.equal(t.change(a, 'finn', erase, token).error, 'decisionAccess');
  assert.equal(t.change(a, 'tess', root).error, 'decisionRef');
  assert.equal(
    t.change(a, 'tess', { ...write, text: choice.toUpperCase() }, token).error,
    'decisionSame',
  );
  const b = t.change(a, 'asya', follow, token).next;
  assert.equal(t.change(b, 'asya', follow, token).next, b);
  assert.equal(t.change(b, 'tess', end).error, 'decisionPending');
  assert.equal(t.change(b, 'tess', erase).error, 'decisionLinked');
  const review = { ...follow, id: 2, rev: 2 };
  assert.equal(t.change(b, 'tess', review, other).error, 'decisionAccess');
  const c = t.change(b, 'tess', review).next;
  assert.equal(c.decisions.rows[1].by, 'asya');
  assert.equal(c.decisions.rows[1].confirmed, true);
  assert.equal(t.change(c, 'finn', review).error, 'decisionStale');
  assert.equal(t.change(c, 'asya', { ...review, rev: 3 }, other).error, 'decisionAccess');
  const closed = t.change(c, 'tess', end).next;
  assert.equal(t.change(closed, 'tess', follow, other).error, 'decisionClosed');
  const active = t.change(closed, 'finn', { ...end, closed: false, rev: 4 }).next;
  assert.equal(t.change(active, 'tess', follow, other).error, 'decisionParent');
  const removed = t.change(active, 'tess', { ...erase, id: 2, rev: 3 }).next;
  assert.equal(removed.decisions.rows.length, 1);
  const purse = t.change(c, 'finn', { type: 'coins', why: 'Хлеб', delta: 1 }).next;
  assert.deepEqual(purse.decisions, c.decisions);
  const [v, w] = c.decisions.rows;
  for (const rows of [
    [v, v],
    [w],
    [v, { ...w, parent: 2 }],
    [v, { ...w, ref: 's2' }],
    [{ ...v, editor: 'tess' }],
    [v, { ...w, by: 'chief' }],
    [v, { ...w, kind: 'unknown' }],
    [v, { ...w, at: NaN }],
    [{ ...v, rev: 7 }],
    [{ ...v, secret }],
    [
      { ...v, closed: true },
      { ...w, confirmed: false, editor: 'asya' },
    ],
  ])
    assert.equal(t.valid({ ...c, decisions: { seq: 3, rows } }), false);
  assert.equal(base.decisions, undefined);
}

const click = (x, s) => x.locator(s).first().click();
const close = (x) => click(x, '[data-dismiss]');
const sheet = (x) => click(x, '[data-open-decisions]');
const back = (x) => click(x, '[data-d-back]');
const see = (x, text) => expect(x.locator('.decisions')).toContainText(text, { timeout: 9000 });
const say = (x, s) => x.locator('[data-d-form] textarea').fill(s);
const card = (x, text) => x.locator('[data-d-id]').filter({ hasText: text }).click();
async function send(x) {
  await click(x, '[data-d-save]');
  await expect(x.locator('[data-d-form]')).toHaveCount(0, { timeout: 9000 });
}
async function restore(x, d) {
  await load(x, d, true);
  await Promise.all([x.waitForEvent('load'), click(x, '[data-restore]')]);
}
async function fits(x) {
  assert.ok(
    await x.evaluate(() => {
      const root = document.querySelector('.decisions');
      return (
        document.documentElement.scrollWidth <= innerWidth &&
        root.scrollWidth <= root.clientWidth + 1 &&
        [...root.querySelectorAll('button,summary,textarea,input,select')].every(
          (n) => !n.offsetHeight || n.offsetHeight >= 44,
        )
      );
    }),
  );
}
async function offline(x, url) {
  await x.goto(url.href);
  await click(x, '[data-open-clues]');
  await click(x, '[data-i-new=clue]');
  await x.fill('[name=title]', 'Спичечный коробок');
  await click(x, '[data-i-save]');
  await expect(x.locator('[data-i-form]')).toHaveCount(0);
  await close(x);
  await open(x, false);
  const old = await download(x);
  assert.equal(old.version, 14);
  await close(x);
  await sheet(x);
  await fits(x);
  await click(x, '[data-d-new=decision]');
  const text = 'Лёд <b>проверили</b> ' + 'а'.repeat(3800);
  await say(x, text);
  await x.fill('[name=place]', 'Т'.repeat(120));
  await fits(x);
  await close(x);
  await x.reload();
  await open(x, false);
  await expect(x.locator('[data-export]')).toBeDisabled();
  await click(x, '[data-pending] button');
  await expect(x.locator('[data-d-form] textarea')).toHaveValue(text);
  await send(x);
  await see(x, '<b>проверили</b>');
  await fits(x);
  await click(x, '[data-d-new=impact]');
  await say(x, impact);
  await send(x);
  await click(x, '[data-d-close]');
  await back(x);
  await x.fill('[data-d-search]', 'ЛЕД');
  await x.selectOption('[data-d-filter]', 'waiting');
  await expect(x.locator('[data-d-id]')).toHaveCount(0);
  await x.selectOption('[data-d-filter]', 'closed');
  await see(x, impact);
  await fits(x);
  await close(x);
  await open(x, false);
  const copy = await download(x);
  assert.equal(copy.version, 15);
  assert.deepEqual(copy.data.extras.sheetClues, old.data.extras.sheetClues);
  const invalid = structuredClone(copy);
  invalid.data.extras.sheetDecisions.rows[1].parent = 99;
  await load(x, invalid, false);
  await restore(x, old);
  await sheet(x);
  await see(x, 'Пока решений нет');
  await close(x);
  await open(x, false);
  await restore(x, copy);
  await sheet(x);
  await see(x, impact);
}
async function linked(x, entry) {
  await x.goto(entry.href);
  const popup = x.waitForEvent('popup');
  await x.getByRole('button', { name: 'Лист игрока' }).click();
  const p = await popup;
  await sheet(p);
  await see(p, 'Пока решений нет');
  await click(x, '[data-action=story]');
  await click(x, '[data-tab=quick]');
  await click(x, '[data-d-scene=s1]');
  await say(x, choice);
  await send(x);
  await close(x);
  await expect(x.locator('[data-d-scene=s1]')).toContainText('К решению команды');
  await card(p, choice);
  await click(p, '[data-d-new=effect]');
  await say(p, effect);
  await send(p);
  await click(x, '[data-d-scene=s1]');
  await see(x, effect);
  await click(x, '[data-d-edit="2"]');
  await send(x);
  await expect(p.locator('[data-d-kind=effect]')).toBeVisible();
  await close(x);
  await close(x);
  await click(x, '[data-action=desk]');
  await click(x, '[data-mode=story]');
  await click(x, '[data-recorded]');
  await expect(x.locator('.threads article')).toHaveCount(1);
  await click(x, '[data-d-scene=s1]');
  await expect(x.locator('[data-d-entry]')).toHaveCount(2);
  await p.reload();
  await sheet(p);
  await see(p, effect);
  await p.close();
}
async function network({ dm, p, q, tv, table, device }, entry) {
  const b = (s) => click(dm, s);
  const responses = [];
  for (const x of [p, q, tv])
    x.on('response', (res) => {
      if (res.url().endsWith('/link'))
        responses.push(
          res
            .text()
            .then((text) => ({ screen: x === tv, text }))
            .catch(() => null),
        );
    });
  const join = async (x, code) => {
    await x.goto(table.guest + '#' + code);
    await x.waitForURL('**/*.html');
  };
  await dm.goto(table.book);
  const future = await dm.evaluate(() => {
    const v = window.LighthouseEchoes.festival[0];
    return [v.title, v.result, v.offer, v.letter, window.DMBook.chapters[0].consequences[0].then];
  });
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
  await b('[data-lan-back]');
  await b('[data-link-choice] summary');
  await dm.selectOption('[data-outcome]', '0');
  await expect(dm.locator('[data-link-choice] summary')).toContainText('выбран');
  await close(dm);
  await b('[data-action=journal]');
  await dm.fill('#note', secret);
  await b('.journal [type=submit]');
  await expect(dm.locator('.save-status')).toContainText('сохранена');
  await b('[data-d-scene]');
  await b('.i-private summary');
  await expect(dm.locator('[data-d-form] textarea')).toHaveValue('');
  await b('[data-d-copy="0"]');
  await expect(dm.locator('[data-d-form] textarea')).toHaveValue(secret);
  await sheet(p);
  await see(p, 'Пока решений нет');
  await b('[data-d-cancel]');
  await b('[data-d-from]');
  await b('.i-private summary');
  await b('[data-d-copy="1"]');
  await expect(dm.locator('[data-d-form] textarea')).toHaveValue(/смотрителям/);
  await say(dm, choice);
  await send(dm);
  await sheet(q);
  await see(p, choice);
  await see(q, choice);
  await fits(q);
  await card(p, choice);
  await card(q, choice);
  await expect(q.locator('[data-d-edit],[data-d-close],[data-d-picker],.i-private')).toHaveCount(0);
  await click(p, '[data-d-new=effect]');
  await say(p, effect);
  await click(q, '[data-d-new=impact]');
  await say(q, 'Снова встретились в пути');
  await fits(q);
  await Promise.all([send(p), send(q)]);
  await see(dm, effect);
  await expect(dm.locator('[data-d-kind=pending]')).toHaveCount(2, { timeout: 9000 });
  await expect(dm.locator('[data-d-close]')).toHaveCount(0);
  await click(p, '[data-d-edit]');
  await say(p, privateDraft);
  const first = dm.locator('[data-d-entry]').filter({ hasText: effect });
  await first.locator('[data-d-edit]').click();
  await say(dm, effect + ' и водой');
  await send(dm);
  await see(p, 'Изменить можно');
  await expect(p.locator('[data-d-save]')).toBeDisabled();
  await expect(p.locator('[data-d-form] textarea')).toHaveValue(privateDraft);
  await click(p, '[data-d-cancel]');
  await see(p, effect + ' и водой');
  await dm.locator('[data-d-entry]').filter({ hasText: 'в пути' }).locator('[data-d-edit]').click();
  dm.once('dialog', (d) => d.accept());
  await b('[data-d-remove]');
  await expect(q.locator('[data-d-entry]')).toHaveCount(2, { timeout: 9000 });
  await click(q, '[data-d-new=impact]');
  await say(q, impact);
  await q.route('**/link', (route) => route.abort());
  await see(q, 'Ждём связь');
  await expect(q.locator('[data-d-save]')).toBeDisabled();
  await b('[data-d-edit="1"]');
  await say(dm, choice + ' в гавани');
  await send(dm);
  await q.unroute('**/link');
  await see(q, 'Решение изменилось');
  await expect(q.locator('[data-d-form] textarea')).toHaveValue(impact);
  await expect(q.locator('[data-d-save]')).toBeDisabled();
  await click(q, '[data-d-keep]');
  await send(q);
  await see(dm, impact);
  await dm.locator('[data-d-entry]').filter({ hasText: impact }).locator('[data-d-edit]').click();
  await send(dm);
  await b('[data-d-close]');
  await see(p, 'Завершено');
  await see(q, 'Завершено');
  await expect(q.locator('[data-d-new]')).toHaveCount(0);
  await fits(q);
  await b('[data-d-close]');
  await expect(q.locator('[data-d-new=impact]')).toBeVisible({ timeout: 9000 });
  await close(p);
  await click(p, '#choose-hero');
  await click(p, '[data-exit]');
  const next = await device(375, 812);
  await join(next, code);
  await click(next, '[data-hero=asya]');
  await sheet(next);
  await see(next, impact);
  await card(next, choice);
  await see(next, effect);
  await close(dm);
  await open(dm, true);
  const copy = await download(dm);
  assert.equal(copy.version, 15);
  const d = copy.data.extras.inventory.decisions;
  assert.equal(d.rows.length, 3);
  assert.equal(d.rows[0].ref, 's1');
  assert.ok(!JSON.stringify(d).includes(privateDraft));
  const parsed = (await Promise.all(responses)).filter(Boolean);
  assert.ok(parsed.some((v) => v.screen) && parsed.some((v) => v.text.includes(impact)));
  assert.ok(
    !parsed.some(
      ({ text, screen }) =>
        [...future, secret, privateDraft, '"ref":"s1"'].some((s) => text.includes(s)) ||
        (screen && ['"decisions"', choice, effect, impact].some((s) => text.includes(s))),
    ),
  );
  const a = await device(1280, 800, true);
  await a.goto(entry.href);
  await open(a, true);
  const bad = structuredClone(copy);
  bad.data.extras.inventory.decisions.rows[2].editor = 'finn';
  await load(a, bad, false);
  await load(a, { ...copy, version: 14 }, false);
  await restore(a, copy);
  await click(a, '[data-action=desk]');
  await click(a, '[data-mode=decisions]');
  await click(a, '[data-d-from]');
  await see(a, effect);
  await see(a, impact);
}
export async function checkDecisions(browser, entry, player) {
  const { launch } = await import(new URL('lighthouse.mjs', entry).href);
  protocol();
  await withDevices(launch, browser, [privateDraft], async (devices) => {
    await offline(await devices.device(320, 568, true), player);
    await linked(await devices.device(1280, 800, true), entry);
    await network(devices, entry);
  });
}
