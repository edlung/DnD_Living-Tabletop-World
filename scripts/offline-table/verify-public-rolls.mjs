/* global window -- These checks run inside the offline book or sheet. */
import assert from 'node:assert/strict';
import { expect } from '@playwright/test';
import { openTV, showPlace } from './verify-stage.mjs';

const click = (page, selector) => page.locator(selector).click();
const submit = '#roll-form [type=submit]';
const use = '[data-public-check]';
const phase = (page, value) =>
  expect(page.locator('[data-roll-route]')).toHaveAttribute('data-phase', value);
const total = async (page) => {
  const result = page.locator('[data-roll-result]');
  await expect(result).toHaveAttribute('data-total', /^-?\d+$/);
  return result.getAttribute('data-total');
};
async function begin(player, key, duration = '15000') {
  await click(player, '#dice-open');
  const period = player.locator('[name=duration]');
  await expect(period).toBeHidden();
  await player.locator('[name=skill]').selectOption(key);
  await player.getByLabel('Всем на ТВ').check();
  await expect(period).toHaveValue('3100');
  await period.selectOption(duration);
  await click(player, submit);
}
async function protocol(dm) {
  const result = await dm.evaluate(() => {
    const link = window.RollLink;
    const roll = window.TableRolls.create('asya', 20, 1, 3, 'perception');
    const outgoing = link.packet(roll, 7000);
    const { id } = outgoing;
    const phases = [];
    const relay = link.relay(() => true);
    const accept = () =>
      relay.queue(
        outgoing,
        (p) => phases.push(p.phase),
        () => phases.push('offered'),
      );
    const rejected = [
      link.valid({ ...outgoing, dc: 10 }),
      link.valid({ ...outgoing, duration: 60 }),
      link.valid({ ...outgoing, roll: { ...roll, verdict: 'private' } }),
      link.valid({ ...outgoing, roll: { ...roll, faces: [21] } }),
      Boolean(window.TableSceneChecks.capture({ ...roll, modifier: 20 })),
      Boolean(window.TableSceneChecks.capture({ ...roll, check: '' })),
    ];
    const requests = [accept(), accept()];
    relay.acknowledge(link.status(id, 'visible'));
    relay.acknowledge(link.status(window.TableWindows.nonce(), 'queued'));
    relay.acknowledge({ ...link.status(id, 'queued'), extra: 1 });
    const early = phases.length;
    for (const phase of ['queued', 'rolling', 'visible', 'visible', 'done', 'done'])
      relay.acknowledge(link.status(id, phase));
    relay.clear();
    return { rejected, requests, early, phases };
  });
  assert.deepEqual(result, {
    rejected: Array(6).fill(false),
    requests: [true, false],
    early: 0,
    phases: ['queued', 'rolling', 'visible', 'offered', 'done'],
  });
}
async function checkScene(dm, player, tv) {
  const b = (s) => click(dm, s);
  await b('[data-action=guide]');
  await b('.guide-tools [data-dice]');
  const input = dm.locator('[name=total]');
  await dm.locator('[name=actor]').selectOption('tess');
  await dm.locator('[name=reported]').check();
  await input.fill('9');
  // A private roll and a shared but unrelated skill cannot become a scene check.
  await player.getByText('Навыки', { exact: true }).click();
  await click(player, '[data-skill=perception]');
  await total(player);
  await expect(player.locator('[data-roll-route]')).toHaveText('Только я');
  await expect(tv.locator('#throw')).toBeHidden();
  await expect(dm.locator(use)).toHaveCount(0);
  await click(player, '.end-throw');
  await begin(player, 'persuasion');
  await phase(player, 'visible');
  await expect(dm.locator(use)).toHaveCount(0);
  await click(player, '.end-throw');
  await begin(player, 'perception', '7000');
  await phase(player, 'queued');
  await expect(dm.locator(use)).toHaveCount(0);
  await expect(tv.locator('[data-next-throw]')).toContainText('Следующий');
  await click(tv, '[data-next-throw]');
  await phase(player, 'visible');
  const number = await total(player);
  assert.equal(await total(tv), number);
  for (const p of [player, tv]) {
    await expect(p.locator('#throw')).not.toContainText(/Сл \d|Успех|Неудача/);
  }
  await expect(dm.locator(use)).toHaveText('Использовать бросок');
  await expect(input).toHaveValue('9');
  await expect(dm.locator('[name=actor]')).toHaveValue('tess');
  await b(use);
  await expect(dm.locator('[name=actor]')).toHaveValue('asya');
  await expect(input).toHaveValue(number);
  await expect(dm.locator('[name=reported]')).toBeChecked();
  await expect(dm.locator(submit)).toHaveText('Сверить со Сл');
  await expect(dm.locator('[data-recent-check]')).toHaveCount(0);
  for (const [width, height] of [
    [568, 320],
    [320, 480],
  ]) {
    await dm.setViewportSize({ width, height });
    await expect(dm.locator(submit)).toBeInViewport({ ratio: 0.99 });
    await expect(dm.locator(use)).toBeInViewport({ ratio: 0.99 });
    assert.ok(await dm.locator('#panel').evaluate((d) => d.scrollWidth <= d.clientWidth + 1));
  }
  await dm.setViewportSize({ width: 1280, height: 800 });
  await b(submit);
  const reminder = dm.locator('[data-recent-check]');
  await expect(reminder).toContainText('С ТВ');
  await expect(dm.locator('.guide-tools [data-dice]')).not.toHaveAttribute('data-shared', 'ТВ');
  await expect(reminder).toContainText(
    `= ${number} · Сл 10 · ${Number(number) >= 10 ? 'Успех' : 'Неудача'}`,
  );
  await expect(dm.locator('textarea')).toHaveValue('');
  await expect(dm.locator('#throw')).toBeHidden();
  await b('.guide-tools [data-dice]');
  await expect(dm.locator(use)).toHaveCount(0);
  await b('[data-dismiss]');
  await expect(reminder).toBeVisible();
  await b('[data-dismiss]');
  await expect(player.locator('[data-roll-route]')).toHaveAttribute('data-phase', 'done', {
    timeout: 11000,
  });
  await expect(tv.locator('.frame-place')).toBeVisible();
  await expect(tv.locator('#throw')).toBeHidden();
  await click(player, '.end-throw');
}

async function interruptions(dm, player, tv) {
  const b = (s) => click(dm, s);
  await begin(player, 'perception');
  await phase(player, 'visible');
  await click(player, '.end-throw');
  await begin(player, 'perception');
  await phase(player, 'queued');
  await dm.keyboard.press('ArrowRight');
  await dm.keyboard.press('ArrowLeft');
  await click(tv, '[data-next-throw]');
  await phase(player, 'visible');
  await b('[data-action=guide]');
  await b('.guide-tools [data-dice]');
  await expect(dm.locator(use)).toHaveCount(0);
  await b('[data-dismiss]');
  await expect(dm.locator('#page-body')).toBeVisible();
  await b('[data-dismiss]');
  await click(player, '.end-throw');
  await begin(player, 'perception');
  await phase(player, 'queued');
  await openTV(dm);
  await b('[data-idle]');
  await phase(player, 'cancelled');
  await expect(tv.locator('#throw')).toBeHidden();
  await expect(tv.locator('.frame-place')).toHaveCount(0);
  await b('[data-dismiss]');
  await click(player, '.end-throw');
  await showPlace(dm);
  await begin(player, 'perception');
  await phase(player, 'visible');
  await b('[data-action=guide]');
  await expect(dm.locator('.guide-tools [data-dice]')).toHaveAttribute('data-shared', 'ТВ');
  await b('.guide-tools [data-dice]');
  await b(use);
  await tv.reload();
  await phase(player, 'cancelled');
  await expect(tv.locator('.frame-place')).toBeVisible();
  await expect(tv.locator('#throw')).toBeHidden();
  await expect(dm.locator(use)).toHaveCount(0);
  await expect(dm.locator('[name=total]')).toHaveValue('');
  await expect(dm.locator(submit)).toBeDisabled();
  await expect(dm.locator('.panel-feedback')).toContainText('недоступен');
  await dm.close();
  await expect(tv.locator('#frame')).toContainText('Ожидание подключения');
  await click(player, '.end-throw');
  await click(player, '#dice-open');
  await expect(player.getByLabel('Всем на ТВ')).toBeDisabled();
}

async function standalone(ctx, sheet) {
  const player = await ctx.newPage();
  await player.goto(sheet.href);
  const popup = player.waitForEvent('popup');
  await begin(player, 'perception');
  const tv = await popup;
  await phase(player, 'visible');
  assert.equal(await total(player), await total(tv));
  await expect(player.locator('[data-roll-route]')).toContainText('Отдельное окно');
  await tv.close();
  await phase(player, 'cancelled');
  await total(player);
}

export async function checkPublicRolls(browser, entry, sheet) {
  const ctx = await browser.newContext({
    offline: true,
    reducedMotion: 'reduce',
    viewport: { width: 1280, height: 800 },
  });
  ctx.setDefaultTimeout(9000);
  const errors = [];
  ctx.on('weberror', (e) => errors.push(e.error().message));
  ctx.on('request', (request) => {
    if (/^https?:/i.test(request.url())) errors.push(request.url());
  });
  try {
    const dm = await ctx.newPage();
    await dm.goto(entry.href);
    await protocol(dm);
    await dm.keyboard.press('ArrowRight');
    const popup = dm.waitForEvent('popup');
    await showPlace(dm);
    const tv = await popup;
    await expect(tv.locator('.frame-place')).toBeVisible();
    const linked = dm.waitForEvent('popup');
    await click(dm, '#player-open');
    const player = await linked;
    await player.setViewportSize({ width: 390, height: 844 });
    await checkScene(dm, player, tv);
    await interruptions(dm, player, tv);
    await standalone(ctx, sheet);
    assert.deepEqual(errors, []);
  } finally {
    await ctx.close();
  }
}
