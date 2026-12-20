/* global document, innerWidth -- isolated browser callbacks */
import assert from 'node:assert/strict';
import { expect } from '@playwright/test';
import { withDevices } from './verify-devices.mjs';
import { open, download, load } from './verify-backup.mjs';

const privateText = 'Невысказанная догадка о смотрителе',
  draft = 'Пока только черновик';
const name = 'Капитан Руна Чайная',
  promise = 'Вернуть фонарь',
  place = 'Рыбацкая пристань';
function protocol() {
  const t = globalThis.TradeRules,
    r = globalThis.ContactRules;
  const zero = t.fresh(Object.fromEntries(r.heroes.map((id) => [id, { keepsake: id }])));
  const add = {
    type: 'contact',
    op: 'person',
    id: 0,
    rev: 0,
    name,
    source: 'runa',
    place,
    about: 'Капитан',
    tone: 'trust',
    why: 'Спасли корабль',
  };
  const deal = {
    type: 'contact',
    op: 'deal',
    id: 0,
    rev: 0,
    person: 1,
    text: promise,
    side: 'us',
    hero: 'asya',
    due: 'Утром',
  };
  const visit = { type: 'contact', op: 'visit', id: 0, rev: 0, person: 1, text: 'Новости', place };
  const mark = { type: 'contact', op: 'status', id: 2, rev: 2, state: 'done' };
  const token = 'f'.repeat(32),
    second = 'a'.repeat(32);
  for (const change of [
    add,
    { ...deal, by: 'dm' },
    { ...visit, secret: 'x' },
    { ...deal, side: 'dm' },
    { ...deal, hero: 'unknown' },
    { ...deal, text: ' ' },
    { ...visit, place: 'я'.repeat(101) },
    { ...mark, state: 'lost' },
    { ...mark, rev: 1 },
    null,
  ]) {
    assert.equal(t.command(change), false);
  }
  const base = t.change(zero, 'finn', add).next;
  assert.equal(base.contacts.people[0].by, 'dm');
  assert.equal(t.change(base, 'asya', { ...add, name: 'Неверное имя' }).error, 'contactName');
  assert.equal(
    t.change(base, 'asya', { ...add, source: '', name: 'КАПИТАН  РУНА чайная' }).error,
    'contactName',
  );
  assert.equal(t.change(base, 'asya', { ...deal, person: 7 }, token).error, 'contactMissing');
  const a = t.change(base, 'asya', deal, token).next;
  assert.equal(t.change(a, 'asya', deal, token).next, a);
  assert.equal(t.change(a, 'finn', deal, second).error, 'contactSame');
  const b = t.change(a, 'finn', visit, second).next;
  const remove = { type: 'contact', op: 'remove', id: 1, rev: 1 };
  for (const c of [
    remove,
    { ...remove, id: 2, rev: 2 },
    { ...deal, id: 2, rev: 2, text: '!' },
    { ...mark, state: 'void' },
  ]) {
    assert.equal(t.change(b, 'tess', c, token).error, 'contactAccess');
  }
  assert.equal(t.change(b, 'finn', remove).error, 'contactStale');
  const c = t.change(b, 'tess', mark, token).next;
  assert.equal(t.change(c, 'finn', mark).error, 'contactStale');
  assert.equal(t.view(c, 'asya').contacts.entries[1].editor, 'tess');
  assert.equal(t.view(c, 'finn').contacts.entries[1].by, 'asya');
  const attitude = t.change(c, 'finn', { ...add, id: 1, rev: 1, tone: 'wary' }).next;
  assert.equal(attitude.contacts.people[0].past[0].tone, 'trust');
  const money = t.change(attitude, 'asya', { type: 'coins', why: 'Улов', delta: 30 }).next;
  assert.deepEqual(money.contacts, attitude.contacts);
  const { people, entries } = money.contacts;
  for (const change of [
    { seq: 9 },
    { hidden: 1 },
    { people: [] },
    { people: [{ ...people[0], by: 'tess' }] },
    { people: [...people, ...people] },
    { people: [{ ...people[0], tone: 'secret' }] },
    { people: [{ ...people[0], past: [{ secret: 1 }] }] },
    { entries: [{ ...entries[1], person: 7 }] },
    { entries: [{ ...entries[1], editor: 'fake' }] },
    { entries: [{ ...entries[1], state: 'hidden' }] },
    { entries: [{ ...entries[0], secret: 1 }] },
  ])
    assert.equal(t.valid({ ...money, contacts: { ...money.contacts, ...change } }), false);
  const cleared = t.change(money, 'finn', { ...remove, rev: 5 }).next;
  assert.deepEqual(cleared.contacts, { seq: 6, people: [], entries: [] });
  assert.equal(cleared.purse.coins, 30);
  assert.equal(zero.contacts, undefined);
}
const click = (x, s) => x.locator(s).first().click();
const close = (x) => click(x, '[data-dismiss]');
const sheet = (x) => click(x, '[data-open-contacts]');
const person = (x) => click(x, '[data-c-person]');
const see = (x, text) => expect(x.locator('.contacts')).toContainText(text, { timeout: 9000 });
const field = (x, k, value) => x.fill('[data-c-form] [name=' + k + ']', value);
const save = async (x) => {
  await click(x, '[data-c-save]');
  await expect(x.locator('[data-c-form]')).toHaveCount(0, { timeout: 9000 });
};
async function restore(x, copy) {
  await load(x, copy, true);
  await Promise.all([x.waitForEvent('load'), click(x, '[data-restore]')]);
}
async function fits(x) {
  const issues = await x.evaluate(() => {
    const box = document.querySelector('.contacts'),
      pane = document.querySelector('#panel');
    return [
      Math.max(
        0,
        document.documentElement.scrollWidth - innerWidth,
        pane.scrollWidth - pane.clientWidth,
        box.scrollWidth - box.clientWidth,
      ),
      [...box.querySelectorAll('button,input,textarea,select,summary')]
        .filter((n) => n.offsetHeight && n.offsetHeight < 44)
        .map((n) => n.tagName + ' ' + n.offsetHeight),
    ];
  });
  assert.deepEqual(issues, [0, []]);
}
async function standalone(x, entry) {
  await x.goto(entry.href);
  await open(x, false);
  const old = await download(x);
  await close(x);
  await sheet(x);
  await click(x, '[data-c-new=person]');
  await field(x, 'name', 'Рыбак <b>Лён</b>');
  await field(x, 'place', place);
  await fits(x);
  await close(x);
  await x.reload();
  await open(x, false);
  await expect(x.locator('[data-export]')).toBeDisabled();
  await click(x, '[data-pending] button');
  await expect(x.locator('[name=name]')).toHaveValue('Рыбак <b>Лён</b>');
  await save(x);
  await see(x, '<b>Лён</b>');
  await click(x, '[data-c-new=deal]');
  await field(x, 'text', 'Я'.repeat(500));
  await fits(x);
  await save(x);
  await fits(x);
  await click(x, '[data-c-state=done]');
  await expect(x.locator('[data-state=done]')).toBeVisible();
  await click(x, '[data-c-state=open]');
  await click(x, '[data-c-back]');
  await x.fill('[data-c-search]', 'лен');
  await expect(x.locator('[data-c-person]')).toHaveCount(1);
  await x.fill('[data-c-search]', 'Никто');
  await expect(x.locator('[data-c-person]')).toHaveCount(0);
  await x.fill('[data-c-search]', '');
  await fits(x);
  await close(x);
  await open(x, false);
  const copy = await download(x);
  assert.equal(copy.version, 13);
  assert.equal(copy.data.extras.sheetContacts.entries[0].state, 'open');
  const broken = structuredClone(copy);
  broken.data.extras.sheetContacts.people = [];
  await load(x, broken, false);
  await restore(x, old);
  await sheet(x);
  await see(x, 'Пока нет знакомых');
  await close(x);
  await open(x, false);
  await restore(x, copy);
  await sheet(x);
  await see(x, 'Лён');
}
async function local(dm, entry) {
  await dm.goto(entry.href);
  const popup = dm.waitForEvent('popup');
  await dm.getByRole('button', { name: 'Лист игрока' }).click();
  const p = await popup;
  await sheet(p);
  await see(p, 'Пока нет знакомых');
  await click(dm, '[data-action=desk]');
  await click(dm, '[data-mode=contacts]');
  await click(dm, '[data-c-from]');
  await save(dm);
  await person(p);
  await click(p, '[data-c-new=visit]');
  await field(p, 'text', 'Видели лодку');
  await save(p);
  await see(dm, 'Видели лодку');
  await see(dm, 'Ася');
  await p.reload();
  await sheet(p);
  await person(p);
  await see(p, 'Видели лодку');
  await close(dm);
  await click(dm, '[data-action=person]');
  await click(dm, '[data-meet]');
  await see(dm, 'Видели лодку');
  await p.close();
}
async function network({ dm, p, q, tv, device, table }, entry) {
  const b = (s) => click(dm, s);
  const join = async (x, code) => {
    await x.goto(table.guest + '#' + code);
    await x.waitForURL('**/*.html');
  };
  const wire = [];
  for (const x of [p, q, tv])
    x.on('response', (res) => {
      if (res.url().endsWith('/link'))
        wire.push(
          res
            .text()
            .then((s) => ({ screen: x === tv, s }))
            .catch(() => null),
        );
    });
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
  await b('[data-lan-back]');
  await b('[data-mode=voyage]');
  await dm.selectOption('[name=subject]', 'contacts/runa');
  await dm.selectOption('[name=tone]', 'trust');
  await dm.fill('[name=reason]', privateText);
  await b('[data-contacts] form button');
  await expect(dm.locator('[data-ledger]')).toContainText(privateText);
  await b('[data-voyage-person]');
  await expect(dm.locator('[name=why]')).toHaveValue('');
  await b('[data-c-form] summary');
  await b('[data-c-copy]');
  await expect(dm.locator('[name=why]')).toHaveValue(privateText);
  await field(dm, 'why', 'Вернули карту');
  await sheet(p);
  await see(p, 'Пока нет знакомых');
  await save(dm);
  await see(p, name);
  await expect(p.locator('[data-c-cast],[data-c-new=person]')).toHaveCount(0);
  await person(p);
  await see(p, 'Вернули карту');
  await sheet(q);
  await person(q);
  await click(p, '[data-c-new=deal]');
  await p.selectOption('[name=hero]', 'asya');
  await field(p, 'due', 'До заката');
  await field(p, 'text', promise);
  await click(q, '[data-c-new=visit]');
  await field(q, 'place', place);
  await field(q, 'text', 'Нашли лодку');
  await Promise.all([save(p), save(q)]);
  await see(dm, place);
  await see(dm, promise);
  await see(q, 'До заката');
  await see(p, 'Нашли лодку');
  await expect(q.locator('[data-state=open] [data-c-edit]')).toHaveCount(0);
  await fits(q);
  await click(p, '[data-state=open] [data-c-edit]');
  await field(p, 'text', draft);
  await b('[data-state=open] [data-c-edit]');
  await field(dm, 'text', 'Вернуть два фонаря');
  await save(dm);
  await see(p, 'Запись уже изменили');
  await expect(p.locator('[name=text]')).toHaveValue(draft);
  await expect(p.locator('[data-c-save]')).toBeDisabled();
  await click(p, '[data-c-latest]');
  await expect(p.locator('[name=text]')).toHaveValue('Вернуть два фонаря');
  await click(p, '[data-c-discard]');
  // Finn polls independently of Asya. A checkmark on the old terms
  // must be rejected, so wait until his seat sees the revised promise.
  await see(q, 'Вернуть два фонаря');
  await click(q, '[data-c-state=done]');
  await expect(q.locator('[data-state=done]')).toContainText('Финн', { timeout: 9000 });
  await expect(p.locator('[data-state=done]')).toContainText('Финн', { timeout: 9000 });
  await b('[data-c-state=open]');
  await expect(dm.locator('[data-state=open]')).toContainText('Вернуть два фонаря');
  await expect(q.locator('[data-state=open]')).toBeVisible({ timeout: 9000 });
  await click(q, '[data-c-new=deal]');
  await field(q, 'text', 'Показать маяк');
  await q.selectOption('[name=side]', 'them');
  await q.route('**/link', (route) => route.abort());
  await see(q, 'Ждём связь');
  await expect(q.locator('[data-c-save]')).toBeDisabled();
  await b('.contact-line [data-c-edit]');
  await dm.selectOption('[name=tone]', 'ally');
  await field(dm, 'why', 'Починили парус');
  await save(dm);
  await see(p, 'Починили парус');
  await q.unroute('**/link');
  await expect(q.locator('[data-c-save]')).toBeEnabled({ timeout: 9000 });
  await expect(q.locator('[name=text]')).toHaveValue('Показать маяк');
  await save(q);
  await see(q, 'Починили парус');
  await click(q, '[data-c-past] summary');
  await see(q, 'Вернули карту');
  await click(p, '[data-c-back]');
  await click(p, '[data-c-tab=open]');
  await see(p, 'Нам обещали');
  await p.fill('[data-c-search]', 'фонаря');
  await expect(p.locator('[data-c-entry]')).toHaveCount(1);
  await close(p);
  await click(p, '#choose-hero');
  await click(p, '[data-exit]');
  const other = await device(375, 812);
  await join(other, code);
  await click(other, '[data-hero=asya]');
  await sheet(other);
  await person(other);
  await see(other, 'Показать маяк');
  await see(other, 'Починили парус');
  await close(dm);
  await open(dm, true);
  const saved = await download(dm);
  assert.equal(saved.version, 13);
  const data = saved.data.extras.inventory.contacts;
  assert.equal(data.people.length, 1);
  assert.equal(data.entries.length, 3);
  assert.equal(data.people[0].past[0].why, 'Вернули карту');
  assert.equal(saved.data.extras.world.contacts.runa.reason, privateText);
  assert.ok(!JSON.stringify(data).includes(privateText));
  await close(dm);
  await b('[data-action=desk]');
  await b('[data-mode=contacts]');
  await b('[data-c-person]');
  await b('.contact-line [data-c-edit]');
  dm.once('dialog', (a) => a.accept());
  await b('[data-c-remove]');
  await see(other, 'Пока нет знакомых');
  await see(q, 'Пока нет знакомых');
  const responses = (await Promise.all(wire)).filter(Boolean);
  assert.ok(responses.some((x) => x.screen) && responses.some((x) => x.s.includes(promise)));
  assert.ok(
    !responses.some(
      (x) =>
        x.s.includes(privateText) ||
        x.s.includes(draft) ||
        x.s.includes('severin') ||
        (x.screen && (x.s.includes('contacts') || x.s.includes(promise))),
    ),
  );
  const restored = await device(1080, 720, true);
  await restored.goto(entry.href);
  await open(restored, true);
  const bad = structuredClone(saved);
  bad.data.extras.inventory.contacts.entries[0].by = 'fake';
  await load(restored, bad, false);
  await load(restored, { ...saved, version: 12 }, false);
  await restore(restored, saved);
  await click(restored, '[data-action=desk]');
  await click(restored, '[data-mode=contacts]');
  await person(restored);
  await see(restored, 'Показать маяк');
}
export async function checkContacts(browser, entry, player) {
  const { launch } = await import(new URL('lighthouse.mjs', entry).href);
  protocol();
  await withDevices(launch, browser, [privateText, draft], async (devices) => {
    await standalone(await devices.device(320, 568, true), player);
    await local(await devices.device(1280, 800, true), entry);
    await network(devices, entry);
  });
}
