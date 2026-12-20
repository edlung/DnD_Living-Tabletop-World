/* global window, document */
import assert from 'node:assert/strict';
import { expect } from '@playwright/test';
import { reloadSynced, withDevices } from './verify-devices.mjs';
import { open, load, download } from './verify-backup.mjs';

export function protocol() {
  const t = globalThis.TradeRules,
    by = 'asya';
  let d = t.fresh(Object.fromEntries(t.seats.map((k) => [k, { keepsake: k }])));
  const cmd = (op, fields = {}) => ({
    type: 'gear',
    op,
    id: 1,
    version: d.bags[by].version,
    ...fields,
  });
  const tune = (effect) => cmd('effect', { effect });
  const change = (c, player = false) => {
    const r = t.change(d, by, c, player ? ('' + (d.seq + 1)).padStart(32, '0') : '');
    assert.equal(r.error, undefined, JSON.stringify(c) + ' ' + r.error);
    d = r.next;
    assert.ok(t.valid(d));
  };
  const effect = { str: 2, ac: 2, attack: 1, damage: -1 };
  assert.equal(t.command(tune(effect), true), true, 'Master can set equipment modifiers');
  assert.equal(t.command(tune(effect)), false);
  const first = tune(effect);
  assert.equal(t.change(d, by, first, 'a'.repeat(32)).error, 'invalid');
  for (const bad of [
    null,
    [],
    { str: 1.2 },
    { dex: 0 },
    { ac: 7 },
    { damage: 4 },
    { attack: -4 },
    { hp: 1 },
    { ability: 'dex' },
    { weapon: 'd8' },
    { weapon: 'd12', ability: 'str' },
    { weapon: 'd4', ability: '__proto__' },
    { str: '1' },
    { str: 5 },
  ])
    assert.equal(t.command(tune(bad), true), false, JSON.stringify(bad));
  change(first);
  assert.equal(t.change(d, by, first, '').error, 'conflict');
  assert.equal(t.change(d, by, tune({ weapon: 'd8', ability: 'dex' }), '').error, 'gearProfile');
  change(cmd('equip', { slot: 'weapon' }), true);
  assert.deepEqual(t.view(d, by).gear.people.asya.pieces[0].effect, effect);
  assert.equal(t.view(d, 'finn').gear, undefined);
  assert.equal(t.command({ ...cmd('stow'), effect }), false);
  for (const bad of [
    { ...effect, ac: 7 },
    { ...effect, modifier: 99 },
    { ...effect, weapon: 'd4', ability: 'dex' },
    {},
  ]) {
    const copy = structuredClone(d);
    copy.gear.people.asya.pieces[0].effect = bad;
    assert.ok(!t.valid(copy));
  }
  change(cmd('wear', { amount: 5 }), true);
  assert.equal(d.gear.people.asya.pieces[0].on, false);
  assert.deepEqual(d.gear.people.asya.pieces[0].effect, effect);
  change(tune({}));
  assert.equal(d.gear.people.asya.pieces[0].effect, undefined);
  assert.equal(globalThis.GearRules.version(d.gear), 24);
}
const click = (x, s) => x.locator(s).first().click();
const gear = (x, k) => click(x, '.gear [data-gear-' + k + ']');
const see = (x, t) => expect(x.locator('dialog.gear[open]')).toContainText(t, { timeout: 8500 });
const confirm = async (x, text) => {
  await gear(x, 'confirm');
  await expect(x.locator('[data-gear-status]')).toContainText(text, { timeout: 8500 });
};
const close = (x) => click(x, '[data-dismiss]');
const ac = (x, n) => expect(x.locator('[data-sheet-ac]')).toHaveText(String(n), { timeout: 8500 });
const die = (x, t) => expect(x.locator('#die-range')).toContainText(t, { timeout: 8500 });
const prop = (x, k, v) => x.locator('[data-effect-field=' + k + ']').selectOption(String(v));
async function tune(x, id, preset, props) {
  await gear(x, 'effect="' + id + '"');
  if (preset) await click(x, '[data-effect-preset=' + preset + ']');
  for (const [k, v] of Object.entries(props)) await prop(x, k, v);
  await confirm(x, 'Свойства ·');
}
async function restore(x, copy) {
  await load(x, copy, true);
  await Promise.all([x.waitForEvent('load'), click(x, '[data-restore]')]);
}
async function fit(x) {
  const bad = await x.evaluate(() => {
    const d = document.querySelector('.gear[open]');
    return [...d.querySelectorAll('button,select'), d, document.documentElement]
      .filter((n) => n.offsetHeight && (n.scrollWidth > n.clientWidth + 2 || n.offsetHeight < 44))
      .map((n) => n.outerHTML.slice(0, 110));
  });
  assert.deepEqual(bad, []);
}
async function solo(x, player) {
  await x.goto(player.href);
  // Ability, skill, finesse, mastery and cap limits use the same level projection.
  const results = await x.evaluate(() => {
    const g = window.GrowthStats,
      gear = window.GearRules,
      raw = window.LighthouseHeroes;
    const before = JSON.stringify(raw);
    const a = gear.initial('tess');
    Object.assign(a.pieces[0], { on: true, effect: { dex: 4, attack: 2, damage: -2, con: -4 } });
    Object.assign(a.pieces[1], { on: true, slot: 'hand', effect: { attack: 1, damage: 2 } });
    const d = { level: 5, boost: ['dex', 'dex'] };
    const h = g.loadout('tess', a, d),
      base = g.hero('tess', d);
    const shape = (h) => [h.ac, h.skills.stealth, h.weapons.map((w) => [w.attack, w.damage.bonus])];
    const stacked = shape(h);
    a.pieces[0].on = false;
    const off = g.loadout('tess', a, d);
    return [
      stacked,
      off.ac,
      h.hp === base.hp,
      JSON.stringify(raw) === before,
      h.abilities.find((v) => v.key === 'con').score,
      h.skills.stealth - base.skills.stealth,
    ];
  });
  assert.deepEqual(results, [
    [
      15,
      11,
      [
        [10, 3],
        [9, 7],
      ],
    ],
    14,
    true,
    true,
    10,
    1,
  ]);
  await click(x, '[data-phone-kit]');
  await click(x, '[data-gear-quick]');
  await gear(x, 'pick=weapon');
  await gear(x, 'equip="1"');
  await confirm(x, 'Надето');
  await gear(x, 'effect="1"');
  await fit(x);
  await click(x, '[data-effect-preset=enchant]');
  await prop(x, 'str', 2);
  await prop(x, 'dex', 2);
  await prop(x, 'ac', 2);
  await see(x, 'Защита 11 → 14');
  await see(x, 'd20 +3 · d6 +1 → d20 +5 · d6 +3');
  await confirm(x, 'Свойства ·');
  await fit(x);
  await ac(x, 14);
  await expect(x.locator('[data-skill=athletics]')).toContainText('+2');
  await expect(x.locator('[data-personal=str]')).toContainText('+2');
  await gear(x, 'stats');
  await see(x, 'Ловкость');
  await fit(x);
  await gear(x, 'close');
  await close(x);
  await click(x, '[data-ability=str]');
  await expect(x.locator('.roll-formula')).toContainText('d20 +2');
  await click(x, '.end-throw');
  await click(x, '#weapons summary');
  await click(x, '[data-weapon=quarterstaff]');
  await die(x, 'd6 +3');
  await click(x, '#roll-form [type=submit]');
  await expect(x.locator('.roll-formula')).toContainText('d6 +3');
  await click(x, '.end-throw');
  await open(x, false);
  const saved = await download(x);
  assert.equal(saved.version, 24);
  const bad = structuredClone(saved);
  bad.data.extras.sheetGear.people.asya.pieces[0].effect.attack = 4;
  await load(x, bad, false);
  await load(x, { ...saved, version: 23 }, false);
  await restore(x, saved);
  await ac(x, 14);
  await click(x, '[data-sheet-effects]');
  await gear(x, 'back');
  await gear(x, 'stow="1"');
  await see(x, 'Защита 14 → 11');
  await confirm(x, 'Снято');
  await ac(x, 11);
  await expect(x.locator('[data-attack=quarterstaff]')).toBeDisabled();
  await gear(x, 'equip="1"');
  await confirm(x, 'Надето');
  await tune(x, 1, 'clear', {});
  await ac(x, 11);
  await gear(x, 'close');
  await expect(x.locator('[data-weapon=quarterstaff]')).toContainText('d6 +1');
}
async function add(x, name, count = 1, kind = 'item') {
  const f = x.locator('form[data-new-item]');
  await f.locator('[name=kind]').selectOption(kind);
  await f.locator('[name=title]').fill(name);
  await f.locator('[name=amount]').fill(String(count));
  await f.locator('button').click();
  await expect(f.locator('[name=title]')).toHaveValue('');
}
const ring = 'Перстень огней',
  blade = 'Клинок <img> ' + 'Я'.repeat(87);
async function network({ dm, p, q, tv, device, table }, entry) {
  const b = (s) => click(dm, s),
    D = (s) => dm.locator(s);
  const reads = [];
  for (const x of [p, q, tv])
    x.on('response', (r) => {
      if (r.url().endsWith('/link'))
        reads.push(
          r
            .text()
            .then((t) => ({ x, t }))
            .catch(() => null),
        );
    });
  await dm.goto(table.book);
  await b('[data-action=desk]');
  await b('[data-devices]');
  await b('[data-sharing]');
  const code = await D('[data-code=player]').innerText(),
    screen = await D('[data-code=tv]').innerText();
  const join = async (x, c) => {
    await x.goto(table.guest + '#' + c);
    await x.waitForURL('**/*.html');
  };
  await Promise.all([join(p, code), join(q, code), join(tv, screen)]);
  await click(p, '[data-hero=asya]');
  await click(q, '[data-hero=finn]');
  await expect(D('[data-member=finn]')).toContainText('На связи');
  await b('[data-lan-back]');
  await b('[data-mode=inventory]');
  await b('[data-bag=asya]');
  await add(dm, ring);
  await add(dm, blade);
  await add(dm, 'Медь', 2, 'supply');
  await b('.cargo [data-gear-open]');
  await gear(dm, 'pick=charm');
  await gear(dm, 'take="1"');
  await confirm(dm, ring);
  await click(p, '#dice-open');
  await p.selectOption('[name=skill]', 'athletics');
  await die(p, 'd20 +1');
  await tune(dm, 3, null, { str: 2, dex: 2, ac: 2, attack: 1, damage: -1 });
  await die(p, 'd20 +2');
  await ac(p, 14);
  await close(p);
  await gear(dm, 'pick=weapon');
  await gear(dm, 'take="1"');
  await confirm(dm, blade);
  await tune(dm, 5, 'sword', { attack: 2, damage: 1 });
  await expect(p.locator('[data-attack=item-5]')).toContainText('d20 +7');
  await expect(p.locator('[data-weapon=item-5]')).toContainText('d8 +2');
  await expect(p.locator('#weapons .ef-strike img')).toHaveCount(0);
  await expect(p.locator('[data-weapon=quarterstaff]')).toBeDisabled();
  await click(p, '#weapons summary');
  await click(p, '[data-attack=item-5]');
  await die(p, 'd20 +7');
  assert.ok(await p.locator('#panel').evaluate((n) => n.scrollWidth <= n.clientWidth + 1));
  await expect(p.locator('#panel [data-dismiss]')).toBeInViewport();
  await tune(dm, 3, 'clear', { ac: 1 });
  await die(p, 'd20 +5');
  await p.locator('[name=modifier]').fill('8');
  await tune(dm, 3, null, { dex: 4, ac: 3, str: 2 });
  await ac(p, 16);
  await die(p, 'd20 +8');
  await expect(p.locator('.ef-update')).toContainText('По листу d20 +6');
  await gear(dm, 'wear="5"');
  await gear(dm, 'all');
  await confirm(dm, 'Сломано');
  await expect(p.locator('#roll-form [type=submit]')).toBeDisabled();
  await expect(p.locator('.ef-update')).toContainText('сломано');
  await close(p);
  await click(p, '[data-sheet-effects]');
  await gear(p, 'back');
  await expect(p.locator('.gear [data-gear-effect]')).toHaveCount(0);
  await gear(p, 'repair="5"');
  await confirm(p, 'Ремонт');
  await gear(p, 'equip="5"');
  await confirm(p, 'Надето');
  await see(p, 'd20 +6 · d8 +3');
  await gear(dm, 'tab=on');
  await see(dm, 'd20 +6 · d8 +3');
  await gear(p, 'stow="3"');
  await tune(dm, 3, null, { ac: 2 });
  await see(p, 'Сверить заново');
  await expect(p.locator('[data-gear-confirm]')).toHaveCount(0);
  await gear(p, 'recheck');
  await see(p, 'Защита 15 → 11');
  await gear(dm, 'close');
  await close(dm);
  await b('[data-action=cast]');
  await b('[data-kind=battle]');
  await b('[data-private-battle]');
  const armor = D('[data-fight-gear=asya] [data-hero-ac]');
  await expect(armor).toHaveText('15');
  await b('[data-fight-gear=asya]');
  await see(dm, 'Защита 15');
  await b('.gear [data-weapon=item-5]');
  await die(dm, 'd8 +3');
  await confirm(p, 'Снято');
  await die(dm, 'd8 +2');
  await expect(armor).toHaveText('11');
  await b('#roll-form [type=submit]');
  await expect(D('#throw-title')).toContainText(blade);
  assert.ok(await D('#throw').evaluate((n) => n.scrollWidth <= n.clientWidth + 1));
  await expect(D('.roll-formula')).toContainText('d8 +2');
  await b('.end-throw');
  await expect(armor).toBeVisible();
  await gear(p, 'equip="3"');
  await confirm(p, 'Надето');
  await expect(armor).toHaveText('15');
  await gear(p, 'close');
  await reloadSynced(p);
  await ac(p, 15);
  await click(p, '#weapons summary');
  await click(p, '[data-attack=item-5]');
  await die(p, 'd20 +6');
  await p.getByLabel('Всем на ТВ').check();
  await click(p, '#roll-form [type=submit]');
  await expect(tv.locator('.roll-formula')).toContainText('d20 +6', { timeout: 8500 });
  await expect(tv.locator('body')).not.toContainText(blade);
  await ac(q, 11);
  await close(dm);
  await open(dm, true);
  const copy = await download(dm);
  assert.equal(copy.version, 24);
  const fresh = await device(1024, 768, true);
  await fresh.goto(entry.href);
  await open(fresh, true);
  await restore(fresh, copy);
  await click(fresh, '[data-action=cast]');
  await click(fresh, '[data-kind=battle]');
  await click(fresh, '[data-private-battle]');
  await expect(fresh.locator('[data-fight-gear=asya] [data-hero-ac]')).toHaveText('15');
  const done = (await Promise.all(reads)).filter(Boolean);
  assert.ok(
    done.some((v) => v.x === p && v.t.includes(blade)) &&
      done.some((v) => v.x === q) &&
      done.some((v) => v.x === tv),
  );
  assert.ok(
    !done.some(
      ({ x, t }) =>
        x !== p &&
        (t.includes(ring) ||
          t.includes(blade) ||
          t.includes('"effect":{"') ||
          t.includes('"gear":')),
    ),
  );
}
export async function checkEffects(browser, entry, player) {
  const { launch } = await import(new URL('lighthouse.mjs', entry).href);
  protocol();
  await withDevices(launch, browser, [], async (devices) => {
    await solo(await devices.device(320, 568, true), player);
    await network(devices, entry);
  });
}
