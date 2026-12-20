/* global window, document, innerHeight, innerWidth -- Executed in offline pages. */
import assert from 'node:assert/strict';
import { expect } from '@playwright/test';
import { showPlace } from './verify-stage.mjs';

const press = (p, selector) => p.locator(selector).click();
const submit = '#roll-form [type=submit]';
const route = '[name=audience]:checked';
const visibleNumber = async (p) => {
  const item = p.locator('[data-roll-result]');
  await expect(item).toHaveAttribute('data-total', /^-?\d+$/);
  return item.getAttribute('data-total');
};

// Derive the expected values from each sheet, independently of the preview.
function values() {
  let combinations = 0;
  const bad = [];
  for (const { page } of window.Lantern.pages) {
    if (!page.check.options.length && !page.manualDcs.length) continue;
    window.TableSceneChecks.open(page, () => false);
    const form = document.querySelector('#roll-form');
    const { actor, check, reported, entryMode, total, dc } = form.elements;
    const send = form.querySelector('[type=submit]');
    const refresh = () => form.dispatchEvent(new window.Event('change'));
    reported.checked = true;
    for (const [id, h] of Object.entries(window.LighthouseHeroes)) {
      actor.value = id;
      for (const option of check.options) {
        if (!option.value) continue;
        check.value = option.value;
        const fixed = page.check.options[Number(check.value)];
        const key = fixed ? (fixed.check.skill ?? fixed.check.ability) : check.value;
        const mod = h.skills[key] ?? h.abilities.find((v) => v.key === key).modifier;
        for (const target of fixed ? [fixed.dc] : page.manualDcs) {
          combinations++;
          if (dc) dc.value = String(target);
          const need = target - mod;
          const why = [page.key, id, key, target];
          for (const mode of ['face', 'total']) {
            entryMode.value = mode;
            for (const face of [0, 1, 9.5, 20, 21]) {
              total.value = String(mode === 'face' ? face : face + mod);
              refresh();
              const valid = face === 1 || face === 20;
              const help = form.querySelector('#total-range').textContent;
              if (send.disabled === valid || (valid && !help.includes('= ' + (face + mod) + ' ·')))
                bad.push([...why, mode, face, help]);
            }
          }
          const targetText = form.querySelector('[data-threshold]').textContent;
          if (!targetText.includes(need <= 1 ? 'любая' : need > 20 ? 'не хватит' : need + '+'))
            bad.push([...why, targetText]);
        }
      }
    }
    form.closest('dialog').close();
  }
  return { combinations, bad: bad.slice(0, 3) };
}

// Include the scene that has a third selector for the difficulty.
async function scenes(dm) {
  for (const [width, height] of [
    [320, 480],
    [480, 320],
    [568, 320],
    [390, 844],
    [1280, 720],
  ]) {
    await dm.setViewportSize({ width, height });
    const failures = await dm.evaluate(() => {
      const bad = [];
      for (const { page } of window.Lantern.pages) {
        if (!page.check.options.length && !page.manualDcs.length) continue;
        window.TableSceneChecks.open(page, () => false);
        const form = document.querySelector('#roll-form');
        const panel = form.closest('dialog');
        const { actor, check, reported, audience } = form.elements;
        actor.value = 'tess';
        if (!page.check.options.length) check.value = 'animal-handling';
        for (const entered of [false, true]) {
          reported.checked = entered;
          audience.value = entered ? 'self' : 'table';
          form.dispatchEvent(new window.Event('change'));
          const field = form.elements[entered ? 'total' : 'duration'].getBoundingClientRect();
          const send = form.querySelector('[type=submit]').getBoundingClientRect();
          if (
            panel.scrollHeight > panel.clientHeight + 3 ||
            form.scrollWidth > form.clientWidth + 1 ||
            (field.right > send.left + 1 && field.bottom > send.top + 1)
          )
            bad.push([page.key, entered]);
        }
        panel.close();
      }
      return bad;
    });
    assert.deepEqual(failures, [], width + '×' + height);
  }
}

async function manual(dm) {
  await dm.keyboard.press('ArrowRight');
  await press(dm, '[data-action=guide]');
  await press(dm, '.guide-tools [data-dice]');
  await dm.locator('[name=actor]').selectOption('tess');
  await dm.locator('[name=check]').selectOption('1');
  await expect(dm.locator('[data-threshold]')).toContainText('4+');
  await dm.getByLabel('Всем на ТВ').check();
  for (const [width, height] of [
    [320, 480],
    [320, 568],
    [375, 667],
    [360, 740],
    [844, 390],
    [480, 320],
    [1280, 720],
  ]) {
    await dm.setViewportSize({ width, height });
    await dm.evaluate(
      () =>
        new Promise((done) =>
          window.requestAnimationFrame(() => window.requestAnimationFrame(done)),
        ),
    );
    await fit(dm, [
      '[name=actor]',
      '[name=check]',
      '.scene-formula',
      '.audience',
      '[name=duration]',
      submit,
    ]);
  }
  await dm.locator('[name=reported]').check();
  const input = dm.locator('[name=total]');
  await input.fill('10');
  await expect(dm.locator('#total-range')).toContainText('4 +6 = 10');
  await dm.locator('[name=entryMode]').selectOption('face');
  await expect(input).toHaveValue('');
  await expect(dm.locator(submit)).toBeDisabled();
  await input.fill('4');
  await expect(dm.locator('#total-range')).toContainText('4 +6 = 10');
  await press(dm, submit);
  const card = dm.locator('[data-recent-check]');
  await expect(card).toContainText('4 +6 = 10 · Сл 10 · Успех');
  await expect(card).toContainText('Ровно по сложности');
  await expect(dm.locator('textarea')).toHaveValue('');
  await press(dm, '[data-dismiss]');
  await press(dm, '[data-action=dice]');
  await press(dm, '[data-recent-rolls]');
  await expect(dm.locator('#roll-list')).toContainText('Сл 10 · Успех');
  await expect(dm.locator('#roll-list button')).toHaveCount(0);
  await press(dm, '[data-dismiss]');
}

async function fit(page, selectors) {
  const bad = await page.evaluate((selectors) => {
    const rects = selectors.map((s) => document.querySelector(s).getBoundingClientRect());
    return rects.flatMap((box, i) => {
      if (
        box.top < -1 ||
        box.left < -1 ||
        box.bottom > innerHeight + 1 ||
        box.right > innerWidth + 1 ||
        !box.width ||
        !box.height
      )
        return [selectors[i]];
      return rects
        .slice(0, i)
        .flatMap((a, j) =>
          a.right > box.left + 1 &&
          a.left < box.right - 1 &&
          a.bottom > box.top + 1 &&
          a.top < box.bottom - 1
            ? [[selectors[i], selectors[j]]]
            : [],
        );
    });
  }, selectors);
  assert.deepEqual(bad, [], JSON.stringify(page.viewportSize()));
}

async function linked(dm) {
  const popup = dm.waitForEvent('popup');
  await showPlace(dm);
  const tv = await popup;
  await expect(tv.locator('.frame-place')).toBeVisible();
  const opened = dm.waitForEvent('popup');
  await press(dm, '#player-open');
  const p = await opened;
  const tap = (s) => press(p, s);
  const b = (s) => press(dm, s);
  await p.setViewportSize({ width: 390, height: 844 });
  await tap('#choose-hero');
  await tap('[data-hero=tess]');
  await tap('[data-prepare-check=ability]');
  await tap('[data-ability=dex]');
  await expect(p.locator('[name=skill]')).toHaveValue('dex');
  await expect(p.locator(route)).toHaveValue('self');
  await tap('[data-dismiss]');
  await tap('[data-phone-skills]');
  await tap('[data-prepare-check=skill]');
  await tap('[data-skill=investigation]');
  await expect(p.locator('[name=skill]')).toHaveValue('investigation');
  await expect(p.locator('#die-range')).toContainText('d20 +6');
  await expect(p.locator(route)).toHaveValue('self');
  await p.getByLabel('Всем на ТВ').check();
  await p.locator('[name=duration]').selectOption('15000');
  for (const [width, height] of [
    [320, 480],
    [320, 568],
    [375, 667],
    [844, 390],
    [480, 320],
    [568, 320],
    [390, 844],
  ]) {
    await p.setViewportSize({ width, height });
    await fit(p, ['[name=skill]', '#die-range', '.audience', '[name=duration]', submit]);
  }
  await tap(submit);
  const result = await visibleNumber(p);
  assert.equal(await visibleNumber(tv), result);
  for (const page of [p, tv])
    await expect(page.locator('#throw')).not.toContainText(/Сл |Успех|Неудача|Не хватило/);
  await tap('.end-throw');
  await tap('#dice-open');
  await tap('[data-recent-rolls]');
  await expect(p.locator('#roll-list')).toContainText('Результат на ТВ');
  await press(tv, '[data-next-throw]');
  await expect(p.locator('#roll-list')).toContainText('Показано на ТВ');
  await tap('#roll-list button');
  await expect(p.locator(route)).toHaveValue('self');
  await expect(p.locator('[name=skill]')).toHaveValue('investigation');
  await expect(p.locator('#throw')).toBeHidden();
  await tap('[data-dismiss]');
  await b('[data-action=guide]');
  await expect(dm.locator('[data-offer-hint]')).toContainText('Анализ · ' + result);
  await b('.guide-tools [data-dice]');
  await dm.locator('[name=reported]').check();
  await dm.locator('[name=entryMode]').selectOption('face');
  await dm.locator('[name=total]').fill('7');
  await b('[data-public-check]');
  await expect(dm.locator('[name=total]')).toHaveValue(result);
  await b('[data-public-check]');
  await expect(dm.locator('[name=actor]')).toHaveValue('finn');
  await expect(dm.locator('[name=entryMode]')).toHaveValue('face');
  await expect(dm.locator('[name=total]')).toHaveValue('7');
  await expect(dm.locator('#total-range')).toContainText('7 +3 = 10');
  await b('[data-dismiss]');
  await b('[data-offer-hint]');
  await expect(dm.locator('[name=total]')).toHaveValue(result);
  await b(submit);
  await expect(dm.locator('[data-recent-check]')).toContainText('С ТВ');
  await expect(dm.locator('[data-offer-hint]')).toHaveCount(0);
  await expect(dm.locator('textarea')).toHaveValue('');
  await b('.guide-tools [data-dice]');
  await b(submit);
  await visibleNumber(dm);
  for (const [width, height] of [
    [320, 480],
    [390, 844],
    [480, 320],
    [568, 320],
    [844, 390],
    [1280, 720],
  ]) {
    await dm.setViewportSize({ width, height });
    await fit(dm, ['.throw-caption', '.throw-receipt', '.end-throw', '[data-stop-tv]']);
  }
  await b('.end-throw');
  await tap('[data-skill=investigation]');
  await visibleNumber(p);
  await expect(p.locator('[data-roll-route]')).toHaveText('Только я');
  await expect(tv.locator('#throw')).toBeHidden();
  await tap('.end-throw');
  await tap('[data-open-weapons]');
  await tap('[data-weapon=rapier]');
  await tap(submit);
  await expect(p.locator('.throw-caption h2')).toHaveText('Урон · Рапира');
  await tap('.end-throw');
  await tap('#choose-hero');
  await tap('[data-hero=asya]');
  await tap('#dice-open');
  await expect(p.locator('[data-recent-rolls]')).toHaveCount(0);
  assert.equal(await tv.evaluate(() => !!window.RollRecords), false);
}

async function blocked(ctx, sheet) {
  const p = await ctx.newPage();
  await p.goto(sheet.href);
  await p.evaluate(() => {
    window.open = () => null;
    const faces = [3, 5];
    window.LighthouseDiceAssets.rollValue = () => faces.shift() ?? 1;
    window.LighthouseDiceAssets.load = async () => ({ createStage: async () => null });
  });
  await press(p, '#dice-open');
  await p.getByLabel('2d6', { exact: true }).check();
  await p.getByLabel('Модификатор').fill('-2');
  await p.getByLabel('Всем на ТВ').check();
  for (const [width, height] of [
    [320, 480],
    [320, 568],
    [375, 667],
    [844, 390],
    [480, 320],
    [568, 320],
    [390, 844],
  ]) {
    await p.setViewportSize({ width, height });
    await fit(p, [
      '[name=skill]',
      '.die-choices',
      '.mod-label input',
      '.audience',
      '[name=duration]',
      submit,
    ]);
  }
  await press(p, submit);
  await expect(p.locator('[data-roll-error]')).toBeVisible();
  await p.getByLabel('Только я').check();
  await press(p, submit);
  assert.equal(await visibleNumber(p), '6');
  await expect(p.locator('[data-state=static] .stage-sample')).toHaveText(['3', '5']);
  await expect(p.locator('.arithmetic')).toContainText('3 + 5 −2 = 6');
  await press(p, '.end-throw');
  await press(p, '#dice-open');
  await press(p, '[data-recent-rolls]');
  await expect(p.locator('#roll-list article')).toHaveCount(1);
  await p.reload();
  await press(p, '#dice-open');
  await expect(p.locator('[data-recent-rolls]')).toHaveCount(0);
}

export async function checkDice(browser, entry, sheet) {
  const ctx = await browser.newContext({
    offline: true,
    reducedMotion: 'reduce',
    viewport: { width: 1280, height: 720 },
  });
  const errors = [];
  ctx.setDefaultTimeout(5000);
  ctx.on('page', (p) => p.on('pageerror', (e) => errors.push(e.message)));
  ctx.on('request', (r) => {
    if (/^https?:/.test(r.url())) errors.push(r.url());
  });
  try {
    const dm = await ctx.newPage();
    await dm.goto(entry.href);
    assert.deepEqual(await dm.evaluate(values), { combinations: 210, bad: [] });
    await scenes(dm);
    await manual(dm);
    await linked(dm);
    await blocked(ctx, sheet);
    assert.deepEqual(errors, []);
  } finally {
    await ctx.close();
  }
}
