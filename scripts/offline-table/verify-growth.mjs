/* global document, innerWidth -- disposable profiles in both offline engines. */
import assert from 'node:assert/strict';
import { expect } from '@playwright/test';
import advancement from '../../packages/rules/src/srd/advancement.json' with { type: 'json' };
import { withDevices } from './verify-devices.mjs';
import { open, download, load } from './verify-backup.mjs';

function protocol() {
  const t = globalThis.TradeRules,
    g = globalThis.GrowthRules;
  const start = t.fresh(Object.fromEntries(g.ids.map((k) => [k, { keepsake: k }])));
  for (const level of [3, 4, 5]) assert.equal(g.floors[level], advancement[level - 1].experience);
  const ticket = 'd'.repeat(32);
  const award = {
    type: 'growth',
    op: 'award',
    scope: 'each',
    versions: [0, 0, 0],
    amount: 5600,
    note: 'Путь',
  };
  assert.equal(t.command(award), false);
  assert.equal(t.change(start, 'finn', award, ticket).error, 'invalid');
  const rich = t.change(start, 'asya', award).next;
  const take = { type: 'growth', op: 'take', versions: [1, 0, 0], boost: ['con', 'con'] };
  for (const changes of [
    { hero: 'finn' },
    { boost: ['dex', 'dex', 'str'] },
    { boost: ['other', 'dex'] },
    { xp: 6500 },
    { level: 5 },
    { versions: [1] },
  ])
    assert.equal(t.command({ ...take, ...changes }), false);
  for (const changes of [
    { amount: -1 },
    { amount: 1.5 },
    { amount: 1e6 },
    { scope: 'party' },
    { note: 'x'.repeat(91) },
    { versions: [0] },
  ])
    assert.equal(t.command({ ...award, ...changes }, true), false);
  assert.equal(t.change(start, 'asya', { ...take, versions: [0, 0, 0] }, ticket).error, 'unearned');
  assert.equal(t.change(rich, 'asya', award).error, 'outdated');
  const raised = t.change(rich, 'asya', take, ticket).next;
  assert.equal(t.change(raised, 'asya', take, ticket).next, raised);
  assert.equal(t.change(raised, 'asya', take).error, 'outdated');
  assert.equal(
    t.change(raised, 'asya', { ...award, scope: 'one', op: 'set', amount: 900, versions: [2] })
      .error,
    'xpFloor',
  );
  assert.equal(t.view(raised, 'finn').growth.level, 3);
  assert.equal(t.view(raised, 'asya').life.hp, 35);
  assert.equal(
    t.change(raised, 'asya', { type: 'life', op: 'undo', version: 1 }).error,
    'lifeChanged',
  );
  const bad = structuredClone(raised);
  delete bad.growth;
  assert.equal(t.valid(bad), false);
  const fee = structuredClone(raised);
  fee.growth.asya.xp = 100;
  assert.equal(t.valid(fee), false);
  // Every pair of increases, on each hero, with earlier capped healing and damage.
  for (const hero of g.ids)
    for (const first of g.scores)
      for (const second of g.scores) {
        let d = rich;
        for (const [op, amount] of [
          ['damage', 1],
          ['heal', 99],
          ['damage', 7],
        ])
          d = t.change(d, hero, {
            type: 'life',
            op,
            amount,
            version: d.life?.[hero].version ?? 0,
          }).next;
        for (const level of [4, 5]) {
          d = t.change(d, hero, {
            ...take,
            versions: g.versions(d, hero, 'take'),
            boost: level === 4 ? [first, second] : [],
          }).next;
          assert.ok(t.valid(d));
          const v = t.view(d, hero);
          assert.equal(v.growth.level, level);
          const con = first === 'con' && second === 'con' ? level : 0;
          const expected =
            (hero === 'finn' ? 31 : 24) + (hero === 'finn' ? 9 : 7) * (level - 3) + con;
          assert.equal(v.life.cap, expected);
          assert.equal(v.life.hp, expected - 7);
          assert.equal(v.powers.rank, level);
          if (hero === 'asya')
            assert.deepEqual(
              v.powers.rows.slice(1, level === 4 ? 3 : 4).map((row) => row.max),
              level === 4 ? [4, 3] : [4, 3, 2],
            );
          if (hero === 'finn') assert.equal(v.powers.rows[0].max, 3);
        }
        assert.equal(
          t.change(d, hero, { ...take, versions: g.versions(d, hero, 'take'), boost: [] }).error,
          'unearned',
        );
      }
}
const click = (p, s) => p.locator(s).first().click();
const close = (p) => click(p, '[data-dismiss]');
const sheet = (p) => click(p, '[data-open-growth]');
const act = (p, action) => click(p, '[data-growth-action=' + action + ']');
const apply = async (p) => {
  await click(p, '[data-growth-confirm]');
  await expect(p.locator('[data-growth-work]')).toBeHidden({ timeout: 9000 });
};
const score = (p, txt) => expect(p.locator('#hero-hp')).toHaveText(txt, { timeout: 9000 });
const progress = (p, txt) =>
  expect(p.locator('[data-open-growth]')).toContainText(txt, { timeout: 9000 });
async function restore(page, copy) {
  await load(page, copy, true);
  await Promise.all([page.waitForEvent('load'), click(page, '[data-restore]')]);
}
async function fits(p) {
  const failures = await p.evaluate(() => {
    const panel = document.querySelector('#panel');
    return [
      Math.max(
        0,
        document.documentElement.scrollWidth - innerWidth,
        panel.scrollWidth - panel.clientWidth,
      ),
      [
        ...panel.querySelectorAll('.growth button,.growth input,.growth select,.growth summary'),
      ].filter((b) => b.offsetWidth && (b.offsetHeight < 44 || b.offsetWidth < 44)).length,
    ];
  });
  assert.deepEqual(failures, [0, 0]);
}
async function standalone(p, entry) {
  await p.goto(entry.href);
  await click(p, '[data-hp="-1"]');
  await score(p, '23 / 24');
  await open(p, false);
  const legacy = await download(p);
  assert.equal(legacy.version, 9);
  await close(p);
  await sheet(p);
  await fits(p);
  await act(p, 'award');
  await p.fill('[name=xp]', '0.5');
  await expect(p.locator('[data-growth-confirm]')).toBeDisabled();
  await p.fill('[name=xp]', '1800');
  await apply(p);
  await act(p, 'take');
  for (const field of ['first', 'second']) await p.selectOption('[name=' + field + ']', 'con');
  await expect(p.locator('[data-growth-preview]')).toContainText('23/24 → 34/35');
  await fits(p);
  // Reject the last write. Neither the new level nor the extra HP may stick.
  await p.evaluate(() => {
    const save = Storage.prototype.setItem;
    Storage.prototype.setItem = function (key, value) {
      if (key.endsWith(':sheetPowers')) {
        Storage.prototype.setItem = save;
        throw new Error('quota');
      }
      save.call(this, key, value);
    };
  });
  await click(p, '[data-growth-confirm]');
  await expect(p.locator('.growth-status')).toContainText('не сохранён');
  await score(p, '23 / 24');
  await progress(p, 'Уровень 3');
  await apply(p);
  await close(p);
  await p.reload();
  await score(p, '34 / 35');
  await open(p, false);
  const saved = await download(p);
  assert.equal(saved.version, 10);
  assert.equal(saved.data.extras.sheetGrowth.asya.level, 4);
  const bad = structuredClone(saved);
  bad.data.extras.sheetGrowth.asya.boost = ['wis', 'wis'];
  await load(p, bad, false);
  await load(p, { ...saved, version: 9 }, false);
  await restore(p, legacy);
  await progress(p, 'Уровень 3');
  await score(p, '23 / 24');
  await open(p, false);
  await restore(p, saved);
  await score(p, '34 / 35');
  await sheet(p);
  await act(p, 'path');
  await click(p, '[data-path-growth=asya]');
  await act(p, 'milestone');
  await apply(p);
  await act(p, 'take');
  await apply(p);
  await close(p);
  await score(p, '42 / 43');
  await progress(p, 'Уровень 5');
  await sheet(p);
  await expect(p.locator('[data-growth-action=take]')).toHaveCount(0);
  await act(p, 'powers');
  await expect(p.locator('[data-power="3"] output')).toHaveText('2 / 2');
}
async function pendingWeapon(dm, phone) {
  await click(dm, '[data-trainee=finn]');
  await click(phone, '#weapons summary');
  await click(phone, '[data-weapon=longsword]');
  const range = phone.locator('#die-range');
  await expect(range).toContainText('d8 +3');
  for (const level of [4, 5]) {
    await act(dm, 'milestone');
    await apply(dm);
    await act(dm, 'take');
    await apply(dm);
    await progress(phone, 'Уровень ' + level);
    if (level === 4) {
      await expect(range).toContainText('d8 +4');
      await phone.fill('[name=modifier]', '-2');
    } else await expect(phone.locator('[name=modifier]')).toHaveValue('-2');
  }
  await close(phone);
}
const mark = 'Спасение <команды>';
async function network({ dm, p, q, tv, device, table }, entry) {
  const b = (s) => click(dm, s),
    D = (s) => dm.locator(s);
  await dm.goto(table.book);
  await b('[data-action=desk]');
  await b('[data-devices]');
  await b('[data-sharing]');
  const code = await D('[data-code=player]').innerText(),
    screen = await D('[data-code=tv]').innerText();
  const join = async (page, invite = code) => {
    await page.goto(table.guest + '#' + invite);
    await page.waitForURL('**/*.html');
  };
  await Promise.all([join(p), join(q), join(tv, screen)]);
  await click(p, '[data-hero=asya]');
  await click(q, '[data-hero=finn]');
  await b('[data-lan-back]');
  await b('[data-mode=growth]');
  await b('[data-trainee=asya]');
  await fits(dm);
  await sheet(p);
  await expect(p.locator('[data-growth-action=award]')).toHaveCount(0);
  await act(p, 'take');
  await expect(p.locator('[data-growth-confirm]')).toBeDisabled();
  await act(p, 'cancel');
  await act(dm, 'award');
  await dm.selectOption('[name=scope]', 'split');
  await dm.fill('[name=xp]', '5399');
  await fits(dm);
  await expect(D('[data-growth-preview]')).toContainText('Остаток без начисления · 2');
  await apply(dm);
  await progress(q, '2699');
  await progress(p, '2699');
  await act(dm, 'award');
  await dm.fill('[name=xp]', '1');
  await dm.fill('[name=note]', mark);
  await apply(dm);
  await expect(p.locator('.growth-last')).toContainText(mark);
  await act(p, 'powers');
  await click(p, '[data-power="2"] [data-use]');
  await expect(p.locator('[data-power="2"] output')).toHaveText('1 / 2');
  await close(p);
  await sheet(p);
  await act(p, 'take');
  await p.selectOption('[name=first]', 'dex');
  await p.selectOption('[name=second]', 'dex');
  await act(dm, 'set');
  await dm.fill('[name=xp]', '2701');
  await apply(dm);
  await expect(p.locator('[data-growth-confirm]')).toBeDisabled();
  await expect(p.locator('[name=second]')).toHaveValue('dex');
  await act(p, 'renew');
  await expect(p.locator('[data-growth-preview]')).toContainText('Защита 11 → 12');
  let interrupted = false;
  await p.route('**/link', async (route) => {
    if (!interrupted && route.request().postDataJSON().action === 'trade') {
      await route.fetch();
      interrupted = true;
    }
    return interrupted ? route.abort() : route.continue();
  });
  await click(p, '[data-growth-confirm]');
  await expect(p.locator('[data-lan-feed]')).toContainText('Нет связи');
  const row = D('[data-trainee=asya]');
  await expect(row).toContainText('Уровень 4');
  await p.unroute('**/link');
  await score(p, '31 / 31');
  await expect(p.locator('[data-growth-work]')).toBeHidden({ timeout: 9000 });
  await act(p, 'powers');
  await expect(p.locator('[data-power="2"] output')).toHaveText('2 / 3');
  await close(p);
  await sheet(q);
  await expect(q.locator('.growth')).not.toContainText(mark);
  await expect(tv.locator('body')).not.toContainText(mark);
  await close(q);
  await click(p, '#choose-hero');
  await click(p, '[data-exit]');
  const other = await device(390, 844);
  await join(other);
  await click(other, '[data-hero=asya]');
  await progress(other, '2701');
  await score(other, '31 / 31');
  await click(other, '#dice-open');
  await other.selectOption('[name=skill]', 'medicine');
  await expect(other.locator('#die-range')).toContainText('d20 +5');
  await act(dm, 'milestone');
  await apply(dm);
  await act(dm, 'take');
  await apply(dm);
  await expect(other.locator('#die-range')).toContainText('d20 +6');
  await score(other, '38 / 38');
  await close(other);
  await sheet(other);
  await click(other, '[data-growth-log] summary');
  await expect(other.locator('[data-growth-log] li')).toHaveCount(6);
  await pendingWeapon(dm, q);
  await close(dm);
  await b('[data-action=cast]');
  await b('[data-kind=battle]');
  await b('[data-private-battle]');
  await expect(D('[data-remote-hp=asya]')).toHaveText('38 / 38');
  await expect(D('.combat-row[data-life-key=asya] [data-hero-ac]')).toHaveText('12');
  await close(dm);
  await open(dm, true);
  const saved = await download(dm);
  assert.equal(saved.version, 10);
  assert.equal(saved.data.extras.inventory.growth.asya.level, 5);
  assert.deepEqual(
    saved.data.extras.inventory.growth.asya.log.map((r) => r.op),
    ['take', 'milestone', 'take', 'set', 'award', 'award'],
  );
  const fresh = await device(1280, 800, true);
  await fresh.goto(entry.href);
  await open(fresh, true);
  const invalid = structuredClone(saved);
  delete invalid.data.extras.inventory.life.asya;
  await load(fresh, invalid, false);
  await restore(fresh, saved);
  await click(fresh, '[data-action=desk]');
  await click(fresh, '[data-mode=growth]');
  await expect(fresh.locator('[data-trainee=asya]')).toContainText('Уровень 5');
}
export async function checkGrowth(browser, entry, player) {
  const { launch } = await import(new URL('lighthouse.mjs', entry).href);
  protocol();
  await withDevices(launch, browser, [], async (devices) => {
    await standalone(await devices.device(320, 568, true), player);
    await network(devices, entry);
  });
}
