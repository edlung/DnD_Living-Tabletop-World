/* global window -- Evaluated in offline browser pages. */
import assert from 'node:assert/strict';
import { expect } from '@playwright/test';
import { download, load } from './verify-backup.mjs';
const click = (p, s) => p.locator(s).click();
const close = (p) => click(p, '[data-dismiss]');
const panel = (p) => p.locator('#panel');
async function chapter(dm, n, open = true) {
  if (await panel(dm).isVisible()) await close(dm);
  await click(dm, '[data-action=chapters]');
  await click(dm, '[data-action=chapter-' + (n - 1) + ']');
  await click(dm, '[data-action=desk]');
  if (open) await click(dm, '[data-mode=council]');
}
async function ready(dm) {
  for (const [i, id] of ['finn', 'asya', 'tess'].entries()) {
    await dm.locator('[data-duty="' + i + '"]').selectOption(id);
    await dm
      .locator('[data-deed="' + i + '"]')
      .fill(['Сверил карту с пристанью', 'Собрала смену у парома', 'Записала срок до пятницы'][i]);
  }
}
const state = (dm) => dm.evaluate(() => window.AtTable.read('council'));
async function run(dm) {
  const b = (s) => click(dm, s);
  const q = (s) => dm.locator(s);
  await b('[data-action=desk]');
  await expect(q('[data-mode=council]')).toHaveCount(0);
  await chapter(dm, 9);
  await expect(q('[data-proposal]')).toHaveCount(5);
  await b('[data-proposal=beacon]');
  await q('[data-voice=finn]').selectOption('amend');
  await q('[data-reason=finn]').fill('Соседи проверяют график');
  await b('[data-offer-tv=plans]');
  await expect(q('#cast-preview')).toContainText('Три предложения');
  await expect(q('#cast-preview')).not.toContainText('Соседи проверяют график');
  await close(dm);
  await expect(q('[data-reason=finn]')).toHaveValue('Соседи проверяют график');
  await dm.reload();
  await chapter(dm, 9);
  await b('[data-history]');
  await expect(q('[data-export]')).toBeDisabled();
  await b('[data-pending] button');
  await expect(q('[data-reason=finn]')).toHaveValue('Соседи проверяют график');
  await b('[data-save-plan]');
  await expect.poll(() => state(dm)).toMatchObject({ plan: 'beacon', seal: null });
  await expect(q('[data-confirm-plan]')).toHaveCount(0);
  assert.equal(await dm.evaluate(() => window.AtTable.read('trail')), null);
  await dm.reload();
  await chapter(dm, 11);
  await expect(q('[data-reason=finn]')).toHaveValue('Соседи проверяют график');
  await expect(q('[data-confirm-plan]')).toBeDisabled();
  await b('[data-signal=growth]');
  await q('[data-observed]').fill('Струйка дошла до нижнего сада');
  await b('[data-response="1"]');
  await ready(dm);
  await expect(q('[data-confirm-plan]')).toBeEnabled();
  await b('[data-save-plan]');
  await expect
    .poll(() => state(dm))
    .toMatchObject({ trial: { signal: 'growth', response: 1 }, seal: null });
  await dm.evaluate(() => {
    const original = window.Storage.prototype.setItem;
    window.Storage.prototype.setItem = function (k, v) {
      if (k.endsWith(':trail')) {
        Storage.prototype.setItem = original;
        throw Error('quota');
      }
      return original.call(this, k, v);
    };
  });
  dm.once('dialog', (d) => d.accept());
  await b('[data-confirm-plan]');
  await expect(q('.panel-feedback')).toContainText('сохранить');
  assert.equal((await state(dm)).seal, null);
  assert.equal(await dm.evaluate(() => window.AtTable.read('trail')), null);
  dm.once('dialog', (d) => d.accept());
  await b('[data-confirm-plan]');
  await expect(q('[data-ratified]')).toContainText('Общий Маяк');
  assert.equal(await dm.evaluate(() => window.AtTable.read('trail').paths['32']), 0);
  await chapter(dm, 12, false);
  await expect(q('[data-landfall]')).toContainText('нижнего сада');
  await expect(q('[data-amendment=finn]')).toContainText('Соседи проверяют график');
  await expect(q('[data-postcard=tess]')).toContainText('до пятницы');
  await expect(q('[data-postcard=finn]')).not.toContainText('до пятницы');
  await b('[data-history]');
  const copy = await download(dm);
  assert.equal(copy.version, 5);
  const bad = structuredClone(copy);
  bad.data.extras.council.trial.response = 4;
  await load(dm, bad, false);
  const missing = structuredClone(copy);
  missing.data.extras.council.actions[1].text = '';
  await load(dm, missing, false);
  const tampered = structuredClone(copy);
  tampered.data.extras.council.actions[0].actor = 'runa';
  await load(dm, tampered, false);
  await load(dm, { ...copy, version: 4 }, false);
  return copy;
}
export async function checkCouncil(browser, entry, player) {
  const ctx = await browser.newContext({
    offline: true,
    reducedMotion: 'reduce',
    viewport: { width: 1280, height: 830 },
  });
  const errors = [];
  ctx.on('weberror', (e) => errors.push(e.error().message));
  ctx.on('request', (r) => {
    if (/^https?:/.test(r.url())) errors.push(r.url());
  });
  ctx.setDefaultTimeout(14000);
  try {
    const dm = await ctx.newPage();
    await dm.goto(entry.href);
    const copy = await run(dm);
    await alternatives(dm, copy);
    const p = await ctx.newPage();
    await p.goto(player.href);
    await speech(p);
    assert.deepEqual(errors, []);
  } finally {
    await ctx.close();
  }
}

async function alternatives(dm, copy) {
  const b = (s) => click(dm, s);
  const q = (s) => dm.locator(s);
  await chapter(dm, 11);
  dm.once('dialog', (d) => d.accept());
  await b('[data-revise-plan]');
  await expect(q('[data-confirm-plan]')).toBeVisible();
  assert.deepEqual(await dm.evaluate(() => window.AtTable.read('trail').paths), {});
  for (const [plan, signal, choice] of [
    ['harbor', null, 3],
    ['lanterns', 'current', 1],
    ['pause', 'voices', 2],
    ['custom', 'course', null],
  ]) {
    await b('.proposals summary');
    dm.once('dialog', (d) => d.accept());
    await b('[data-proposal=' + plan + ']');
    await expect(q('[data-deed="0"]')).toHaveValue('');
    if (plan === 'custom') await q('[data-custom]').fill('Плавучая почта');
    if (signal) {
      await b('[data-signal=' + signal + ']');
      await q('[data-observed]').fill('Почта вернулась с ответом');
      if (plan === 'custom') {
        await b('[data-response="2"]');
        await q('[data-other]').fill('Отдали место в лодке почтальону');
      } else await b('[data-response="0"]');
    } else await expect(q('[data-signal]')).toHaveCount(0);
    await ready(dm);
    dm.once('dialog', (d) => d.accept());
    await b('[data-confirm-plan]');
    await expect(q('[data-ratified]')).toBeVisible();
    assert.equal(await dm.evaluate(() => window.AtTable.read('trail').paths['32'] ?? null), choice);
    await chapter(dm, 12, false);
    await expect(q('[data-landfall]')).toBeVisible();
    if (plan === 'custom') {
      await expect(q('[data-landfall]')).toContainText('Плавучая почта');
      await expect(q('[data-landfall]')).toContainText('почтальону');
    }
    await chapter(dm, 11);
    dm.once('dialog', (d) => d.accept());
    await b('[data-revise-plan]');
    await expect(q('[data-confirm-plan]')).toBeVisible();
  }
  await b('[data-history]');
  await load(dm, copy, true);
  await expect(q('[data-diff]')).toContainText('Соседи проверяют график');
  await Promise.all([dm.waitForEvent('load'), b('[data-restore]')]);
  await chapter(dm, 12, false);
  await expect(q('[data-landfall]')).toContainText('нижнего сада');
  await chapter(dm, 11, false);
  await b('[data-link-choice] summary');
  await q('[data-outcome]').selectOption('1');
  await expect(q('[data-link-choice] p')).toContainText('длиннее');
  await chapter(dm, 12, false);
  await expect(q('[data-landfall]')).toHaveCount(0);
  await expect(q('[data-disputed]')).toBeVisible();
  await expect(q('[data-postcard=tess]')).toHaveCount(0);
}
async function speech(p) {
  const b = (s) => click(p, s);
  await p.setViewportSize({ width: 320, height: 568 });
  await b('[data-kit]');
  await p.locator('textarea').fill('Оставить в секрете');
  await b('[data-speech] summary');
  await b('[data-say=amend]');
  await expect(p.locator('[data-line]')).toContainText('Ася');
  await b('[data-add-line]');
  await expect(p.locator('textarea')).toHaveValue(/^Оставить в секрете\n.+/);
  await b('[data-personal-notes] .solid');
  await expect(p.locator('[data-personal-notes] span')).toHaveText('Сохранено');
  assert.ok(await panel(p).evaluate((el) => el.scrollWidth <= el.clientWidth + 1));
  await close(p);
  await b('[data-copies]');
  const data = await download(p);
  assert.equal(data.version, 3);
  assert.equal(Object.hasOwn(data.data.extras, 'council'), false);
  assert.equal(
    await p.evaluate(() => Boolean(window.TableCouncil || window.CouncilStories)),
    false,
  );
}
