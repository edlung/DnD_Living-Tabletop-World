/* global window, history -- Browser callbacks inside the local editions. */
import assert from 'node:assert/strict';
import { expect } from '@playwright/test';
import { download, load } from './verify-backup.mjs';

const click = (p, s) => p.locator(s).click();
const desk = (p) => click(p, '[data-action=desk]');
const close = (p) => click(p, '[data-dismiss]');
async function fit(p) {
  assert.ok(await p.locator('#panel').evaluate((d) => d.scrollWidth <= d.clientWidth + 1));
}
async function chapter(dm, number) {
  if (await dm.locator('#panel[open]').count()) await close(dm);
  await click(dm, '[data-action=chapters]');
  await click(dm, '[data-action=chapter-' + (number - 1) + ']');
  await desk(dm);
}
async function reloadAfter(p, s) {
  await Promise.all([p.waitForEvent('load'), click(p, s)]);
}
async function profile(p, n) {
  await click(p, '[data-profiles] summary');
  await reloadAfter(p, '[data-slot="' + n + '"]');
  await expect.poll(() => p.evaluate(() => window.TableSlots.id)).toBe(n);
}
async function tutorial(p, master) {
  if (master) await desk(p);
  const before = await p.evaluate(() => window.AtTable.read('hero'));
  const b = (s) => click(p, s);
  await b('[data-tutorial]');
  await b('[data-practice-hero=asya]');
  await b('[data-plan=wis]');
  await b('[data-wrong]');
  await expect(p.locator('.rehearsal [role=status]')).toContainText('лишнее');
  await b('[data-right]');
  await b('[data-rehearse-roll]');
  await expect(p.locator('[data-roll-result]')).toHaveAttribute('data-total', /^-?\d+$/);
  await b('.end-throw');
  await b('[data-compass=boat]');
  await expect(p.locator('.rehearsal')).toContainText('Письма пришли');
  await b('[data-complete]');
  if (master) await close(p);
  assert.equal(await p.evaluate(() => window.AtTable.read('hero')), before);
  if (master) assert.equal(await p.evaluate(() => window.AtTable.read('trail')), null);
}
async function nested(dm) {
  const b = (s) => click(dm, s);
  await dm.keyboard.press('ArrowRight');
  await desk(dm);
  await b('[data-guide]');
  await b('.guide-tools [data-dice]');
  await close(dm);
  await expect(dm.locator('#page-body')).toBeVisible();
  await close(dm);
  await expect(dm.locator('.desk-board')).toBeVisible();
  await b('[data-mode=evening]');
  await dm.locator('[data-evening] textarea').fill('Спросить о пароме');
  await dm.reload();
  await desk(dm);
  await b('[data-mode=evening]');
  const field = dm.locator('[data-evening] textarea');
  await expect(field).toHaveValue('Спросить о пароме');
  await field.fill('');
  await close(dm);
}
async function hookCoverage(dm) {
  const result = await dm.evaluate(() => {
    const pages = window.Lantern.pages;
    const routes = window.LighthouseEchoes;
    let links = 0;
    for (const { chapter } of window.Lantern.thumbs) {
      if (routes[chapter.key].length !== chapter.consequences.length) return false;
      for (const hook of routes[chapter.key]) {
        if (!hook.at.length || !hook.at.every((n) => pages.some((p) => p.chapter.number === n)))
          return false;
        links++;
      }
    }
    return links;
  });
  assert.equal(result, 27);
}
async function journey(dm) {
  const b = (s) => click(dm, s);
  const field = (s) => dm.locator(s);
  await chapter(dm, 5);
  await b('[data-link-choice] summary');
  await field('[data-outcome]').selectOption('0');
  await expect(field('[data-link-choice] p')).toContainText('Зеркало остаётся');
  await b('[data-mode=voyage]');
  await b('[data-arrived]');
  await expect(field('[data-stop]')).toHaveCount(1);
  await field('[name=subject]').selectOption('contacts/vey');
  await field('[name=tone]').selectOption('trust');
  await field('[name=reason]').fill('Сдержали слово у зеркала');
  await b('[data-contacts] form button');
  await expect(field('[data-ledger]')).toContainText('Сдержали');
  await field('[name=subject]').selectOption('shores/market');
  await field('[name=tone]').selectOption('trust');
  await b('[data-contacts] form button');
  await expect(field('[data-ledger] p')).toHaveCount(2);
  await field('[name=hp-tess]').fill('17');
  await field('[name=wish-tess]').fill('Проложить тропу для друзей');
  await b('[data-party] button');
  await expect.poll(() => dm.evaluate(() => window.TableWorld.current().party.tess?.hp)).toBe(17);
  await fit(dm);
  await chapter(dm, 3);
  await b('[data-mode=voyage]');
  await b('[data-arrived]');
  await expect(field('[data-stop]')).toHaveCount(2);
  assert.deepEqual(await dm.evaluate(() => window.TableWorld.routes().map((f) => f.chapter.key)), [
    'market',
    'orchard',
  ]);
  await close(dm);
  await b('[data-action=atlas]');
  await b('[data-action=close]');
  await chapter(dm, 9);
  await expect(field('[data-echo="market-0"]')).toContainText('Зеркало Вея');
  await expect(field('.world-bonds')).toContainText('Сдержали слово');
  await expect(field('.crew-member').filter({ hasText: 'Тэс' })).toContainText('17 / 24');
  await b('[data-echo="market-0"] details summary');
  const echo = field('[data-play-echo="market-0"]');
  await echo.locator('[name=actor]').selectOption('tess');
  await echo.locator('[name=memory]').fill('Нашли поправку под стеклом');
  await echo.locator('button').click();
  await expect(field('[data-echo="market-0"]')).toContainText('Сыграно');
  await dm.reload();
  await desk(dm);
  await expect(echo).toHaveCount(0);
  await chapter(dm, 12);
  await expect(field('[data-postcard=tess]')).toContainText('под стеклом');
  await expect(field('[data-postcard=tess]')).toContainText('тропу для друзей');
  await b('[data-invitations] summary');
  await expect(field('[data-invite]')).toHaveCount(3);
  await expect(field('[data-invite=tess]')).toContainText('под стеклом');
  await expect(field('[data-invite=finn]')).toContainText('пуговицу');
  await expect(field('[data-invite=asya]')).not.toContainText('под стеклом');
  await b('[data-history]');
  const copy = await download(dm);
  assert.equal(copy.version, 4);
  const bad = structuredClone(copy);
  bad.data.extras.world.played['market-0'].at = 0;
  await load(dm, bad, false);
  await profile(dm, 1);
  await desk(dm);
  await expect(field('[data-echo]')).toHaveCount(0);
  await expect(field('[data-postcard]')).toHaveCount(0);
  assert.deepEqual(await dm.evaluate(() => window.TableWorld.routes()), []);
  await chapter(dm, 5);
  await b('[data-link-choice] summary');
  await field('[data-outcome]').selectOption('1');
  await expect(field('[data-link-choice] p')).toContainText('забирает');
  await chapter(dm, 9);
  await expect(field('[data-echo="market-1"]')).toContainText('дежурить у лампы Базара');
  await expect(field('[data-echo="market-0"]')).toHaveCount(0);
  await b('[data-mode=find]');
  await field('[data-query]').fill('ШПУль');
  await expect(field('[data-found]').first()).toBeVisible();
  await field('[data-filter]').selectOption('Персонажи');
  await expect(field('[data-found]').first()).toContainText('Шпуль');
  await field('[data-query]').fill('несуществующаязапись');
  await expect(field('.book-matches')).toContainText('Измените');
  await b('[data-history]');
  await profile(dm, 0);
  await desk(dm);
  await expect(field('[data-postcard=tess]')).toContainText('под стеклом');
  await b('[data-history]');
  assert.deepEqual((await download(dm)).data.extras, copy.data.extras);
  await close(dm);
}
async function homecoming(dm) {
  const b = (s) => click(dm, s);
  await chapter(dm, 12);
  await b('[data-link-choice] summary');
  await dm.locator('[data-outcome]').selectOption('0');
  await expect(dm.locator('[data-play-echo="homecoming-0"]')).toHaveCount(1);
  await close(dm);
  await dm.keyboard.press('ArrowRight');
  await desk(dm);
  await b('[data-link-choice] summary');
  await dm.locator('[data-outcome]').selectOption('1');
  await expect(dm.locator('[data-echo="homecoming-0"]')).toContainText('несовместимые');
  await expect(dm.locator('[data-echo="homecoming-1"] form')).toHaveCount(0);
  await dm.locator('[data-outcome]').selectOption('2');
  await expect(dm.locator('[data-play-echo="homecoming-2"]')).toHaveCount(1);
  await expect(dm.locator('[data-play-echo="homecoming-0"]')).toHaveCount(1);
  await close(dm);
}
async function rounds(dm) {
  const b = (s) => click(dm, s);
  await b('[data-action=cast]');
  await b('[data-kind=battle]');
  await b('[data-private-battle]');
  await b('[data-effects] summary');
  await dm.locator('[name=effect]').fill('Держим свет');
  await b('[data-add-effect] button');
  await expect(dm.locator('.round-note')).toContainText('Держим свет');
  const steps = await dm.locator('.battle-token').count();
  for (let i = 0; i < steps; i++) await b('[data-turn]');
  await expect(dm.locator('.round-note')).toContainText('Истекло');
  await b('[data-previous-turn]');
  await expect(dm.locator('.timed')).toContainText('Осталось раундов · 1');
  await close(dm);
  await desk(dm);
  await b('[data-history]');
  const data = await download(dm);
  assert.equal(data.data.extras.timers['dock-keepers'][0].text, 'Держим свет');
  await load(dm, data, true);
  await reloadAfter(dm, '[data-restore]');
  await b('[data-action=cast]');
  await b('[data-kind=battle]');
  await b('[data-private-battle]');
  await b('[data-effects] summary');
  await expect(dm.locator('.timed')).toContainText('Держим свет');
  dm.once('dialog', (d) => d.accept());
  await b('[data-restart]');
  await expect(dm.locator('.timed')).toHaveCount(0);
  await close(dm);
}
async function display(dm) {
  const b = (s) => click(dm, s);
  await desk(dm);
  await b('[data-ambience] summary');
  await b('[data-listen]');
  await expect(dm.locator('[data-listen]')).toContainText('Остановить');
  for (const k of ['rain', 'harbor', 'sea', 'bells', 'wind'])
    await dm.locator('[data-bed]').selectOption(k);
  await b('[data-sound]');
  await expect(dm.locator('[data-listen]')).toContainText('Включить');
  await b('[data-pause]');
  const opened = dm.waitForEvent('popup');
  await b('[data-project]');
  const tv = await opened;
  for (const k of ['victory', 'rest', 'travel', 'evening']) {
    await dm.locator('#cast-select select').selectOption(k);
    if (k !== 'victory') await expect(tv.locator('.card-' + k)).toHaveCount(0);
    await b('[data-project]');
    await expect(tv.locator('.card-' + k)).toBeVisible();
    await expect(tv.locator('body')).not.toContainText(/стеклом|свет у|Сдержали слово/);
    assert.ok(
      await tv.evaluate(
        () =>
          !window.TableWorld &&
          !window.LighthouseEchoes &&
          !window.TableSpotlight &&
          !history.state?.['ltw:offline:points:master'],
      ),
    );
  }
  await b('[data-idle]');
  await expect(tv.locator('.frame-idle')).toBeVisible();
  await tv.close();
  await close(dm);
  await close(dm);
}
async function sheet(page) {
  const b = (s) => click(page, s);
  await b('[data-kit]');
  await page.locator('textarea').fill('Свой черновик');
  await page.reload();
  await b('[data-kit]');
  await expect(page.locator('textarea')).toHaveValue('Свой черновик');
  await b('[data-personal-notes] .solid');
  await expect(page.locator('[data-personal-notes] span')).toHaveText('Сохранено');
  await b('[data-gain]');
  await expect(page.locator('.stock output')).toHaveText('2');
  await b('[data-loss]');
  await expect(page.locator('.stock output')).toHaveText('1');
  await close(page);
  await b('[data-copies]');
  await b('.recovery summary');
  await page.locator('[data-points] button').first().click();
  await expect(page.locator('[data-diff]')).toContainText('× 2');
  await expect(page.locator('[data-diff]')).toContainText('× 1');
  await close(page);
  await b('[data-kit]');
  await b('[data-exchange] summary');
  await page.locator('[name=target]').selectOption('finn');
  // A rejected write to the recipient must roll the sender back.
  await page.evaluate(() => {
    const original = Storage.prototype.setItem;
    Storage.prototype.setItem = function (k, v) {
      if (k.endsWith('kit-finn')) {
        Storage.prototype.setItem = original;
        throw new Error('unavailable');
      }
      return original.call(this, k, v);
    };
  });
  await b('[data-give] button');
  await expect(page.locator('.panel-feedback')).toContainText('отменена');
  assert.equal(await page.evaluate(() => window.AtTable.read('kit-asya').items[0].count), 1);
  await b('[data-give] button');
  await expect(page.locator('.stock')).toHaveCount(0);
  await page.locator('[name=coins]').fill('7');
  await b('[data-purse] button');
  await expect(page.locator('[data-balance]')).toContainText('7');
  await page.locator('[name=direction]').selectOption('-1');
  await page.locator('[name=coins]').fill('9');
  await b('[data-purse] button');
  await expect(page.locator('.panel-feedback')).toContainText('Не хватает');
  await fit(page);
  await close(page);
  await b('[data-copies]');
  const copy = await download(page);
  assert.equal(copy.version, 4);
  assert.equal(copy.data.extras.purse.coins, 7);
  assert.equal(copy.data.extras.finn.items.length, 2);
  assert.equal(copy.data.extras.asya.notes, 'Свой черновик');
  assert.equal(Object.hasOwn(copy.data.extras, 'world'), false);
  await profile(page, 1);
  await b('[data-kit]');
  await expect(page.locator('textarea')).toHaveValue('');
  await b('[data-exchange] summary');
  await expect(page.locator('[data-balance]')).toContainText('0');
}
export async function checkDepth(browser, entry, player) {
  const context = await browser.newContext({
    offline: true,
    reducedMotion: 'reduce',
    viewport: { width: 1220, height: 810 },
  });
  const errors = [];
  context.on('weberror', (e) => errors.push(e.error().message));
  context.on('request', (r) => {
    if (/^https?:/.test(r.url())) errors.push(r.url());
  });
  context.setDefaultTimeout(16000);
  try {
    const dm = await context.newPage();
    await dm.goto(entry.href);
    await hookCoverage(dm);
    await tutorial(dm, true);
    await nested(dm);
    await journey(dm);
    await homecoming(dm);
    await rounds(dm);
    await display(dm);
    const p = await context.newPage();
    await p.setViewportSize({ width: 375, height: 780 });
    await p.goto(player.href);
    const bookData = () => dm.evaluate(() => ['trail', 'world'].map((k) => window.AtTable.read(k)));
    const before = await bookData();
    await tutorial(p, false);
    await sheet(p);
    assert.deepEqual(await bookData(), before);
    assert.deepEqual(errors, []);
  } finally {
    await context.close();
  }
}
