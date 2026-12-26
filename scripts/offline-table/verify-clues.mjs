/* global document, innerWidth, window -- isolated Playwright profiles */
import assert from 'node:assert/strict';
import { expect } from '@playwright/test';
import { withDevices } from './verify-devices.mjs';
import { open, download, load } from './verify-backup.mjs';

const hidden = 'Секретный план следующего хода',
  privateDraft = 'Черновик о метках на стекле';
const receipt = 'Квитанция праздника',
  question = 'Загадка · Фонарная Гавань',
  answer = 'Повторяется весь вечер';
const theory = 'Может быть, часы спешат?',
  note = 'На пироге осталась крошка';
function protocol() {
  const t = globalThis.TradeRules,
    r = globalThis.ClueRules;
  const base = t.fresh(Object.fromEntries(r.heroes.map((k) => [k, { keepsake: k }])));
  const seed = {
    type: 'clue',
    op: 'write',
    id: 0,
    rev: 0,
    kind: 'mystery',
    ref: 'q1',
    title: question,
    place: 'Гавань',
    text: 'Что повторяется?',
    links: [],
  };
  const add = { ...seed, ref: '', title: theory, kind: 'theory', links: [1] };
  const solve = { type: 'clue', op: 'solve', id: 1, rev: 1, answer };
  const erase = { type: 'clue', op: 'remove', id: 1, rev: 1 };
  const token = 'b'.repeat(32),
    other = 'c'.repeat(32);
  for (const c of [
    seed,
    solve,
    { ...add, kind: 'clue' },
    { ...add, kind: 'hint' },
    { ...add, kind: 'mystery' },
    { ...add, ref: 'q1' },
    { ...add, title: ' ' },
    { ...add, answer },
    { ...add, by: 'dm' },
    { ...add, links: [1, 1] },
    { ...add, links: [-2] },
    { ...add, links: [{}] },
    { ...add, text: 'а'.repeat(901) },
  ])
    assert.equal(t.command(c), false);
  const a = t.change(base, 'tess', seed).next;
  assert.equal(a.clues.rows[0].ref, 'q1');
  assert.equal(t.view(a, 'tess').clues.rows[0].ref, '');
  assert.equal(t.change(a, 'tess', seed).error, 'clueSame');
  assert.equal(t.change(a, 'asya', erase, token).error, 'clueAccess');
  assert.equal(t.change(a, 'asya', { ...add, links: [7] }, token).error, 'clueLink');
  const b = t.change(a, 'asya', add, token).next;
  assert.equal(t.change(b, 'asya', add, token).next, b);
  assert.equal(t.change(b, 'finn', { ...add, id: 2, rev: 2 }, token).error, 'clueAccess');
  assert.equal(
    t.change(b, 'finn', { ...add, title: theory.toUpperCase() }, token).error,
    'clueSame',
  );
  const c = t.change(b, 'finn', solve).next;
  assert.equal(t.change(c, 'finn', solve).error, 'clueStale');
  assert.equal(t.view(c, 'tess').clues.rows[1].answer, answer);
  const accepted = t.change(c, 'finn', { ...add, id: 2, rev: 2, kind: 'clue' }).next;
  assert.equal(accepted.clues.rows[0].by, 'asya');
  assert.equal(t.change(accepted, 'asya', { ...add, id: 2, rev: 4 }, other).error, 'clueAccess');
  const removed = t.change(accepted, 'tess', { ...erase, rev: 3 }).next;
  assert.equal(removed.clues.rows.length, 1);
  assert.deepEqual(removed.clues.rows[0].links, []);
  const purse = t.change(removed, 'finn', { type: 'coins', why: 'Шнур', delta: 3 }).next;
  assert.deepEqual(purse.clues, removed.clues);
  const rows = c.clues.rows;
  for (const patch of [
    { seq: 8 },
    { secret: hidden },
    { rows: [rows[0]] },
    { rows: [...rows, rows[0]] },
    ...[
      { answer },
      { by: 'ghost' },
      { links: [2] },
      { links: [8] },
      { secret: hidden },
      { ref: 'q4' },
      { rev: 99 },
    ].map((x) => ({ rows: [{ ...rows[0], ...x }, rows[1]] })),
    { rows: [rows[0], { ...rows[1], editor: 'asya' }] },
  ])
    assert.equal(t.valid({ ...c, clues: { ...c.clues, ...patch } }), false);
  assert.equal(base.clues, undefined);
}
const click = (x, s) => x.locator(s).first().click();
const close = (x) => click(x, '[data-dismiss]');
const sheet = (x) => click(x, '[data-open-clues]');
const field = (x, k, s) => x.fill('[data-i-form] [name=' + k + ']', s);
const see = (x, text) => expect(x.locator('.investigation')).toContainText(text, { timeout: 9000 });
const card = (x, s) => x.locator('[data-i-id]').filter({ hasText: s }).first().click();
const back = (x) => click(x, '[data-i-back]');
const save = async (x) => {
  await click(x, '[data-i-save]');
  await expect(x.locator('[data-i-form]')).toHaveCount(0, { timeout: 9000 });
};
const source = (x, ref) => click(x, '[data-i-ref="' + ref + '"]');
async function desk(x) {
  await click(x, '[data-action=desk]');
  await click(x, '[data-mode=clues]');
}
async function restore(x, d) {
  await load(x, d, true);
  await Promise.all([x.waitForEvent('load'), click(x, '[data-restore]')]);
}
async function fits(x) {
  assert.deepEqual(
    await x.evaluate(() => {
      const box = document.querySelector('.investigation'),
        pane = document.querySelector('#panel');
      return [
        Math.max(
          0,
          document.documentElement.scrollWidth - innerWidth,
          pane.scrollWidth - pane.clientWidth,
          box.scrollWidth - box.clientWidth,
        ),
        [...box.querySelectorAll('button,summary,input,textarea,select')]
          .filter((n) => n.offsetHeight && n.offsetHeight < 44)
          .map((n) => n.tagName),
      ];
    }),
    [0, []],
  );
}
async function offline(x, url) {
  await x.goto(url.href);
  await click(x, '[data-open-contacts]');
  await click(x, '[data-c-new=person]');
  await x.fill('[name=name]', 'Гончар');
  await click(x, '[data-c-save]');
  await expect(x.locator('[data-c-form]')).toHaveCount(0);
  await close(x);
  await open(x, false);
  const prior = await download(x);
  assert.equal(prior.version, 13);
  await close(x);
  await sheet(x);
  await fits(x);
  await click(x, '[data-i-new=mystery]');
  await field(x, 'title', 'Чей знак на <b>лёд</b>?');
  await field(x, 'text', 'Э'.repeat(900));
  await fits(x);
  await close(x);
  await x.reload();
  await open(x, false);
  await expect(x.locator('[data-export]')).toBeDisabled();
  await click(x, '[data-pending] button');
  await expect(x.locator('[name=title]')).toHaveValue('Чей знак на <b>лёд</b>?');
  await save(x);
  await see(x, '<b>лёд</b>');
  await fits(x);
  await click(x, '[data-i-solve]');
  await field(x, 'answer', 'След гончара');
  await save(x);
  await back(x);
  await x.fill('[data-i-search]', 'ЛЕД');
  await expect(x.locator('[data-i-id]')).toHaveCount(1);
  await click(x, '[data-i-tab=open]');
  await expect(x.locator('[data-i-id]')).toHaveCount(0);
  await click(x, '[data-i-tab=solved]');
  await see(x, 'След гончара');
  await fits(x);
  await close(x);
  await open(x, false);
  const copy = await download(x);
  assert.equal(copy.version, 14);
  assert.deepEqual(copy.data.extras.sheetContacts, prior.data.extras.sheetContacts);
  const bad = structuredClone(copy);
  bad.data.extras.sheetClues.rows[0].links = [99];
  await load(x, bad, false);
  await restore(x, prior);
  await sheet(x);
  await see(x, 'Добавьте первую улику');
  await close(x);
  await open(x, false);
  await restore(x, copy);
  await sheet(x);
  await see(x, 'След гончара');
}
async function linked(x, entry) {
  await x.goto(entry.href);
  const popup = x.waitForEvent('popup');
  await x.getByRole('button', { name: 'Лист игрока' }).click();
  const p = await popup;
  await sheet(p);
  await see(p, 'Пока записей нет');
  await click(x, '[data-action=story]');
  await click(x, '[data-tab=materials]');
  await click(x, 'summary:has-text("Квитанция праздника")');
  await click(x, '[data-clue-ref=c1]');
  await expect(x.locator('[name=text]')).toHaveValue(/Чернила/);
  await save(x);
  await close(x);
  await expect(x.locator('[data-clue-ref=c1]')).toContainText('У команды');
  await see(p, receipt);
  await card(p, receipt);
  await click(p, '[data-i-new=theory]');
  await field(p, 'title', theory);
  await save(p);
  await click(x, '[data-clue-ref=c1]');
  await see(x, theory);
  await close(x);
  await click(x, '[data-tab=quick]');
  await click(x, '[data-scene-clues]');
  await see(x, theory);
  await close(x);
  await close(x);
  await p.reload();
  await sheet(p);
  await see(p, receipt);
  await see(p, theory);
  await p.close();
}
async function network({ dm, p, q, tv, device, table }, entry) {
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
  const secrets = await dm.evaluate(() => {
    const { clues, chapters, people } = window.DMBook;
    return [
      clues[0].statement,
      clues[1].name,
      chapters[0].puzzle.solution,
      chapters[0].puzzle.hints[1],
      people[0].secret,
    ];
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
  await b('[data-mode=clues]');
  await b('[data-i-library] summary');
  await source(dm, 'c1');
  await b('.i-private summary');
  await b('[data-i-copy]');
  await expect(dm.locator('[name=text]')).toHaveValue(/возвращаются к одному/);
  await b('[data-i-cancel]');
  await sheet(p);
  await see(p, 'Пока записей нет');
  await source(dm, 'c1');
  await save(dm);
  await see(p, receipt);
  await back(dm);
  await source(dm, 'q1');
  await dm.selectOption('[data-i-add-link]', '1');
  await save(dm);
  await back(dm);
  await source(dm, 'h1-1');
  await expect(dm.locator('[data-i-unlink]')).toContainText(question);
  await save(dm);
  await back(dm);
  await see(p, 'Есть вещи, которые меняются сами.');
  await sheet(q);
  await see(q, receipt);
  await fits(q);
  await card(q, question);
  await card(p, question);
  await see(p, receipt);
  await expect(p.locator('[data-i-solve],[data-i-ref],[data-i-edit]')).toHaveCount(0);
  await click(p, '[data-i-new=theory]');
  await field(p, 'title', theory);
  await click(q, '[data-i-new=note]');
  await field(q, 'title', note);
  await fits(q);
  await Promise.all([save(p), save(q)]);
  await see(dm, note);
  await see(dm, theory);
  await card(dm, theory);
  await see(dm, 'Пока не подтверждено');
  await click(p, '[data-i-edit]');
  await field(p, 'title', privateDraft);
  await b('[data-i-edit]');
  await field(dm, 'title', 'Часы отстают?');
  await save(dm);
  await see(p, 'Запись уже изменили');
  await expect(p.locator('[data-i-save]')).toBeDisabled();
  await expect(p.locator('[name=title]')).toHaveValue(privateDraft);
  await click(p, '[data-i-latest]');
  await expect(p.locator('[name=title]')).toHaveValue('Часы отстают?');
  await click(p, '[data-i-cancel]');
  await back(p);
  await back(dm);
  await card(dm, note);
  await b('[data-i-confirm]');
  await save(dm);
  await expect(q.locator('[data-i-detail] [data-kind=clue]')).toBeVisible({ timeout: 9000 });
  await expect(q.locator('[data-i-edit]')).toHaveCount(0);
  await back(q);
  await click(q, '[data-i-new=theory]');
  await field(q, 'title', 'Проверим чай');
  await q.route('**/link', (route) => route.abort());
  await see(q, 'Ждём связь');
  await expect(q.locator('[data-i-save]')).toBeDisabled();
  await back(dm);
  await card(dm, question);
  await b('[data-i-solve]');
  await b('.i-private summary');
  await b('[data-i-copy]');
  await expect(dm.locator('[name=answer]')).toHaveValue(secrets[2]);
  await field(dm, 'answer', hidden);
  await expect(p.locator('.i-answer')).toHaveCount(0);
  await field(dm, 'answer', answer);
  await save(dm);
  await see(p, answer);
  await q.unroute('**/link');
  await expect(q.locator('[data-i-save]')).toBeEnabled({ timeout: 9000 });
  await expect(q.locator('[name=title]')).toHaveValue('Проверим чай');
  await save(q);
  await back(q);
  await see(q, answer);
  await see(p, 'Проверим чай');
  await fits(q);
  dm.once('dialog', (dlg) => dlg.accept());
  await b('[data-i-reopen]');
  await expect(p.locator('.i-answer')).toHaveCount(0, { timeout: 9000 });
  await expect(q.locator('.i-answer')).toHaveCount(0, { timeout: 9000 });
  await b('[data-i-solve]');
  await field(dm, 'answer', answer);
  await save(dm);
  await see(p, answer);
  await close(p);
  await click(p, '#choose-hero');
  await click(p, '[data-exit]');
  const other = await device(375, 812);
  await join(other, code);
  await click(other, '[data-hero=asya]');
  await sheet(other);
  await click(other, '[data-i-tab=solved]');
  await see(other, answer);
  await card(other, question);
  await see(other, note);
  await close(dm);
  await open(dm, true);
  const copy = await download(dm);
  assert.equal(copy.version, 14);
  const d = copy.data.extras.inventory.clues;
  assert.equal(d.rows.length, 6);
  assert.equal(d.rows.find((v) => v.ref === 'q1').answer, answer);
  assert.ok(!JSON.stringify(d).includes(hidden));
  await close(dm);
  await desk(dm);
  await card(dm, receipt);
  await b('[data-i-edit]');
  dm.once('dialog', (a) => a.accept());
  await b('[data-i-remove]');
  for (const x of [q, other])
    await expect(x.locator('.investigation')).not.toContainText(receipt, { timeout: 9000 });
  const parsed = (await Promise.all(responses)).filter(Boolean);
  assert.ok(parsed.some((x) => x.screen) && parsed.some((x) => x.text.includes(answer)));
  assert.ok(
    !parsed.some(
      ({ screen, text }) =>
        [...secrets, hidden, privateDraft, '"ref":"c1"', '"ref":"q1"'].some((s) =>
          text.includes(s),
        ) ||
        (screen && (text.includes('"clues"') || text.includes(answer) || text.includes(receipt))),
    ),
  );
  const fresh = await device(1280, 800, true);
  await fresh.goto(entry.href);
  await open(fresh, true);
  const invalid = structuredClone(copy);
  invalid.data.extras.inventory.clues.rows[0].author = 'fake';
  await load(fresh, invalid, false);
  await load(fresh, { ...copy, version: 13 }, false);
  await restore(fresh, copy);
  await desk(fresh);
  await card(fresh, question);
  await see(fresh, answer);
  await see(fresh, note);
}
export async function checkClues(browser, entry, player) {
  const { launch } = await import(new URL('lighthouse.mjs', entry).href);
  protocol();
  await withDevices(launch, browser, [privateDraft, hidden], async (devices) => {
    await offline(await devices.device(320, 568, true), player);
    await linked(await devices.device(1280, 800, true), entry);
    await network(devices, entry);
  });
}
