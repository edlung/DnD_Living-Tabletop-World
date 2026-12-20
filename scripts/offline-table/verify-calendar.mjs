/* global document, innerWidth -- isolated Playwright contexts */
import assert from 'node:assert/strict';
import { expect } from '@playwright/test';
import { open, load, download } from './verify-backup.mjs';
import { withDevices } from './verify-devices.mjs';

const secret = 'Неожиданный гость за маяком',
  title = 'Доставить письмо',
  meeting = 'Встреча на причале';
const draft = 'Несохранённое время встречи';
function protocol() {
  const t = globalThis.TradeRules,
    r = globalThis.CalendarRules;
  const base = t.fresh(
    Object.fromEntries(globalThis.QuestRules.heroes.map((k) => [k, { keepsake: k }])),
  );
  const task = { type: 'quest', op: 'task', id: 0, rev: 0, title, owner: '', goals: [] };
  const event = {
    type: 'calendar',
    op: 'event',
    id: 0,
    rev: 0,
    title: meeting,
    at: 1200,
    private: false,
  };
  const move = { type: 'calendar', op: 'set', rev: 0, at: 0 };
  const deadline = { type: 'calendar', op: 'deadline', task: 1, version: 1, rev: 0, at: 0 };
  const undo = { type: 'calendar', op: 'undo', rev: 1 };
  const hidden = { ...event, private: true, title: secret };
  const token = 'a'.repeat(32),
    other = 'b'.repeat(32);
  for (const c of [
    move,
    undo,
    deadline,
    hidden,
    { ...event, by: 'dm' },
    { ...event, at: -1 },
    { ...event, at: 2.5 },
    { ...event, at: r.max + 1 },
    { ...event, title: ' ' },
    { ...event, title: 'т'.repeat(241) },
    { ...event, private: 0 },
    { ...event, id: 1 },
    { ...event, rev: 1 },
  ]) {
    assert.equal(t.command(c), false);
    assert.equal(t.change(base, 'finn', c, token).error, 'invalid');
  }
  const a = t.change(base, 'finn', hidden).next;
  assert.ok(t.valid(a));
  assert.equal(t.view(a, 'asya').adventure.clock.events.length, 0);
  const note = t.change(a, 'asya', event, token).next;
  assert.equal(t.change(note, 'asya', event, token).next, note);
  assert.equal(t.change(note, 'tess', event, other).error, 'timeSame');
  const mark = { type: 'calendar', op: 'mark', id: 2, rev: 2, done: true };
  assert.equal(t.change(note, 'finn', mark, other).error, 'timeAccess');
  const done = t.change(note, 'asya', mark, other).next;
  assert.equal(t.change(done, 'asya', mark, token).error, 'timeStale');
  assert.equal(t.change(done, 'asya', move).error, 'timeStale');
  assert.equal(t.change(done, 'asya', { ...mark, op: 'remove', rev: 3 }).error, 'invalid');
  const trimmed = t.change(
    done,
    'asya',
    { type: 'calendar', op: 'remove', id: 2, rev: 3 },
    token,
  ).next;
  assert.deepEqual(trimmed.adventure.clock.events, a.adventure.clock.events);
  const b = t.change(base, 'asya', move).next;
  assert.equal(b.adventure.clock.now, 0);
  assert.equal(t.change(b, 'asya', undo).next.adventure.clock.now, r.start);
  const start = t.change(base, 'asya', task).next;
  const due = t.change(start, 'asya', deadline).next;
  assert.equal(due.adventure.clock.due[0].at, 0);
  assert.equal(t.change(due, 'finn', deadline).error, 'timeStale');
  const clear = t.change(due, 'finn', { ...deadline, rev: 1, at: null }).next;
  assert.deepEqual(clear.adventure.clock.due, []);
  assert.equal(clear.adventure.tasks.length, 1);
  const remove = t.change(due, 'asya', { type: 'quest', op: 'remove', id: 1, rev: 1 }).next;
  assert.deepEqual(remove.adventure.clock.due, []);
  assert.equal(t.change(remove, 'asya', deadline).error, 'timeTask');
  for (const damage of [
    { now: 0 },
    { events: [null] },
    { due: [{ task: 9, at: 200, rev: 1 }] },
    { last: 300 },
    { tick: 1 },
    { seq: 0 },
    { extra: 'secret' },
  ])
    assert.equal(r.valid({ ...due.adventure.clock, ...damage }, due.adventure.tasks), false);
}

const click = (x, s) => x.locator(s).first().click();
const cal = (x, action) => click(x, '[data-cal-' + action + ']');
const sheet = (x) => click(x, '[data-open-calendar]');
const close = (x) => click(x, '[data-dismiss]');
const see = (x, text) => expect(x.locator('.calendar')).toContainText(text, { timeout: 9000 });
async function confirm(x, action, yes = true) {
  let notice;
  x.once('dialog', async (d) => {
    notice = d.message();
    if (yes) await d.accept();
    else await d.dismiss();
  });
  await cal(x, action);
  assert.ok(notice);
  return notice;
}
async function save(x) {
  await cal(x, 'save');
  await expect(x.locator('[data-cal-form]')).toHaveCount(0, { timeout: 9000 });
}
async function restore(x, d) {
  await load(x, d, true);
  await Promise.all([x.waitForEvent('load'), click(x, '[data-restore]')]);
}
async function fits(x) {
  assert.ok(
    await x.evaluate(() => {
      const root = document.querySelector('.calendar');
      return (
        document.documentElement.scrollWidth <= innerWidth &&
        root.scrollWidth <= root.clientWidth + 1 &&
        [...root.querySelectorAll('button,input,select')].every(
          (n) => !n.offsetHeight || n.offsetHeight >= 44,
        )
      );
    }),
  );
}
async function offline(x, player) {
  await x.goto(player.href);
  await click(x, '[data-open-decisions]');
  await click(x, '[data-d-new=decision]');
  await x.fill('[data-d-form] textarea', 'Идём по берегу');
  await click(x, '[data-d-save]');
  await expect(x.locator('[data-d-form]')).toHaveCount(0);
  await close(x);
  await open(x, false);
  const old = await download(x);
  assert.equal(old.version, 15);
  await close(x);
  await sheet(x);
  await see(x, 'Вечер');
  await cal(x, 'add');
  const text = '<b>Рассвет</b> ' + 'я'.repeat(221);
  await x.fill('[name=title]', text);
  await cal(x, 'day="1"');
  await cal(x, 'hour="06:00"');
  await fits(x);
  await close(x);
  await x.reload();
  await open(x, false);
  await expect(x.locator('[data-export]')).toBeDisabled();
  await click(x, '[data-pending] button');
  await expect(x.locator('[name=title]')).toHaveValue(text);
  await save(x);
  await see(x, '<b>Рассвет</b>');
  await fits(x);
  await confirm(x, 'next');
  await see(x, 'Сейчас');
  await close(x);
  await open(x, false);
  const copy = await download(x);
  assert.equal(copy.version, 16);
  assert.deepEqual(copy.data.extras.sheetDecisions, old.data.extras.sheetDecisions);
  const bad = structuredClone(copy);
  bad.data.extras.sheetAdventure.clock.events[0].private = true;
  await load(x, bad, false);
  await load(x, { ...copy, version: 15 }, false);
  await restore(x, old);
  await sheet(x);
  await see(x, 'Нет предстоящих');
  await close(x);
  await open(x, false);
  await restore(x, copy);
  await sheet(x);
  await see(x, 'День 2 · Утро');
  await see(x, text);
  await cal(x, 'edit');
  await confirm(x, 'remove');
  await see(x, 'Нет предстоящих');
}
async function linked(x, entry) {
  await x.goto(entry.href);
  const popup = x.waitForEvent('popup');
  await x.getByRole('button', { name: 'Лист игрока' }).click();
  const p = await popup;
  await sheet(p);
  await see(p, 'Часы переводит мастер');
  await click(x, '[data-action=story]');
  await click(x, '[data-tab=quick]');
  await click(x, '[data-book-time]');
  await cal(x, 'at="22"');
  await cal(x, 'add');
  await x.fill('[name=title]', secret);
  await save(x);
  await close(x);
  await expect(x.locator('[data-book-time]')).toContainText('22:00');
  await see(p, 'Ночь');
  await expect(p.locator('[data-cal-event]')).toHaveCount(0);
  await cal(p, 'add');
  await p.fill('[name=title]', meeting);
  await save(p);
  await click(x, '[data-book-time]');
  await see(x, meeting);
  await click(x, '[data-mode=quests]');
  await click(x, '[data-q-new]');
  await x.fill('[name=title]', title);
  await click(x, '[data-q-save]');
  await click(x, '[data-q-due]');
  await save(x);
  await see(p, title);
  await p.reload();
  await sheet(p);
  await see(p, title);
  await expect(p.locator('.calendar')).not.toContainText(secret);
  await p.close();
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
            .then((text) => ({ text, screen: x === tv }))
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
  await Promise.all([
    join(p, code),
    join(q, code),
    join(tv, await dm.locator('[data-code=tv]').innerText()),
  ]);
  await click(p, '[data-hero=asya]');
  await click(q, '[data-hero=finn]');
  await expect(dm.locator('[data-member=finn]')).toContainText('На связи');
  await b('[data-lan-back]');
  await b('[data-mode=quests]');
  await b('[data-q-new]');
  await dm.fill('[name=title]', title);
  await b('[data-q-save]');
  await b('[data-q-due]');
  await cal(dm, 'day="1"');
  await cal(dm, 'hour="06:00"');
  await save(dm);
  await cal(dm, 'add');
  await dm.fill('[name=title]', secret);
  await expect(dm.locator('[name=visibility]')).toHaveValue('hidden');
  await cal(dm, 'hour="22:00"');
  await save(dm);
  await sheet(p);
  await sheet(q);
  await see(p, title);
  await see(q, title);
  await fits(q);
  await expect(p.locator('[data-cal-set],[data-cal-mark],[data-cal-deadlines]')).toHaveCount(0);
  await cal(p, 'add');
  await p.fill('[name=title]', meeting);
  await save(p);
  await see(q, meeting);
  await see(dm, meeting);
  await expect(q.locator('[data-cal-edit]')).toHaveCount(0);
  const notice = await confirm(dm, 'at="22"', false);
  assert.ok(notice.includes(secret) && notice.includes(meeting));
  await see(dm, 'Вечер');
  await confirm(dm, 'next');
  await see(p, 'Сейчас');
  await cal(p, 'mark');
  await expect(dm.locator('[data-cal-event]')).toHaveCount(1, { timeout: 9000 });
  await confirm(dm, 'undo');
  await see(p, 'Вечер');
  await p.selectOption('[data-cal-filter]', 'done');
  await see(p, meeting);
  await cal(p, 'mark');
  await see(dm, meeting);
  await confirm(dm, 'at="22"');
  await see(q, 'Просрочено на 3 ч');
  await expect(q.locator('[data-cal-event]')).toHaveCount(1);
  await cal(q, 'task');
  await expect(q.locator('.cal-due')).toContainText('Через 8 ч');
  await confirm(dm, 'at="6"');
  await expect(q.locator('.cal-due')).toContainText('Сейчас', { timeout: 9000 });
  await cal(dm, 'plus="10"');
  await expect(q.locator('.cal-due')).toContainText('Просрочено на 10 мин', { timeout: 9000 });
  await click(q, '[data-q-step]');
  await expect(dm.locator('[data-cal-deadline]')).toHaveCount(0, { timeout: 9000 });
  await click(q, '[data-q-step]');
  await see(dm, title);
  await click(q, '[data-q-due]');
  await see(q, title);
  await cal(q, 'add');
  await q.fill('[name=title]', draft);
  await q.route('**/link', (r) => r.abort());
  await see(q, 'Нет связи');
  await expect(q.locator('[data-cal-save]')).toBeDisabled();
  await cal(dm, 'plus="60"');
  await q.unroute('**/link');
  await see(q, 'Мастер изменил время');
  await expect(q.locator('[name=title]')).toHaveValue(draft);
  await cal(q, 'accept');
  await expect(q.locator('[data-cal-save]')).toBeEnabled();
  await cal(q, 'cancel');
  await see(q, 'День 2 · Утро');
  await dm.selectOption('[data-cal-filter]', 'hidden');
  await see(dm, secret);
  await expect(dm.locator('[data-cal-event]')).toHaveCount(1);
  await close(dm);
  await open(dm, true);
  const copy = await download(dm);
  assert.equal(copy.version, 16);
  const c = copy.data.extras.inventory.adventure.clock;
  assert.equal(c.now, 1870);
  assert.equal(c.due.length, 1);
  assert.equal(c.events.length, 2);
  const parsed = (await Promise.all(responses)).filter(Boolean);
  assert.ok(parsed.some((v) => v.screen) && parsed.some((v) => v.text.includes(meeting)));
  assert.ok(
    !parsed.some(
      ({ text, screen }) =>
        text.includes(secret) ||
        text.includes(draft) ||
        (screen && ['"clock"', meeting, title].some((v) => text.includes(v))),
    ),
  );
  const a = await device(1280, 800, true);
  await a.goto(entry.href);
  await open(a, true);
  const bad = structuredClone(copy);
  bad.data.extras.inventory.adventure.clock.due[0].task = 7;
  await load(a, bad, false);
  await restore(a, copy);
  await click(a, '[data-action=desk]');
  await click(a, '[data-book-time]');
  await see(a, '07:10');
  await see(a, secret);
  await see(a, title);
  await see(a, meeting);
  await cal(a, 'due');
  await confirm(a, 'clear');
  await expect(a.locator('[data-cal-deadline]')).toHaveCount(0);
  await click(a, '[data-mode=quests]');
  await expect(a.locator('[data-q-task]')).toContainText(title);
}

export async function checkCalendar(browser, entry, player) {
  const { launch } = await import(new URL('lighthouse.mjs', entry).href);
  protocol();
  await withDevices(launch, browser, [draft], async (devices) => {
    await offline(await devices.device(320, 568, true), player);
    await linked(await devices.device(1280, 800, true), entry);
    await network(devices, entry);
  });
}
