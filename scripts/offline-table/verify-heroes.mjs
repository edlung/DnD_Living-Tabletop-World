/* global window -- Evaluated in offline browser pages. */
import assert from 'node:assert/strict';
import { expect } from '@playwright/test';
import { download, load } from './verify-backup.mjs';

const click = (p, s) => p.locator(s).click();
const close = (p) => click(p, '[data-dismiss]');
const read = (p, key) => p.evaluate((k) => window.AtTable.read(k), key);
const hero = (p, id) => click(p, '[data-path-hero=' + id + ']');
const choose = (p, key) => click(p, '[data-choose-path=' + key + ']');
async function chapter(dm, n) {
  if (await dm.locator('#panel').isVisible()) await close(dm);
  await click(dm, '[data-action=chapters]');
  await click(dm, '[data-action=chapter-' + (n - 1) + ']');
  await click(dm, '[data-action=desk]');
}
async function note(p, s, text) {
  await click(p, s);
  await p.locator('[data-path-note]').fill(text);
  await click(p, '[data-path-save]');
  await expect(p.locator('[data-path-note]')).toHaveCount(0);
}
const earn = (p, k, t) => note(p, '[data-earn=' + k + ']', t);
async function story(dm) {
  const b = (s) => click(dm, s);
  const q = (s) => dm.locator(s);
  await chapter(dm, 12);
  await expect(q('[data-postcard]')).toHaveCount(0);
  await b('[data-mode=heroes]');
  await hero(dm, 'asya');
  await expect(q('[data-choose-path]')).toHaveCount(0);
  assert.equal(await read(dm, 'heroBook'), null);
  await chapter(dm, 3);
  await b('[data-mode=heroes]');
  await hero(dm, 'asya');
  await earn(dm, 'garden', 'Оставила последнюю грядку под <лён>');
  await expect(q('[data-choose-path]')).toHaveCount(1);
  await choose(dm, 'garden');
  await expect(q('[data-use-path]')).toBeVisible();
  await chapter(dm, 7);
  await expect(q('[data-move=garden]')).toContainText('Корни помнят');
  await b('[data-invitations] summary');
  await expect(q('[data-invite=asya]')).toContainText('под <лён>');
  await b('[data-follow=asya]');
  await expect(q('[data-path-hook]')).toBeVisible();
  await note(dm, '[data-use-path]', 'На крыше выросла живая стрелка');
  await expect(q('[data-use-path]')).toHaveCount(0);
  await expect(q('[data-choose-path]')).toHaveCount(0);
  await b('[data-mode=table]');
  await expect(q('[data-move=garden]')).toHaveCount(0);
  await b('[data-mode=heroes]');
  await hero(dm, 'asya');
  await note(dm, '[data-pact=finn]', 'Уберечь молодое дерево');
  await note(dm, '[data-strain=finn]', 'Ствол оказался слишком тонким');
  await note(dm, '[data-pact=tess]', 'Не уносить семена с острова');
  await hero(dm, 'tess');
  await expect(q('[data-duet=asya]')).toHaveCount(0);
  await note(dm, '[data-keep=asya]', 'Обменялись рисунками вместо семян');
  await b('[data-mode=table]');
  await b('[data-move=asya-tess]');
  await note(dm, '[data-duet=tess]', 'Оставили для почты цветные метки');
  await hero(dm, 'tess');
  await expect(q('[data-duet=asya]')).toHaveCount(0);
  await chapter(dm, 12);
  for (const id of ['asya', 'tess'])
    await expect(q('[data-postcard=' + id + ']')).toContainText('для почты');
  await expect(q('[data-postcard=asya]')).toContainText('живая стрелка');
  await expect(q('[data-postcard=finn]')).toContainText('Ствол оказался слишком тонким');
  await expect(q('[data-postcard=finn]')).not.toContainText('Слово сдержано');
  await expect(q('[data-postcard=tess]')).not.toContainText('Ствол оказался слишком тонким');
  await b('[data-mode=heroes]');
  await hero(dm, 'asya');
  await note(dm, '[data-gift]', 'Лида хранит горсть льна');
  await b('[data-history]');
  const copy = await download(dm);
  assert.equal(copy.version, 6);
  assert.equal(copy.data.extras.heroBook.heroes.asya.proofs.garden.scene, 6);
  assert.ok(!copy.data.extras.heroSheet);
  return copy;
}

export async function checkHeroes(browser, entry, player) {
  const context = await browser.newContext({
    offline: true,
    reducedMotion: 'reduce',
    viewport: { width: 1280, height: 820 },
  });
  const errors = [];
  context.on('weberror', (e) => errors.push(e.error().message));
  context.on('request', (r) => {
    if (/^https?:/.test(r.url())) errors.push(r.url());
  });
  context.setDefaultTimeout(8000);
  try {
    const dm = await context.newPage();
    await dm.goto(entry.href);
    const copy = await story(dm);
    const p = await context.newPage();
    await p.goto(player.href);
    await sheets(p, copy);
    await companions(p);
    await restore(dm, copy);
    await conflicts(dm, entry);
    assert.deepEqual(errors, []);
  } finally {
    await context.close();
  }
}

async function sheets(p, book) {
  const b = (s) => click(p, s);
  const q = (s) => p.locator(s);
  await p.setViewportSize({ width: 320, height: 568 });
  await b('[data-my-path]');
  assert.equal(await read(p, 'heroSheet'), null);
  assert.equal(
    await p.evaluate(() => Boolean(window.HeroScenes || window.Lighthouse || window.TableCouncil)),
    false,
  );
  await expect(q('#panel')).not.toContainText('живая стрелка');
  await b('[data-earn=welcome]');
  await q('[data-path-note]').fill('Оставила вход открытым');
  await p.reload();
  await b('[data-copies]');
  await expect(q('[data-export]')).toBeDisabled();
  await b('[data-pending] button');
  await expect(q('[data-path-note]')).toHaveValue('Оставила вход открытым');
  await b('[data-path-save]');
  await choose(p, 'welcome');
  await b('[data-alternative] > summary');
  await earn(p, 'garden', 'Спасла семена');
  await b('[data-alternative] > summary');
  await choose(p, 'garden');
  await b('[data-alternative] > summary');
  await choose(p, 'welcome');
  await note(p, '[data-use-path]', 'Пустила гостей в сад первой');
  await expect(q('[data-choose-path]')).toHaveCount(0);
  await expect(q('[data-gift]')).toBeVisible();
  assert.ok(await q('#panel').evaluate((e) => e.scrollWidth <= e.clientWidth + 1));
  await close(p);
  await expect(q('[data-my-path]')).toContainText('использован');
  await b('[data-copies]');
  const copy = await download(p);
  assert.equal(copy.version, 6);
  const row = copy.data.extras.heroSheet.heroes.asya;
  assert.equal(row.chosen, 'welcome');
  assert.equal(Object.hasOwn(row.use, 'scene'), false);
  assert.ok(!JSON.stringify(copy).includes('горсть льна'));
  await load(p, book, false);
  const injected = structuredClone(copy);
  injected.data.extras.heroSheet.heroes.asya.use.scene = 11;
  await load(p, injected, false);
  await load(p, { ...copy, version: 5 }, false);
  const legacy = structuredClone(copy);
  delete legacy.data.extras;
  legacy.version = 1;
  await load(p, legacy, true);
  await expect(q('[data-diff]')).toContainText('Пустила гостей');
  await Promise.all([p.waitForEvent('load'), b('[data-restore]')]);
  assert.equal(await read(p, 'heroSheet'), null);
  await b('[data-copies]');
  await load(p, copy, true);
  await Promise.all([p.waitForEvent('load'), b('[data-restore]')]);
  await b('[data-my-path]');
  await expect(q('[data-use-path]')).toHaveCount(0);
  await expect(q('#panel')).toContainText('Пустила гостей');
}
async function restore(dm, copy) {
  const b = (s) => click(dm, s);
  for (const breakIt of [
    (d) => delete d.heroes.asya.proofs.garden,
    (d) => (d.heroes.asya.chosen = 'welcome'),
    (d) => (d.heroes.asya.use = null),
    (d) => (d.heroes.asya.gift.scene = 36),
    (d) => (d.pairs['tess-asya'] = d.pairs['asya-tess']),
    (d) => (d.pairs['asya-tess'].kept = null),
    (d) => (d.pairs['asya-tess'].use.text = ' '),
    (d) => (d.heroes.asya.proofs.garden.text = 'x'.repeat(241)),
  ]) {
    const broken = structuredClone(copy);
    breakIt(broken.data.extras.heroBook);
    await load(dm, broken, false);
  }
  assert.deepEqual(await read(dm, 'heroBook'), copy.data.extras.heroBook);
  await b('.recovery summary');
  await dm.locator('[data-points] button').first().click();
  await expect(dm.locator('[data-diff]')).toContainText('Лида хранит');
  await Promise.all([dm.waitForEvent('load'), b('[data-restore]')]);
  assert.equal((await read(dm, 'heroBook')).heroes.asya.gift, null);
  await chapter(dm, 12);
  await b('[data-history]');
  await load(dm, copy, true);
  await Promise.all([dm.waitForEvent('load'), b('[data-restore]')]);
  await chapter(dm, 12);
  await expect(dm.locator('[data-postcard=asya]')).toContainText('Лида хранит');
  assert.equal(await read(dm, 'world'), null);
}

async function switchTo(p, id) {
  if (await p.locator('#panel').isVisible()) await close(p);
  await click(p, '#choose-hero');
  await click(p, '[data-hero=' + id + ']');
  await click(p, '[data-my-path]');
}
async function companions(p) {
  const hp = await read(p, 'hp-finn');
  const b = (s) => click(p, s);
  const alt = () => b('[data-alternative] > summary');
  await note(p, '[data-pact=finn]', 'Сохраним корни у переправы');
  await switchTo(p, 'finn');
  await note(p, '[data-strain=asya]', 'Для тропы не осталось места');
  await switchTo(p, 'asya');
  await expect(p.locator('[data-with=finn]')).toContainText('Для тропы');
  await expect(p.locator('[data-duet=finn]')).toHaveCount(0);
  await expect(p.locator('[data-strain=finn]')).toHaveCount(0);
  await note(p, '[data-keep=finn]', 'Увели дорожку вокруг дерева');
  await switchTo(p, 'finn');
  await expect(p.locator('[data-with=asya]')).toContainText('Тихая переправа');
  await note(p, '[data-duet=asya]', 'Помогли гостье пересечь ручей');
  await note(p, '[data-pact=tess]', 'Два рывка означают привал');
  await earn(p, 'bridge', 'Собрал трап из своих полок');
  await earn(p, 'teach', 'Дал ученице самой разметить пролёт');
  await choose(p, 'bridge');
  await alt();
  await choose(p, 'teach');
  await note(p, '[data-use-path]', 'Передал ход ученице');
  await note(p, '[data-gift]', 'Оставил листок на воротнике Тэс');
  await switchTo(p, 'tess');
  await note(p, '[data-keep=finn]', 'Сделали остановку по знаку Финна');
  await earn(p, 'guide', 'Встретила путешественника на полпути');
  await earn(p, 'trail', 'Проверила новую тропу');
  await choose(p, 'guide');
  await alt();
  await choose(p, 'trail');
  await note(p, '[data-use-path]', 'Провела всех мимо лужи');
  await note(p, '[data-gift]', 'Отдала карту с пустыми полями');
  await note(p, '[data-duet=finn]', 'Устроили новый путь к рынку');
  await switchTo(p, 'finn');
  await expect(p.locator('[data-duet]')).toHaveCount(0);
  const d = await read(p, 'heroSheet');
  assert.equal(d.pairs['asya-finn'].use.text, 'Помогли гостье пересечь ручей');
  assert.equal(d.pairs['finn-tess'].use.text, 'Устроили новый путь к рынку');
  assert.equal(d.heroes.asya.chosen, 'welcome');
  assert.equal(d.heroes.tess.chosen, 'trail');
  assert.equal(d.heroes.finn.chosen, 'teach');
  assert.equal(await read(p, 'hp-finn'), hp);
}
async function conflicts(dm, entry) {
  const b = (s) => click(dm, s);
  await b('[data-mode=heroes]');
  await hero(dm, 'finn');
  await b('[data-earn=bridge]');
  const form = dm.locator('[data-path-note]');
  await form.fill('Укрепил переправу');
  await hero(dm, 'tess');
  await expect(dm.locator('[data-earn=guide]')).toBeVisible();
  await hero(dm, 'finn');
  await expect(form).toHaveValue('Укрепил переправу');
  await dm.evaluate(() => {
    const original = window.Storage.prototype.setItem;
    window.Storage.prototype.setItem = function (k, v) {
      if (k.endsWith(':heroBook')) {
        window.Storage.prototype.setItem = original;
        throw Error('quota');
      }
      return original.call(this, k, v);
    };
  });
  await b('[data-path-save]');
  await expect(dm.locator('.panel-feedback')).toContainText('Не удалось сохранить');
  await expect(form).toHaveValue('Укрепил переправу');
  assert.equal((await read(dm, 'heroBook')).heroes.finn, undefined);
  await b('[data-path-save]');
  await choose(dm, 'bridge');
  await b('[data-use-path]');
  await form.fill('Первое окно');
  const second = await dm.context().newPage();
  await second.goto(entry.href);
  await chapter(second, 6);
  await click(second, '[data-move=bridge]');
  await note(second, '[data-use-path]', 'Снял нагрузку с края мостика');
  await expect
    .poll(async () => (await read(dm, 'heroBook')).heroes.finn.use?.text)
    .toBe('Снял нагрузку с края мостика');
  await b('[data-path-save]');
  await expect(dm.locator('.panel-feedback')).toContainText('другом окне');
  await expect(form).toHaveValue('Первое окно');
  dm.once('dialog', (d) => d.accept());
  await b('[data-path-cancel]');
  await expect(dm.locator('[data-use-path]')).toHaveCount(0);
  await expect(dm.locator('[data-personal]')).toContainText('Снял нагрузку');
  await second.close();
}

// The optional long replay uses the same scenes and checks as a regular game.
// Each pair designates one independent device for its agreement.
export function heroTour(variant) {
  const lines =
    variant === 'second'
      ? [
          [1, 'asya', 'earn=welcome', 'Уступила место за столом гостье с пристани'],
          [4, 'finn', 'earn=teach', 'Научил Тэс укреплять полку'],
          [5, 'tess', 'earn=guide', 'Вернулась за отставшим спутником'],
          [12, 'asya', 'strain=finn', 'Для крепления не хватило места'],
          [7, 'tess', 'strain=asya', 'Чужой человек прочёл наши метки'],
          [8, 'finn', 'strain=tess', 'Два рывка затерялись в шуме воды'],
          [14, 'tess', 'use-path', 'Вернулись по ленте за пределы отражения'],
          [17, 'finn', 'use-path', 'После первой ошибки Тэс пересобрала крепление'],
          [19, 'asya', 'duet=finn', 'Долго шли по берегу и догнали остальных'],
          [21, 'tess', 'duet=asya', 'Стерли метки и договорились с адресатом наедине'],
          [22, 'asya', 'use-path', 'Выслушала просьбу, которую заглушил звон'],
          [31, 'finn', 'duet=tess', 'С двух берегов заметили разные риски'],
        ]
      : [
          [1, 'asya', 'earn=garden', 'Оставила семена в земле у пристани'],
          [4, 'finn', 'earn=bridge', 'Соединил две полки дощечкой для общей почты'],
          [5, 'tess', 'earn=trail', 'Сама проверила путь над крышами'],
          [8, 'asya', 'use-path', 'У мокрого корня нашла новое русло'],
          [13, 'tess', 'use-path', 'Разведала дорогу мимо отражений'],
          [16, 'finn', 'use-path', 'На модели нашёл и заменил шаткую опору'],
          [19, 'asya', 'duet=finn', 'Помогли спутнику перебраться на причал'],
          [21, 'tess', 'duet=asya', 'Лепестками оставили знак почтальону'],
          [31, 'finn', 'duet=tess', 'Перенесли мостик к месту испытания'],
        ];
  lines.push(
    [6, 'asya', 'pact=finn', 'Сохраним корни на тропе'],
    [10, 'tess', 'pact=asya', 'Передадим дорогу только адресату'],
    [11, 'finn', 'pact=tess', 'Остановимся по двум рывкам ленты'],
    [9, 'asya', 'keep=finn', 'Отвели дорогу от дерева'],
    [13, 'tess', 'keep=asya', 'Выбрали знак вместе с адресатом'],
    [15, 'finn', 'keep=tess', 'Увидели знак и остановились'],
    [23, 'asya', 'gift', 'Соседка получила ключ от сада'],
    [24, 'tess', 'gift', 'Ленту передали следующему проводнику'],
    [33, 'finn', 'gift', 'Чертёж остался у ученицы'],
  );
  return async function step({ dm, players, tv, entry }) {
    const turns = lines.filter(([i]) => i === entry.i);
    if (!turns.length && entry.i !== 36) return;
    await close(dm);
    await click(dm, '[data-action=desk]');
    if (entry.i === 36) {
      entry.postcards = {};
      for (const id of Object.keys(players)) {
        const card = dm.locator('[data-postcard=' + id + ']');
        const gift = lines.find(([, actor, type]) => actor === id && type === 'gift')[3];
        await expect(card).toContainText(gift);
        entry.postcards[id] = await card.innerText();
      }
      const book = await read(dm, 'heroBook');
      assert.equal(Object.keys(book.pairs).length, 3);
      for (const bond of Object.values(book.pairs)) {
        assert.ok(bond.kept && bond.use);
        assert.equal(!!bond.strain, variant === 'second');
      }
      await expect(tv.locator('body')).not.toContainText('Чертёж остался');
    }
    for (const [, id, action, text] of turns) {
      const [name, key] = action.split('=');
      await click(dm, '[data-mode=heroes]');
      await hero(dm, id);
      const p = players[id];
      await click(p, '[data-my-path]');
      for (const page of [dm, p]) {
        await note(page, '[data-' + action + ']', text);
        if (name === 'earn') {
          await choose(page, key);
          await expect(page.locator('[data-use-path]')).toBeVisible();
        }
      }
      const row = await read(dm, 'heroBook');
      const local = await read(p, 'heroSheet');
      const pair = [id, key].sort().join('-');
      const at =
        name === 'earn'
          ? row.heroes[id].proofs[key]
          : key
            ? row.pairs[pair][{ duet: 'use', keep: 'kept' }[name] ?? name]
            : row.heroes[id][name === 'gift' ? 'gift' : 'use'];
      assert.equal(at.text, text);
      assert.equal(at.scene, entry.i - 1);
      assert.ok(JSON.stringify(local).includes(text));
      await expect(tv.locator('body')).not.toContainText(text);
      (entry.growth ??= []).push({ id, action, text });
      await close(p);
    }
    await close(dm);
    await click(dm, '[data-action=story]');
    await click(dm, '[data-tab=guide]');
  };
}
