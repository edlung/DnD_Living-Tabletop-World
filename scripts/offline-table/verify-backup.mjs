/* global window -- Isolated browser callbacks. */
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { expect } from '@playwright/test';

export async function open(page, dm) {
  await page.locator(dm ? '[data-action="journal"]' : '#choose-hero').click();
  await page.locator('[data-backup]').click();
}
export async function download(page) {
  const waiting = page.waitForEvent('download');
  await page.locator('[data-export]').click();
  const file = await waiting;
  return JSON.parse(await readFile(await file.path(), 'utf8'));
}
export async function load(page, data, valid) {
  await page.locator('[data-import]').setInputFiles({
    name: 'test.json',
    mimeType: 'application/json',
    buffer: Buffer.from(typeof data === 'string' ? data : JSON.stringify(data)),
  });
  if (valid) await expect(page.locator('[data-restore]')).toBeVisible();
  else {
    await expect(page.locator('[data-backup-status]')).toContainText('Файл');
    await expect(page.locator('[data-restore]')).toBeHidden();
  }
}
const prefix = 'ltw:offline:lighthouse:1:';
const note = prefix + 'decision-festival-scene-1';
const hp = prefix + 'hp-asya';
const battle = 'ltw:offline:battle:dock-keepers';
export async function checkBackup(browser, entry, sheet) {
  const make = () => browser.newContext({ offline: true, reducedMotion: 'reduce' });
  const a = await make(),
    b = await make();
  try {
    const book = await a.newPage();
    await book.goto(entry.href);
    await book.evaluate(
      ({ note, battle, prefix }) => {
        localStorage.setItem(note, JSON.stringify('Секрет <img>'));
        localStorage.setItem(prefix + 'bookmark', '12');
        const { fights, people } = window.Lighthouse;
        const f = fights['dock-keepers'];
        const pieces = f.actors.map(({ id, x, y, name }) => ({
          x,
          y,
          name,
          portrait: people[id]?.portrait ?? 'automaton',
        }));
        pieces[0].x = 5;
        sessionStorage.setItem(
          battle,
          JSON.stringify({ kind: 'battle', art: f.map, title: f.title, round: 2, turn: 1, pieces }),
        );
      },
      { note, battle, prefix },
    );
    await book.reload();
    await open(book, true);
    const dm = await download(book);
    assert.ok(JSON.stringify(dm).includes('Секрет'));
    assert.ok(!JSON.stringify(dm).includes('ltw:offline:window'));
    const player = await a.newPage();
    await player.goto(sheet.href);
    await player.evaluate((k) => localStorage.setItem(k, '0'), hp);
    await player.reload();
    await open(player, false);
    const hero = await download(player);
    assert.ok(!/Секрет|dock-keepers|decision|projected/.test(JSON.stringify(hero)));
    const book2 = await b.newPage();
    await book2.goto(entry.href);
    await book2.evaluate((k) => localStorage.setItem(k, '"До замены"'), note);
    await open(book2, true);
    const overlapping = structuredClone(dm);
    const tokens = overlapping.data.battles['dock-keepers'].pieces;
    tokens[0].x = tokens[1].x;
    tokens[0].y = tokens[1].y;
    for (const v of [
      overlapping,
      '{',
      hero,
      { ...dm, version: 2 },
      { ...dm, extra: true },
      { ...dm, data: { ...dm.data, bookmark: -1 } },
      {
        ...dm,
        data: {
          ...dm.data,
          battles: { 'dock-keepers': { ...dm.data.battles['dock-keepers'], turn: 99 } },
        },
      },
    ])
      await load(book2, v, false);
    await load(book2, { ...dm, version: 2 }, false);
    await expect(book2.locator('[data-backup-status]')).toContainText('версии 1');
    await load(book2, dm, true);
    await expect(book2.locator('[data-file]')).toContainText('test.json');
    await expect(book2.locator('[data-current]')).toContainText('Сейчас');
    await expect(book2.locator('[data-summary]')).toContainText('После замены');
    await book2.locator('[data-cancel]').click();
    await expect(book2.locator('[data-restore]')).toBeHidden();
    const read = () => book2.evaluate((k) => JSON.parse(localStorage.getItem(k)), note);
    assert.equal(await read(), 'До замены');
    await load(book2, dm, true);
    await book2.evaluate((k) => localStorage.setItem(k, '"Поправка"'), note);
    await book2.locator('[data-restore]').click();
    await expect(book2.locator('[data-backup-status]')).toContainText('изменились');
    assert.equal(await read(), 'Поправка');
    await load(book2, dm, true);
    await book2.evaluate((k) => {
      const set = Storage.prototype.setItem;
      Storage.prototype.setItem = function (name, v) {
        if (name === k) {
          Storage.prototype.setItem = set;
          throw Error('quota');
        }
        return set.call(this, name, v);
      };
    }, battle);
    await book2.locator('[data-restore]').click();
    await expect(book2.locator('[data-backup-status]')).toContainText('Не удалось');
    assert.equal(await read(), 'Поправка');
    assert.equal(await book2.evaluate((k) => localStorage.getItem(k), prefix + 'bookmark'), null);
    await load(book2, dm, true);
    await Promise.all([book2.waitForEvent('load'), book2.locator('[data-restore]').click()]);
    assert.equal(await read(), 'Секрет <img>');
    assert.equal(
      await book2.evaluate((k) => JSON.parse(sessionStorage.getItem(k)).round, battle),
      2,
    );
    assert.equal(
      await book2.evaluate((k) => JSON.parse(sessionStorage.getItem(k)).pieces[0].x, battle),
      5,
    );
    const restored = await book2.evaluate(
      (k) => JSON.parse(sessionStorage.getItem(k)).pieces.map((p) => p.portrait),
      battle,
    );
    assert.equal(new Set(restored).size, restored.length);
    assert.ok(!restored.includes('automaton'));
    await expect(book2.locator('h1')).toHaveText(await book.locator('h1').textContent());
    // All scenes can reach the input ceiling without exceeding the file cap.
    await book.evaluate(() => {
      for (const { page, index } of window.Lantern.pages) {
        const text = String(index).padStart(2, '0') + 'Я'.repeat(3998);
        window.AtTable.write('decision-' + page.key, text);
      }
    });
    const complete = await download(book);
    assert.equal(Object.keys(complete.data.decisions).length, 36);
    await open(book2, true);
    await load(book2, complete, true);
    await Promise.all([book2.waitForEvent('load'), book2.locator('[data-restore]').click()]);
    await open(book2, true);
    assert.deepEqual((await download(book2)).data.decisions, complete.data.decisions);
    await book2.locator('[data-return]').click();
    await expect(book2.locator('.journal details:not([open])')).toHaveCount(35);
    await book2.locator('.journal details summary').first().click();
    await expect(book2.locator('.journal details[open] p')).toHaveText('00' + 'Я'.repeat(3998));
    const player2 = await b.newPage();
    await player2.goto(sheet.href);
    await open(player2, false);
    await load(player2, dm, false);
    await expect(player2.locator('[data-backup-status]')).toContainText('Файл мастера');
    await expect(player2.locator('body')).not.toContainText('Секрет');
    await load(
      player2,
      { ...hero, data: { ...hero.data, party: [{ hero: 'asya', hp: 999 }] } },
      false,
    );
    await load(player2, hero, true);
    await Promise.all([player2.waitForEvent('load'), player2.locator('[data-restore]').click()]);
    await expect(player2.locator('#hero-hp')).toHaveText('0 / 24');
    assert.equal(await read(), complete.data.decisions['festival-scene-1']);
  } finally {
    await a.close();
    await b.close();
  }
}
