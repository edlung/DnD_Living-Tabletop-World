/* global window -- Read the live public frame in the browser. */
import { chromium, webkit, expect } from '@playwright/test';
import { pathToFileURL } from 'node:url';
import { writeFile, mkdir } from 'node:fs/promises';
import assert from 'node:assert/strict';
import { heroTour } from './verify-heroes.mjs';
import { checks, choices, route } from './verify-route.mjs';
// Arguments are the unpacked master directory, player directory, evidence directory and engine.
const [folder, sheets, out, engine = 'chromium'] = process.argv.slice(2);
assert.ok(
  folder && sheets && out && ['chromium', 'webkit'].includes(engine),
  'verify-campaign.mjs <master-dir> <player-dir> <output-dir> [chromium|webkit]',
);
const variant = process.argv[6];
const progress = ['first', 'second'].includes(variant) ? heroTour(variant) : null;
await mkdir(out, { recursive: true });
const browser = await { chromium, webkit }[engine].launch();
const network = [],
  errors = [];
async function windowAt(file, width, height) {
  const c = await browser.newContext({
    offline: true,
    viewport: { width, height },
    reducedMotion: 'reduce',
    locale: 'ru-RU',
  });
  c.setDefaultTimeout(8000);
  c.on('page', (p) => {
    p.on('pageerror', (e) => errors.push(e.message));
    p.on('websocket', (s) => network.push(s.url()));
  });
  c.on('request', (r) => {
    if (/^https?:|^wss?:/.test(r.url())) network.push(r.url());
  });
  const p = await c.newPage();
  await p.goto(pathToFileURL(file).href);
  return p;
}
const click = (p, s) => p.locator(s).click();
const by = (p, name) => p.getByRole('button', { name, exact: true }).click();
const sheet = async (p, id) => {
  await click(p, '#choose-hero');
  await click(p, `[data-hero="${id}"]`);
  await expect(p.locator('#hero-card h1')).toContainText(
    { asya: 'Ася', finn: 'Финн', tess: 'Тэс' }[id],
  );
};
const shot = (p, file) => p.screenshot({ path: out + '/' + file + '.png' });
let dm;
const b = (s) => click(dm, s);
const players = {};
const log = [],
  outcomes = [],
  observations = [];
const close = () => by(dm, 'Закрыть');
const reader = async () => await expect(dm.locator('#page-body')).toBeVisible();
const tab = async (name) => b(`[data-tab="${name}"]`);
let tv;
async function shareOnTV(page) {
  await page.getByLabel('Всем на ТВ').check();
  await page.locator('[name=duration]').selectOption('15000');
}
async function result(p, shared = false) {
  const total = p.locator('[data-roll-result]');
  // Read one attached frame in a single browser task, even if the TV has
  // finished animating before the player's window renders its receipt.
  const [display] = await Promise.all([
    shared
      ? tv
          .waitForFunction(
            () => {
              const frame = window.document.querySelector('#throw:not([hidden])');
              const node = frame?.querySelector('[data-roll-result][data-total]');
              if (!node) return false;
              return {
                number: node.textContent,
                title: frame.querySelector('.throw-caption h2').innerText,
                text: frame.innerText,
              };
            },
            undefined,
            { timeout: 12000 },
          )
          .then(async (handle) => {
            try {
              return await handle.jsonValue();
            } finally {
              await handle.dispose();
            }
          })
      : null,
    expect(total).toHaveAttribute('data-total', /^-?\d+$/, { timeout: 12000 }),
  ]);
  const number = Number(await total.textContent());
  const stage = p.locator('.dice-stage').first();
  const face = Number(
    (await stage.getAttribute('data-face')) || (await stage.locator('.stage-sample').textContent()),
  );
  const title = await p.locator('.throw-caption h2').innerText();
  const formula = await p.locator('.throw-receipt .fine').innerText();
  if (shared) {
    assert.equal(display.number, String(number));
    assert.equal(display.title, title);
    assert.doesNotMatch(display.text, /Сл |Успех|Неудача/);
    await tv.locator('[data-next-throw]').click();
    await expect(p.locator('[data-roll-route]')).toHaveAttribute('data-phase', /^(visible|done)$/);
  } else await expect(tv.locator('#throw')).toBeHidden();
  const verdict = await p.locator('[data-verdict]').allTextContents();
  await click(p, '.end-throw');
  if (shared) await expect(tv.locator('#throw')).toBeHidden({ timeout: 15000 });
  return { title, formula, face, total: number, shared, verdict: verdict[0] };
}
async function testCheck(i) {
  const [actor, key, dc, success, failure] = checks[i];
  const p = players[actor];
  const stat = ['str', 'dex'].includes(key);
  const sel = stat ? '[data-ability="' + key + '"]' : '[data-skill="' + key + '"]';
  if (!stat && !(await p.locator(sel).isVisible()))
    await p.getByText('Навыки', { exact: true }).click();
  const label = await p.locator(sel).innerText();
  const modifier = Number(label.match(/[-+−]?\d+$/)[0].replace('−', '-'));
  await b('.guide-tools [data-dice]');
  const form = dm.locator('#roll-form');
  await form.locator('[name=actor]').selectOption(actor);
  if (i === 31) {
    await form.locator('[name=check]').selectOption(key);
    await form.locator('[name=dc]').selectOption('' + dc);
  } else if (i === 16 || i === 8 || i === 17) await form.locator('[name=check]').selectOption('1');
  const preview = await form.locator('output').innerText();
  await expect(form.locator('output')).toContainText('Сл ' + dc);
  let receipt;
  if ([5, 11, 16, 22, 29, 31].includes(i)) {
    const share = [11, 29].includes(i);
    if (share) await shareOnTV(dm);
    await by(dm, 'Бросить');
    receipt = await result(dm, share);
    assert.ok(receipt.verdict.endsWith(receipt.total >= dc ? 'Успех' : 'Неудача'));
  } else {
    await click(p, sel);
    receipt = await result(p);
    await form.locator('[name=reported]').check();
    const total = form.locator('[name=total]');
    if (i === 2) {
      await total.fill(String(modifier + 21));
      await expect(form.locator('[type=submit]')).toBeDisabled();
      await total.press('Enter');
      await expect(total).toHaveAttribute('aria-invalid', 'true');
    }
    await total.fill(String(receipt.total));
    if (i === 8) await shot(dm, 'reported');
    await click(dm, '#roll-form [type=submit]');
    await expect(dm.locator('#throw')).toBeHidden();
    await expect(tv.locator('#throw')).toBeHidden();
  }
  await reader();
  if (receipt.total !== receipt.face + modifier)
    observations.push({ i, actor, label, modifier, receipt, preview });
  assert.ok(receipt.face >= 1 && receipt.face <= 20);
  const outcome = receipt.total >= dc;
  const recent = dm.locator('[data-recent-check]');
  await expect(recent).toContainText(receipt.title);
  await expect(recent).toContainText(
    '= ' + receipt.total + ' · Сл ' + dc + ' · ' + (outcome ? 'Успех' : 'Неудача'),
  );
  if (!outcome) await expect(recent.locator('p')).not.toBeEmpty();
  if (i === 31) await shot(dm, 'check');
  outcomes.push({ i, actor, key, dc, preview, label, ...receipt, outcome });
  return ' ' + (outcome ? success : failure);
}
async function adjustEncounter(id, before, damage) {
  const frame = await tv.locator('#frame').innerHTML();
  const row = dm.locator(`[data-npc="${id}"]`);
  await row.locator('[data-change-health]').click();
  await dm.locator('.adjust-hp [name=amount]').fill(String(damage));
  const after = Math.max(before - damage, 0);
  await expect(dm.locator('.adjust-hp output')).toContainText(before + ' → ' + after);
  await b('.adjust-hp button');
  await expect(row.locator('[data-health-total]')).toHaveText(`Здоровье ${after} / ${before}`);
  assert.equal(await tv.locator('#frame').innerHTML(), frame);
  return { id, before, after };
}
async function battle(i) {
  await b('.guide-tools [data-cast=battle]');
  const title = await dm.locator('.battle-caption h1').innerText();
  await b('[data-project]');
  await expect(tv.locator('.battle-caption h1')).toHaveText(title);
  await b('[data-battle-stats] summary');
  const health =
    i === 3
      ? await adjustEncounter('dock-keeper-a', 10, 3)
      : await adjustEncounter('repeat-guardian', 32, 5);
  await b('[data-battle-stats] summary');
  const pieces = await dm.locator('.battle-token').count();
  const first = tv.locator('.battle-token').first();
  const before = await first.getAttribute('style');
  await b('[data-move]');
  await dm.locator('.move-square').nth(31).click();
  await expect(dm.locator('[data-confirm-move]')).toBeDisabled();
  await dm.locator('.move-square').nth(25).click();
  await expect(first).toHaveAttribute('style', before);
  if (i === 3) await shot(dm, 'pier');
  await b('[data-confirm-move]');
  await expect(first).toHaveAttribute('style', /left: *55%/);
  for (let t = 0; t < pieces; t++) {
    await expect(tv.locator('.battle-token.active img')).toHaveAttribute(
      'alt',
      await dm.locator('.battle-token.active img').getAttribute('alt'),
    );
    await b('[data-turn]');
  }
  await expect(tv.locator('.battle-caption')).toContainText('Раунд 2');
  await b('[data-previous-turn]');
  await expect(tv.locator('.battle-caption')).toContainText('Раунд 1');
  await b('[data-turn]');
  await expect(tv.locator('.battle-caption')).toContainText('Раунд 2');
  await close();
  await reader();
  if (i === 3) {
    await dm.getByText('Возможная схватка', { exact: true }).click();
    await b('[data-damage="dock-keeper-a"]');
    await by(dm, 'Бросить');
    const r = await result(dm);
    assert.equal(r.face + 1, r.total);
    const p = players.finn;
    await click(p, '[data-adjust-hp]');
    await p.locator('[name=amount]').fill(String(r.total));
    await expect(p.locator('.adjust-hp output')).toContainText('31 → ' + (31 - r.total));
    await shot(p, 'health');
    await by(p, 'Применить');
    await expect(p.locator('#hero-hp')).toHaveText(31 - r.total + ' / 31');
    await p.reload();
    await expect(p.locator('#hero-hp')).toHaveText(31 - r.total + ' / 31');
    await reader();
    await dm.getByText('Если встреча проиграна', { exact: true }).click();
    await expect(dm.locator('#page-body')).toContainText(
      'Рейс, на который мы хотели попасть, отходит.',
    );
    return { title, pieces, health, round: 2, damage: r.total };
  }
  return { title, pieces, health, round: 2 };
}
async function cast(kind, key) {
  await b('[data-screen]');
  if (kind !== 'place') await b('[data-kind="' + kind + '"]');
  if (key) await dm.locator('#cast-select select').selectOption(key);
  const title = await dm.locator('#cast-preview h1').innerText();
  await b('[data-project]');
  await expect(tv.locator('#frame h1')).toHaveText(title);
  await close();
  await reader();
  return title;
}

try {
  dm = await windowAt(folder + '/index.html', 1366, 820);
  for (const [id, w, ht] of [
    ['finn', 390, 844],
    ['tess', 320, 640],
    ['asya', 844, 390],
  ]) {
    players[id] = await windowAt(sheets + '/player.html', w, ht);
    await sheet(players[id], id);
  }
  await dm.getByRole('button', { name: /^Экран стола/ }).click();
  const event = dm.waitForEvent('popup');
  await b('[data-project]');
  tv = await event;
  await tv.setViewportSize({ width: 1280, height: 720 });
  await expect(tv.locator('.frame-place')).toBeVisible();
  await close();
  const popup = dm.waitForEvent('popup');
  await b('#player-open');
  const linked = await popup;
  await linked.setViewportSize({ width: 390, height: 844 });
  await sheet(linked, 'asya');
  await click(linked, '#dice-open');
  await linked.locator('[name=skill]').selectOption('persuasion');
  await expect(linked.getByLabel('Только я')).toBeChecked();
  await shareOnTV(linked);
  await shot(linked, 'sheet');
  await by(linked, 'Бросить');
  const first = await result(linked, true);
  assert.equal(first.total, first.face + 4);
  assert.equal(first.title, 'Убеждение');
  await by(dm, 'Читать сцену');
  const cards = {
    1: 'invitation',
    3: 'ticket',
    4: 'runa-letter',
    5: 'route',
    8: 'water',
    11: 'protocol',
    13: 'trade',
    16: 'four-rings',
    20: 'stars',
    23: 'bells',
    26: 'runa-confession',
    27: 'plans',
    28: 'register',
    30: 'courier',
    34: 'postcard',
    35: 'epilogue',
  };
  for (const chapter of route) {
    for (let n = 1; n <= 3; n++) {
      const i = (chapter - 1) * 3 + n;
      if (log.length) {
        if (n === 1 && log.at(-1).chapter >= 2 && log.at(-1).chapter <= 8) {
          await dm.locator('summary').filter({ hasText: 'Куда дальше' }).click();
          const dest = dm.locator('[data-island="' + (i - 1) + '"]');
          await dest.scrollIntoViewIfNeeded();
          if (i === 7) await shot(dm, 'islands');
          await dest.click();
        } else if (i === log.at(-1).i + 1) await b('[data-flip="1"]');
        else {
          await b('[data-contents]');
          await b('[data-scene-link="' + (i - 1) + '"]');
        }
      }
      await reader();
      await expect(dm.locator('[data-chapter-scene="' + (i - 1) + '"]')).toHaveAttribute(
        'aria-current',
        'page',
      );
      const title = await dm.locator('#panel-title').innerText();
      process.stdout.write(`${i} ${title}\n`);
      const entry = { i, chapter, title, frames: [] };
      if (i === 1) entry.opening = first;
      await expect(dm.locator('.read-aloud')).not.toBeEmpty();
      if (n === 1) entry.frames.push(await cast('place'));
      if (i === 1) entry.frames.push(await cast('portrait', 'runa'));
      if (i === 6) entry.frames.push(await cast('map'));
      if (i === 11) entry.frames.push(await cast('event', 'witness'));
      if (cards[i]) entry.frames.push(await cast('event', cards[i]));
      await tab('materials');
      if (n === 2) {
        for (const text of ['Загадка и подсказки', 'Подсказка 1', 'Показать решение']) {
          await dm.locator('summary').filter({ hasText: text }).click();
        }
        entry.puzzle = await dm
          .getByText('Показать решение', { exact: true })
          .locator('..')
          .locator('p')
          .innerText();
      }
      if (n === 3) await dm.locator('summary').filter({ hasText: 'Финал главы' }).click();
      if (i === 25) {
        await dm.locator('summary').filter({ hasText: 'Улики к совету' }).click();
        await tab('guide');
        await b('[data-recall]');
        const search = dm.locator('[data-find-note]');
        await search.fill('Омбу');
        await expect(dm.locator('[data-recap]:visible')).toHaveCount(1);
        await expect(dm.locator('[data-recap]:visible')).toContainText('новый снимок');
        await shot(dm, 'council');
        await search.clear();
        await expect(dm.locator('[data-recap]:visible')).toHaveCount(24);
      }
      if (i === 34)
        for (const past of log) await expect(dm.locator('#page-body')).toContainText(past.note);
      await tab('guide');
      if (i === 3 || i === 32) entry.battle = await battle(i);
      if (i === 18) {
        const prior = await tv.locator('#frame h1').innerText();
        await b('.guide-tools [data-cast=battle]');
        await expect(dm.locator('.battle-caption')).toContainText(/ремонтник/i);
        await b('[data-private-battle]');
        await b('[data-turn]');
        await expect(tv.locator('#frame h1')).toHaveText(prior);
        await b('[data-battle-stats] summary');
        await expect(dm.locator('[data-battle-stats]')).toContainText('Здоровье 22');
        await expect(tv.locator('body')).not.toContainText('Здоровье 22');
        entry.health = await adjustEncounter('repairer', 22, 4);
        await close();
        await reader();
      }
      const checksCount = await dm.locator('.guide-tools [data-dice]').count();
      assert.equal(checksCount, Number(!!checks[i]));
      const effect = checks[i] ? await testCheck(i) : '';
      entry.note = choices[i - 1] + effect;
      await b('[data-note]');
      await dm.getByLabel('Решение и последствия').fill(entry.note);
      if (i === 11) {
        const current = await dm.locator('[data-recent-check] strong').innerText();
        await b('[data-add-result]');
        await b('[data-add-result]');
        entry.note += '\n' + current;
        await expect(dm.locator('textarea')).toHaveValue(entry.note);
      }
      await by(dm, 'Сохранить запись');
      await expect(dm.locator('.save-status')).toHaveText('Запись сохранена');
      await expect(tv.locator('body')).not.toContainText(choices[i - 1]);
      if (progress) await progress({ dm, players, tv, entry });
      log.push(entry);
      if (i === 18) {
        await b('[data-reader-mark]');
        await close();
        await dm.reload();
        await expect(dm.locator('h1')).toHaveText(title);
        await by(dm, 'Читать сцену');
        await b('[data-reader-mark]');
        await tab('guide');
        await expect(dm.getByLabel('Решение и последствия')).toHaveValue(entry.note);
      }
    }
  }
  await expect(dm.locator('[data-flip="1"]')).toBeDisabled();
  await tab('materials');
  for (const e of log) await expect(dm.locator('#page-body')).toContainText(e.note);
  await dm.locator('summary').filter({ hasText: 'Варианты финала кампании' }).click();
  await dm.locator('summary').filter({ hasText: 'Общий Маяк обновлён' }).click();
  await expect(dm.locator('#page-body')).toContainText('регулярно собирать сведения');
  await shot(dm, 'last');
  await b('[data-screen]');
  await b('[data-idle]');
  await expect(tv.locator('.frame-idle')).toBeVisible();
  assert.equal(log.length, 36);
  assert.equal(new Set(log.map((e) => e.title)).size, 36);
  assert.equal(outcomes.length, 16);
  assert.deepEqual(observations, []);
  assert.deepEqual(network, []);
  assert.deepEqual(errors, []);
  process.stdout.write(
    `${log.length} scenes, ${outcomes.length} checks. No errors or external requests.\n`,
  );
} catch (e) {
  if (dm && !dm.isClosed()) await shot(dm, 'blocked');
  throw e;
} finally {
  await writeFile(
    out + '/session.json',
    JSON.stringify({ engine, log, outcomes, observations, network, errors }, null, 2) + '\n',
  );
  await browser.close();
}
