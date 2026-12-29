import { expect, test, type Page } from '@playwright/test';

import { leafTo, openTurn, playHere, sceneName, tableOf, toPage } from './evening-steps.ts';
import { waitForLinkedPhone } from './linked-phone.ts';
import { atLeast, begin, heroCode, openBook, phoneAt, press, seen, tab } from './the-book.ts';

/**
 * The story of «Маяк Между Ветрами» as a table lives it: one fate for one person, the choices of
 * an evening told on the TV, the islands in any order, finds apart from the steps — and all twelve
 * evenings with their thirty-six scenes led with a linked phone and a TV.
 */
// Several screens drawn by one machine: with less motion the table draws only what changes.
test.use({ contextOptions: { reducedMotion: 'reduce' } });

/** Opens an evening at its beginning and begins it there, played before or not. */
async function lead(page: Page, evening: number): Promise<void> {
  await toPage(page, evening, 'opening');
  await tab(page, 'journal');
  await press(page, '[data-act="evening-start"]');
  await expect(page.locator('.leaf.r')).toContainText('Вечер идёт');
}
const end = async (page: Page): Promise<void> => {
  await press(page, '.close-evening [data-act="evening-end"]');
  await expect(page.locator('.closing')).toBeVisible();
};
/** How a turn of the evening's end is marked: pressed, it goes into the evening's summary. */
const outcome = (page: Page) => page.locator('.leaf.r [data-act="outcome"]');
async function mark(page: Page, words: string): Promise<void> {
  await openTurn(page, words);
  const was = await outcome(page).innerText();
  await outcome(page).click();
  await expect(outcome(page)).not.toHaveText(was);
}
async function isSo(page: Page, words: string, so: boolean): Promise<void> {
  await openTurn(page, words);
  await expect(outcome(page)).toHaveText(so ? 'Снять: вышло иначе' : 'Так и вышло');
}
/** Lays the evening's summary on the table before the evening is closed. */
async function summary(page: Page): Promise<void> {
  const lay = page.locator('.close-apart [data-act="cast"][data-view*=\'"tonight"\']');
  if (!(await lay.isVisible())) await page.locator('.close-evening .close-apart summary').click();
  await lay.click();
}
const leafOf = (tv: Page) => tv.locator('.t-leaf');

test('one fate for Severin, an independent pause, and the same choice on a replay', async ({
  page,
}) => {
  const errors = await openBook(page);
  const tv = await tableOf(page);
  const kept = 'Северин остался ограниченным специалистом';
  const gone = 'Северин отстранён';
  const pause = 'Была выбрана короткая пауза';
  await lead(page, 12);
  await toPage(page, 12, 'ending');
  await mark(page, kept);
  await mark(page, gone);
  await mark(page, pause);
  await isSo(page, kept, false);
  await isSo(page, gone, true);
  await summary(page);
  const card = leafOf(tv);
  await expect(card).toContainText(gone);
  await expect(card).toContainText(pause);
  await expect(card).not.toContainText(kept);
  await mark(page, kept);
  await isSo(page, gone, false);
  await mark(page, gone);
  await end(page);
  await expect(card).toContainText(gone);
  await expect(card).not.toContainText(kept);
  // The closed evening keeps what was decided, and nothing there changes it any more.
  await expect(page.locator('.closing .decision-pages')).toContainText(gone);
  await expect(page.locator('.closing .decision-pages')).not.toContainText(kept);
  await expect(outcome(page)).toHaveCount(0);

  // Led once more, the evening is decided anew.
  await lead(page, 12);
  await toPage(page, 12, 'ending');
  await isSo(page, gone, false);
  await mark(page, gone);
  await summary(page);
  await expect(card).toContainText(gone);
  await expect(card).not.toContainText(pause);
  await mark(page, kept);
  await summary(page);
  await expect(card).toContainText(kept);
  await expect(card).not.toContainText(gone);
  await end(page);

  // Another evening asks of the same person by itself.
  await lead(page, 10);
  await toPage(page, 10, 'ending');
  await isSo(page, gone, false);
  await mark(page, gone);
  await end(page);
  await lead(page, 10);
  await toPage(page, 10, 'ending');
  await isSo(page, gone, false);
  await mark(page, gone);
  await summary(page);
  await expect(card).toContainText(gone);
  expect(errors).toEqual([]);
});

test('the master reads where each choice leads, and any of them can be the evening’s', async ({
  page,
}) => {
  const errors = await openBook(page);
  const tv = await tableOf(page);
  await lead(page, 11);
  await toPage(page, 11, 'ending');
  for (const words of [
    'Общий Маяк обновлён',
    'Создана сеть фонарей',
    'Согласована короткая пауза',
    'Выбрана безопасная стоянка',
  ]) {
    await mark(page, words);
    // What follows of it stands beside the choice, for the master alone.
    const after = page.locator('.st.k-turn.on .text');
    expect((await after.innerText()).length).toBeGreaterThan(20);
    await mark(page, words);
  }
  await end(page);
  const shelter = 'Выбрана безопасная стоянка';
  await lead(page, 11);
  await toPage(page, 11, 'ending');
  await mark(page, shelter);
  await summary(page);
  await expect(leafOf(tv)).toContainText(shelter);
  await end(page);

  // A retreat is an outcome like the others, and one takes the place of another.
  await lead(page, 1);
  await toPage(page, 1, 'ending');
  const choices = [
    'Герои помогли смотрителям без боя',
    'Группа победила смотрителей',
    'Группа отступила к служебному входу',
  ];
  for (const words of choices) await mark(page, words);
  await expect(page.locator('.st.k-turn.on')).toContainText('Руна');
  await isSo(page, choices[0] ?? '', false);
  await isSo(page, choices[1] ?? '', false);
  await summary(page);
  await expect(leafOf(tv)).toContainText('Группа отступила к служебному входу');
  await expect(leafOf(tv)).not.toContainText('Руна');
  expect(errors).toEqual([]);
});

test('an evening led again names the choice of the last time', async ({ page }) => {
  await openBook(page);
  await lead(page, 10);
  await toPage(page, 10, 'ending');
  await mark(page, 'Северин отстранён');
  await expect(page.locator('.st.k-turn', { hasText: 'Северин отстранён' })).toHaveClass(/told/);
  await end(page);
  await lead(page, 10);
  await toPage(page, 10, 'ending');
  await openTurn(page, 'Северин отстранён');
  await expect(page.locator('.leaf.r')).toContainText(/в прошлый раз/i);
});

test('islands already played are marked in the master’s choice; the chosen one opens next', async ({
  page,
}) => {
  const errors = await openBook(page);
  await lead(page, 1);
  await toPage(page, 1, 'ending');
  await end(page);
  await press(page, '.closing [data-act="go"]');
  await expect(sceneName(page)).toHaveText('Дом, который выбрал дорогу');
  await tab(page, 'gather');
  await expect(seen(page, '[data-act="g-begin"]').first()).toContainText('Начать вечер второй');
  await begin(page);
  await expect(sceneName(page)).toHaveText('Дом, который выбрал дорогу');
  for (const evening of [2, 4, 3]) {
    if (evening !== 2) await lead(page, evening);
    await toPage(page, evening, 'ending');
    await end(page);
  }
  // The islands go in any order: the master picks the next one; those already played are marked.
  const ways = page.locator('.closing [data-act="go"]');
  await expect(ways).toHaveCount(6);
  await expect(ways.filter({ hasText: 'Книга с двумя правдивыми концами' })).toContainText('были');
  const next = ways.filter({ hasText: 'Цена хорошей истории' });
  await expect(next).not.toContainText('были');
  await next.click();
  await expect(sceneName(page)).toHaveText('Цена хорошей истории');
  expect(errors).toEqual([]);
});

test('a find is confirmed apart from its step, and the epilogue asks for no check', async ({
  page,
}) => {
  const errors = await openBook(page);
  await tab(page, 'gather');
  await begin(page);
  await toPage(page, 1, 1);
  await leafTo(page, '.st.k-roll');
  await expect(page.locator('.st.k-roll')).toContainText('Хочет игрок бросить к20 — пусть');
  await page.locator('.st.k-roll .open').click();
  await expect(page.locator('.leaf.r [data-act="g-ask"]')).toHaveCount(0);
  await expect(seen(page, '.seals [data-tool="dice"]')).toHaveCount(1);

  await toPage(page, 1, 2);
  const step = page.locator('.spread > .leaf.l .st.k-clue').filter({ hasText: 'Квитанция' });
  await leafTo(page, '.st.k-clue:has-text("Квитанция")');
  await step.locator('.open').click();
  const found = seen(page, '.leaf.r [data-act="g-found"][data-key="festival-loop"]');
  await expect(found).toHaveText('Стол нашёл');
  const number = await step.locator('.tick').getAttribute('data-n');
  await step.locator('.tick').click();
  await leafTo(page, `.tick[data-n="${number ?? ''}"]`);
  await expect(step.locator('.tick')).toHaveAttribute('aria-pressed', 'true');
  await step.locator('.open').click();
  await expect(found).toHaveText('Стол нашёл');
  await found.click();
  await expect(found).toHaveText('Находка записана. Снять');

  const list = page.locator('.finds .tick[data-key="festival-loop"]');
  await tab(page, 'journal');
  await press(page, '[data-act="g-tab"][data-tab="finds"]');
  await expect(list).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('.leaf.l .tool')).toContainText('Найдено 1 из 22');
  await tab(page, 'story');
  await step.locator('.open').click();
  await found.click();
  await expect(found).toHaveText('Стол нашёл');
  await tab(page, 'journal');
  await press(page, '[data-act="g-tab"][data-tab="finds"]');
  await expect(list).toHaveAttribute('aria-pressed', 'false');
  await expect(page.locator('.leaf.l .tool')).toContainText('Найдено 0 из 22');

  await toPage(page, 12, 3);
  await leafTo(page, '.st.k-roll');
  await expect(page.locator('.st.k-roll')).toContainText('Никаких проверок');
  await page.locator('.st.k-roll .open').click();
  await expect(page.locator('.leaf.r [data-act="g-ask"]')).toHaveCount(0);
  await expect(seen(page, '.seals [data-tool="dice"]')).toHaveCount(1);
  expect(errors).toEqual([]);
});

test('a scene without a check in its steps still says what its check is', async ({ page }) => {
  await openBook(page);
  await toPage(page, 1, 3);
  await expect(page.locator('.leaf.r')).toContainText('бросок не требуется');
});

test('a laptop player can use hit points in the middle of the attack list', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto('/#player-lighthouse');
  await page.locator('.choose a').filter({ hasText: 'Тэс' }).click();
  const hp = page.locator('.hp-open');
  await expect(hp).toBeInViewport({ ratio: 1 });
  await page.locator('.player .stats').scrollIntoViewIfNeeded();
  await expect(hp).toBeInViewport({ ratio: 1 });
  await hp.click();
  const sheet = page.getByRole('dialog', { name: 'Хиты' });
  const max = Number(await hp.locator('.hp-now').innerText());
  await expect(sheet).toBeVisible();
  await page.keyboard.press('3');
  await sheet.getByRole('button', { name: 'Урон', exact: true }).click();
  await expect(hp.locator('.hp-now')).toHaveText(String(max - 3));
  await hp.focus();
  await page.keyboard.press('Enter');
  await page.keyboard.press('3');
  await sheet.getByRole('button', { name: 'Лечение', exact: true }).press('Enter');
  await expect(hp.locator('.hp-now')).toHaveText(String(max));
});

test('the master, a linked player and the TV complete all twelve evenings and thirty-six scenes', async ({
  page,
  browser,
}) => {
  // On a hosted runner WebKit plays it many times slower than a laptop; there it runs in Chromium.
  test.skip(
    test.info().project.name === 'ipad' &&
      !!process.env['CI'] &&
      !process.env['LTW_TABLE_BASE_URL'],
    'too slow for WebKit on a hosted runner',
  );
  atLeast(300_000);
  const errors = await openBook(page);
  const link = await heroCode(page);
  expect(link).toContain('#hero-');
  const phone = await phoneAt(browser, link, { reducedMotion: 'reduce' });
  phone.on('pageerror', (error) => errors.push(error.message));
  await waitForLinkedPhone(phone);
  const tv = await tableOf(page);
  tv.on('pageerror', (error) => errors.push(error.message));
  const table = tv.locator('.tv');
  const notice = phone.locator('.hand-notice');

  const answer = await page.request.get('/packs/lighthouse/book.json');
  const written = ((await answer.json()) as { chapters: readonly Evening[] }).chapters;
  let optionsShown = 0;
  let fights = 0;
  let scenes = 0;
  const discoveries = new Set<string>();
  const titles: string[] = [];
  for (const evening of [1, 2, 4, 3, 5, 6, 7, 8, 9, 10, 11, 12]) {
    // From the page the last evening closed on, by the seal that leads on; then the gathering.
    const book = written.find((x) => x.number === evening);
    if (scenes) await press(page, `.closing [data-act="go"]:has-text("${book?.title ?? ''}")`);
    await tab(page, 'gather');
    await begin(page);
    await expect(sceneName(page)).toHaveText(book?.title ?? '');
    titles.push(await sceneName(page).innerText());
    await expect(table).toHaveAttribute('data-view', 'title');
    await expect(notice).toBeHidden();
    for (let scene = 0; scene < 3; scene += 1) {
      await sceneOn(page);
      const name = await sceneName(page).innerText();
      scenes += 1;
      if (scene === 0) {
        await seen(page, '.toTable').first().click();
        await expect(table).toHaveAttribute('data-view', 'scene');
        // A turn in a fight leads the phone back to its first page.
        await phone.locator('.p-tabs [data-page="skills"]').click();
        await phone.getByRole('button', { name: /^Внимательность/ }).click();
        await expect(
          page.locator('.toast').filter({ hasText: 'Внимательность' }).last(),
        ).toBeVisible();
        await phone.getByRole('button', { name: 'Закрыть результат' }).click();
      }
      for (const key of await findAll(page)) discoveries.add(key);
      if (await page.locator('.fights [data-act="g-war"]').count()) {
        await fightTwoRounds(page, tv);
        fights += 1;
        await toFirstPage(page);
        await expect(sceneName(page)).toHaveText(name);
      }
    }
    await sceneOn(page);
    await expect(sceneName(page)).toHaveText('Конец вечера');
    const options = (book?.consequences ?? []).map((x) => x.if);
    for (const [i, words] of options.entries()) {
      await mark(page, words);
      await summary(page);
      await expect(leafOf(tv)).toContainText(words);
      optionsShown += 1;
      if (i + 1 < options.length) await mark(page, words);
    }
    await end(page);
    await expect(leafOf(tv)).toHaveClass(/is-tonight/);
    await expect(notice).toBeVisible();
    // After the book's last evening the sheet says goodbye to the story, not till next time.
    await expect(notice).toContainText(/Вечер окончен|История рассказана/);
  }
  expect(new Set(titles).size).toBe(12);
  expect(scenes).toBe(36);
  expect(optionsShown).toBe(29);
  expect(discoveries.size).toBe(22);
  expect(fights).toBe(3);

  await page.locator('.closing [data-act="cast"][data-view*=\'"story"\']').click();
  await expect(leafOf(tv)).toHaveClass(/is-story/);
  for (const count of ['Вечеров за столом: 12', 'Сцен: 36', 'Боёв: 3', 'Бросков на столе: 12'])
    await expect(leafOf(tv)).toContainText(count);
  await expect(tv.locator('.slip.num')).toHaveCount(0, { timeout: 15_000 });
  await expect(tv.locator('.tv')).not.toContainText(/Сл\s?\d|сложност|хит/i);
  await tv.screenshot({
    path: test.info().outputPath('campaign-ending.jpg'),
    type: 'jpeg',
    quality: 85,
  });
  await tab(page, 'journal');
  await press(page, '[data-act="g-tab"][data-tab="finds"]');
  await expect(page.locator('.finds .tick[aria-pressed="true"]')).toHaveCount(22);
  await expect(page.locator('.leaf.l .tool')).toContainText('Найдено 22 из 22');
  await tab(page, 'contents');
  await expect(page.locator('.toc li.told')).toHaveCount(12);
  expect(errors).toEqual([]);
  await phone.context().close();
});

/** What the pack writes of its evenings: their names and the turns each of them may take. */
interface Evening {
  readonly number: number;
  readonly title: string;
  readonly consequences: readonly { readonly if: string }[];
}
/** Over the scene's pages to its last step, and by the way on that stands under it. */
async function sceneOn(page: Page): Promise<void> {
  await leafTo(page, '.st.k-end');
  await page.locator('.st.k-end .open').click();
  await playHere(page);
  await press(page, '.onward');
  await expect(sceneName(page)).toBeVisible();
}
async function toFirstPage(page: Page): Promise<void> {
  for (let i = 0; i < 8 && !(await sceneName(page).count()); i += 1)
    await press(page, '.turn.back');
}
/** Marks every find of the scene's steps, page after page, up to the scene's end. */
async function findAll(page: Page): Promise<string[]> {
  const keys: string[] = [];
  for (let leaf = 0; leaf < 8; leaf += 1) {
    const steps = page.locator('.spread > .leaf.l .st.k-clue .open');
    for (let i = 0; i < (await steps.count()); i += 1) {
      await steps.nth(i).click();
      const found = seen(page, '.leaf.r [data-act="g-found"]');
      // A letter to lay on the table is no find of the story.
      if (!(await found.count())) continue;
      if ((await found.innerText()) === 'Стол нашёл') await found.click();
      await expect(found).toHaveText('Находка записана. Снять');
      keys.push((await found.getAttribute('data-key')) ?? '');
    }
    if (await page.locator('.spread > .leaf.l .st.k-end').count()) break;
    await press(page, '.turn.next');
  }
  return keys;
}
/** The scene's fight: everyone's turn once, seen by the table, and its field put away. */
async function fightTwoRounds(page: Page, tv: Page): Promise<void> {
  await press(page, '.fights [data-act="g-war"]');
  await expect(tv.locator('.tv')).toHaveAttribute('data-view', 'fight');
  const turns = await page.locator('.bk .tents li').count();
  await expect(tv.locator('.tents li')).toHaveCount(turns);
  for (let turn = 0; turn < turns; turn += 1) await press(page, '[data-act="fight-next"]');
  await expect(page.locator('.leaf.l .tool')).toContainText('Раунд 2.');
  await press(page, '[data-act="fight-end-ask"]');
  await press(page, '[data-act="fight-end"]');
  await expect(page.locator('.leaf.l .tool')).toContainText('Раундов: 2');
  await press(page, '[data-act="fight-close"]');
}
