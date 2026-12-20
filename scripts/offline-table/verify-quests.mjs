/* global document, innerWidth -- disposable browser profiles */
import assert from 'node:assert/strict';
import { expect } from '@playwright/test';
import { withDevices } from './verify-devices.mjs';
import { open, load, download } from './verify-backup.mjs';

function protocol() {
  const r = globalThis.QuestRules,
    t = globalThis.TradeRules;
  const fresh = t.fresh(Object.fromEntries(r.heroes.map((id) => [id, { keepsake: id }])));
  const task = {
    type: 'quest',
    op: 'task',
    title: 'Сад',
    goals: ['Найти семена', 'Посадить'],
    owner: 'asya',
    id: 0,
    rev: 0,
  };
  const note = {
    type: 'quest',
    op: 'note',
    kind: 'Находка',
    text: 'Три семени',
    task: 1,
    id: 0,
    rev: 0,
  };
  const mark = { type: 'quest', op: 'mark', id: 1, rev: 1, index: 0, done: true };
  const ticket = 'a'.repeat(32);
  for (const change of [
    { by: 'dm' },
    { owner: 'outsider' },
    { title: ' ' },
    { goals: ['Ёлка', 'елка'] },
    { goals: ['x'.repeat(121)] },
    { goals: Array.from({ length: 9 }, (_, i) => String(i)) },
    { done: true },
    { at: 1 },
    { rev: -1 },
  ])
    assert.equal(t.command({ ...task, ...change }), false);
  for (const c of [
    { ...note, kind: 'Мастер' },
    { ...note, text: 'a'.repeat(1201) },
    { ...mark, index: 8 },
    { ...mark, done: 1 },
  ])
    assert.equal(t.command(c), false);
  const start = t.change(fresh, 'finn', task).next;
  assert.equal(start.adventure.tasks[0].by, 'dm');
  const a = t.change(start, 'asya', mark, ticket).next;
  assert.equal(t.change(a, 'asya', mark, ticket).next, a);
  assert.equal(t.change(a, 'finn', mark).error, 'questChanged');
  const b = t.change(a, 'tess', { ...mark, index: 1 }, ticket).next;
  assert.ok(r.done(b.adventure.tasks[0]));
  assert.deepEqual(
    b.adventure.tasks[0].steps.map((s) => s.by),
    ['asya', 'tess'],
  );
  const edit = { ...task, id: 1, rev: 3, goals: ['Посадить', 'Оградить'] };
  assert.equal(t.change(b, 'asya', edit, 'b'.repeat(32)).error, 'questAccess');
  const changed = t.change(b, 'asya', edit).next;
  assert.deepEqual(
    changed.adventure.tasks[0].steps.map((s) => s.done),
    [true, false],
  );
  assert.equal(t.change(changed, 'finn', { ...mark, rev: 2, done: false }).error, 'questChanged');
  const written = t.change(changed, 'asya', note, 'b'.repeat(32)).next;
  const remove = { type: 'quest', op: 'remove', id: 5, rev: 5 };
  assert.equal(t.change(written, 'finn', remove, ticket).error, 'questAccess');
  const removed = t.change(written, 'finn', { ...remove, id: 1, rev: 4 }).next;
  assert.equal(removed.adventure.notes[0].task, 0);
  assert.equal(removed.adventure.notes[0].text, note.text);
  assert.equal(t.change(removed, 'finn', note).error, 'questChanged');
  assert.equal(t.change(removed, 'finn', mark).error, 'questMissing');
  const changedHP = t.change(removed, 'finn', {
    type: 'life',
    op: 'damage',
    amount: 1,
    version: 0,
  }).next;
  assert.deepEqual(changedHP.adventure, removed.adventure);
  assert.equal(t.view(changedHP, 'tess').adventure.notes[0].by, 'asya');
  for (const bad of [
    { ...written.adventure, hidden: 'secret' },
    { ...written.adventure, seq: 999 },
    { ...written.adventure, notes: [{ ...written.adventure.notes[0], task: 2 }] },
  ])
    assert.equal(t.valid({ ...written, adventure: bad }), false);
  assert.equal(fresh.adventure, undefined);
}
const click = (x, s) => x.locator(s).first().click();
const close = (x) => click(x, '[data-dismiss]');
const tab = (x, k) => click(x, '[data-q-tab=' + k + ']');
const text = (x, value) => x.fill('[name=text]', value);
const board = (x) => click(x, '[data-open-quests]');
const confirm = async (x) => {
  await click(x, '[data-q-save]');
  await expect(x.locator('[data-q-work]')).toBeHidden({ timeout: 9000 });
};
const see = (x, s) => expect(x.locator('[data-q-list]')).toContainText(s, { timeout: 9000 });
const step = (x, i) => click(x, '[data-q-step="' + i + '"]');
async function restore(x, copy) {
  await load(x, copy, true);
  await Promise.all([x.waitForEvent('load'), click(x, '[data-restore]')]);
}
async function fits(x) {
  const errors = await x.evaluate(() => {
    const box = document.querySelector('.quests'),
      pane = document.querySelector('#panel');
    return [
      Math.max(
        0,
        document.documentElement.scrollWidth - innerWidth,
        pane.scrollWidth - pane.clientWidth,
        box.scrollWidth - box.clientWidth,
      ),
      [...box.querySelectorAll('button,input,textarea,select')].filter(
        (b) => b.offsetWidth && (b.offsetHeight < 44 || b.offsetWidth < 44),
      ).length,
    ];
  });
  assert.deepEqual(errors, [0, 0]);
}
async function offline(x, entry) {
  await x.goto(entry.href);
  await click(x, '[data-hp="-1"]');
  await expect(x.locator('#hero-hp')).toHaveText('23 / 24');
  await open(x, false);
  const old = await download(x);
  assert.equal(old.version, 9);
  await close(x);
  await board(x);
  await click(x, '[data-q-new]');
  await x.fill('[name=title]', 'Найти ключи');
  await x.fill('[name=goals]', 'Замок\nзамок');
  await expect(x.locator('[data-q-save]')).toBeDisabled();
  await x.fill('[name=goals]', '');
  await fits(x);
  await close(x);
  await x.reload();
  await open(x, false);
  await expect(x.locator('[data-export]')).toBeDisabled();
  await click(x, '[data-pending] button');
  await expect(x.locator('[name=title]')).toHaveValue('Найти ключи');
  await confirm(x);
  await step(x, 0);
  await see(x, 'Готово');
  await step(x, 0);
  await see(x, 'В работе');
  await click(x, '[data-q-add]');
  await text(x, 'Старый ключ');
  await confirm(x);
  await click(x, '[data-q-edit]');
  await text(x, 'Медный ключ');
  await confirm(x);
  await see(x, 'Медный ключ');
  await close(x);
  await open(x, false);
  const copy = await download(x);
  assert.equal(copy.version, 11);
  assert.equal(copy.data.extras.sheetAdventure.notes[0].text, 'Медный ключ');
  const bad = structuredClone(copy);
  bad.data.extras.sheetAdventure.tasks[0].steps[0].rev = 99;
  await load(x, bad, false);
  await restore(x, old);
  await board(x);
  await see(x, 'Пока нет заданий');
  await close(x);
  await open(x, false);
  await restore(x, copy);
  await board(x);
  await see(x, 'Найти ключи');
  await tab(x, 'notes');
  await see(x, 'Медный ключ');
  await click(x, '[data-q-link]');
  await click(x, '[data-q-edit]');
  x.once('dialog', (d) => d.accept());
  await click(x, '[data-q-remove]');
  await see(x, 'Пока нет заданий');
  await tab(x, 'notes');
  await see(x, 'Медный ключ');
  await expect(x.locator('[data-q-link]')).toHaveCount(0);
}

const dmSecret = 'КЛЮЧ МАСТЕРА';
const personal = 'ОБЕЩАНИЕ АСИ';
const publicTitle = 'Починить <лодку>';
async function network({ dm, p, q, tv, table, device }, entry) {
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
  const screen = await dm.locator('[data-code=tv]').innerText();
  await Promise.all([join(p, code), join(q, code), join(tv, screen)]);
  await click(p, '[data-hero=asya]');
  await click(q, '[data-hero=finn]');
  await b('[data-lan-back]');
  await b('[data-mode=evening]');
  await dm.fill('[data-task] input', dmSecret);
  await b('[data-task] button');
  await b('[data-q-copy]');
  await expect(dm.locator('[name=title]')).toHaveValue(dmSecret);
  await dm.fill('[name=title]', publicTitle);
  await dm.fill('[name=goals]', 'Парус\nМачта\nК причалу');
  await dm.selectOption('[name=owner]', 'asya');
  await fits(dm);
  await confirm(dm);
  await Promise.all([board(p), board(q)]);
  await see(q, publicTitle);
  await see(p, publicTitle);
  await expect(q.locator('[data-q-edit]')).toHaveCount(0);
  await fits(q);
  await Promise.all([step(p, 0), step(q, 1)]);
  for (const x of [dm, p, q]) await see(x, '2/3');
  await click(q, '[data-q-add]');
  await text(q, 'Вернуть парус');
  await fits(q);
  await confirm(q);
  await tab(p, 'notes');
  await see(p, 'Вернуть парус');
  await expect(p.locator('[data-q-edit]')).toHaveCount(0);
  await click(p, '[data-q-link]');
  let interrupted = false;
  await p.route('**/link', async (route) => {
    if (!interrupted && route.request().postDataJSON().action === 'trade') {
      await route.fetch();
      interrupted = true;
    }
    return interrupted ? route.abort() : route.continue();
  });
  await step(p, 2);
  await see(dm, 'Готово · 3/3');
  await expect(p.locator('[data-lan-feed]')).toContainText('Нет связи');
  await p.unroute('**/link');
  await see(p, 'Готово · 3/3');
  await tab(q, 'tasks');
  await see(q, 'Готово · 3/3');
  await step(q, 2);
  await see(p, 'В работе · 2/3');
  await tab(p, 'history');
  await see(p, 'Снова в работе');
  await expect(p.locator('.quest-event')).toHaveCount(6);
  await close(p);
  await click(p, '[data-phone-notes]');
  await p.fill('[data-personal-notes] textarea', personal);
  await click(p, '[data-personal-notes] .solid');
  await expect(p.locator('[data-personal-notes] [role=status]')).toHaveText('Сохранено');
  await click(p, '[data-q-personal]');
  await expect(p.locator('.quest-form [name=text]')).toHaveValue(personal);
  await text(p, 'Парус вернули');
  await confirm(p);
  await tab(dm, 'notes');
  await see(dm, 'Парус вернули');
  await tab(q, 'notes');
  await see(q, 'Парус вернули');
  await expect(q.locator('.quests')).not.toContainText(personal);
  await expect(tv.locator('body')).not.toContainText(publicTitle);
  await click(p, '[data-q-edit]');
  await text(p, 'Черновик на телефоне');
  await b('[data-q-edit]');
  await text(dm, 'Парус в порту');
  await confirm(dm);
  await expect(p.locator('[data-q-conflict]')).toContainText('Парус в порту');
  await expect(p.locator('[data-q-save]')).toBeDisabled();
  await expect(p.locator('[name=text]')).toHaveValue('Черновик на телефоне');
  p.once('dialog', (d) => d.accept());
  await click(p, '[data-q-cancel]');
  await see(p, 'Парус в порту');
  await close(p);
  await click(p, '#choose-hero');
  await click(p, '[data-exit]');
  const other = await device(375, 812);
  await join(other, code);
  await click(other, '[data-hero=asya]');
  await board(other);
  await see(other, '2/3');
  await click(other, '[data-q-related]');
  await see(other, 'Вернуть парус');
  await expect(other.locator('[data-q-list]')).not.toContainText('Парус в порту');
  await close(dm);
  await open(dm, true);
  const saved = await download(dm);
  assert.equal(saved.version, 11);
  const data = saved.data.extras.inventory.adventure;
  assert.equal(data.seq, 8);
  assert.equal(data.notes.length, 2);
  assert.deepEqual(
    data.tasks[0].steps.map((s) => s.done),
    [true, true, false],
  );
  assert.ok(!JSON.stringify(data).includes(dmSecret) && !JSON.stringify(saved).includes(personal));
  assert.equal(saved.data.extras.trail.tasks[0].text, dmSecret);
  const restored = await device(1280, 800, true);
  await restored.goto(entry.href);
  await open(restored, true);
  const invalid = structuredClone(saved);
  invalid.data.extras.inventory.adventure.notes[0].by = 'npc';
  await load(restored, invalid, false);
  await load(restored, { ...saved, version: 10 }, false);
  await restore(restored, saved);
  await click(restored, '[data-action=desk]');
  await click(restored, '[data-mode=quests]');
  await see(restored, 'В работе · 2/3');
  await tab(restored, 'notes');
  await see(restored, 'Парус в порту');
}
export async function checkQuests(browser, entry, player) {
  const { launch } = await import(new URL('lighthouse.mjs', entry).href);
  protocol();
  await withDevices(launch, browser, [dmSecret, personal], async (devices) => {
    await offline(await devices.device(320, 568, true), player);
    await network(devices, entry);
  });
}
