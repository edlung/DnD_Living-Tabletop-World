import { expect, test, type Page } from '@playwright/test';

import { FACES } from '../../apps/table/src/grimoire/looks/faces.ts';
import { SKILLS } from '../../apps/table/src/words.ts';
import { leafTo, toPage } from './evening-steps.ts';
import { openBook } from './the-book.ts';

/**
 * The whole book (docs/GRIMOIRE_PLAN.md, work order GRIMOIRE_5): the land, what people say, what was
 * found, a hero's path, the sheets of paper — and the evening as two newcomers led it: a search that
 * opens what it found, a check of the table's own, an evening stopped half-way.
 */
const seen = (page: Page, selector: string) => page.locator(selector).filter({ visible: true });
const press = async (page: Page, selector: string): Promise<void> => {
  await seen(page, selector).first().click();
  await expect(page.locator('.turning')).toHaveCount(0);
};
const tab = (page: Page, name: string) => press(page, `.tabs [data-tab="${name}"]`);
const open = async (page: Page): Promise<string[]> => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto('/#dm-lighthouse');
  await expect(page.getByRole('heading', { name: 'Сбор' })).toBeVisible();
  return errors;
};
const find = async (page: Page, words: string, name: string): Promise<void> => {
  await page.keyboard.press('/');
  await page.getByRole('searchbox').fill(words);
  await page.locator('.find-hit', { hasText: name }).first().click();
  await expect(page.locator('.turning')).toHaveCount(0);
};

test('the land: a map with its key, a place, a rumour by chance, someone met on the way', async ({
  page,
}) => {
  const errors = await open(page);
  await tab(page, 'world');
  await expect(page.locator('.pin')).toHaveCount(await page.locator('.keyed + .keys li').count());
  await press(page, '.pin >> nth=1');
  const name = await page.locator('.keys li').nth(1).locator('span').innerText();
  await expect(page.locator('.leaf.r h2')).toHaveText(name);
  await expect(seen(page, '.toTable')).toHaveCount(1);

  await press(page, '[data-act="g-near"][data-what="rumours"]');
  await press(page, '[data-act="g-rumour"]');
  const first = await page.locator('.rumour p').innerText();
  await expect(page.locator('.leaf.r .hush')).toContainText(/Правда|Ложь|Отчасти/);
  await press(page, '[data-act="g-rumour-told"]');
  await expect(page.locator('.leaf.r .tool')).toContainText('рассказано 1 из');
  // The next one is another, and the told one is remembered after a reload.
  await press(page, '[data-act="g-rumour"]');
  await expect(page.locator('.rumour p')).not.toHaveText(first);
  await page.reload();
  await tab(page, 'people');
  await press(page, '[data-act="g-passer"]');
  await expect(page.locator('.leaf.r .tool p').first()).toHaveText('Встречный');
  expect(errors).toEqual([]);
});

test('the search opens what it found: a place, a find, the words of a scene', async ({ page }) => {
  const errors = await open(page);
  await find(page, 'Зеркальный Базар', 'Место');
  await expect(page.locator('.leaf.r h2')).toHaveText('Зеркальный Базар');
  await expect(seen(page, '.tabs .on')).toHaveText('Мир');

  await find(page, 'Квитанция праздника', 'Улика');
  await expect(page.locator('.leaf.r h2')).toHaveText('Квитанция праздника');
  await press(page, '[data-k="seal-got"]');
  await expect(page.locator('.leaf.l .tool')).toContainText('Найдено 1 из');
  await tab(page, 'journal');
  await expect(page.locator('.leaf.r')).toContainText('Находки: 1 из');
  expect(errors).toEqual([]);
});

test('an evening stopped half-way goes on where it stopped; the table gets its leaf', async ({
  page,
  context,
}) => {
  const errors = await open(page);
  const tv = await context.newPage();
  await tv.goto('/#tv-lighthouse');
  await press(page, '[data-act="g-begin"]');
  for (let i = 0; i < 12; i += 1) {
    if (await page.getByRole('heading', { name: 'Ваш стол на празднике' }).count()) break;
    await press(page, '.onward');
  }
  await expect(page.locator('.scenehead')).toHaveText('Ваш стол на празднике');

  // A check the table asked for by itself tells what to say, and leaves the step where it was.
  const step = await page.locator('.st.on').getAttribute('data-k');
  await press(page, '[data-act="g-tool"][data-tool="check"]');
  await press(page, '[data-act="g-who"]');
  await press(page, '[data-act="g-ask"]');
  await press(page, '[data-act="g-roll-for"]');
  await expect(page.locator('.fate')).toBeVisible({ timeout: 20_000 });
  await press(page, '[data-act="g-ask-done"]');
  await expect(page.locator('.st.on')).toHaveAttribute('data-k', step ?? '');

  // «Закончить вечер» away from the evening's last page.
  await tab(page, 'journal');
  await press(page, '[data-act="evening-end"]');
  await expect(page.getByRole('heading', { name: 'Вечер закончен' })).toBeVisible();
  await expect(tv.locator('.t-leaf')).toContainText('сегодня за столом');
  await expect(seen(page, '[data-act="g-begin"]').first()).toContainText('Ваш стол на празднике');
  await page.reload();
  await press(page, '[data-act="g-begin"]');
  await expect(page.locator('.scenehead')).toHaveText('Ваш стол на празднике');
  expect(errors).toEqual([]);
});

test('how an evening turned out is written down and lies on its last page', async ({ page }) => {
  const errors = await open(page);
  await press(page, '[data-act="g-begin"]');
  await tab(page, 'contents');
  await press(page, '.tocs li:last-child button');
  for (let i = 0; i < 4 && !(await page.locator('.st.k-turn').count()); i += 1)
    await press(page, '.turn.next');
  await page.locator('.st.k-turn .open').first().click();
  await press(page, '[data-act="outcome"]');
  await expect(page.locator('.leaf.r .how').first()).toContainText('вышло иначе');
  await tab(page, 'journal');
  await expect(page.locator('.annals')).toContainText('Чем кончилось');
  expect(errors).toEqual([]);
});

test('a hero’s path: written on the phone, read in the book, and back', async ({
  page,
  browser,
}) => {
  const errors = await open(page);
  await tab(page, 'heroes');
  const link = (await page.locator('.qr-open svg.qr').getAttribute('data-link')) ?? '';
  const phones = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const phone = await phones.newPage();
  await phone.goto(`/${link.slice(link.indexOf('#'))}`);
  await expect(phone.locator('.player')).toHaveAttribute('data-link', 'ok', { timeout: 30_000 });
  await phone.locator('.p-tabs [data-page="diary"]').click();
  await phone.locator('.growth [data-g="deed"]').first().click();
  await phone
    .getByRole('textbox', { name: 'Какой поступок сыграли?' })
    .fill('Отдал последний фонарь ребёнку.');
  await phone.getByRole('button', { name: 'Открыть путь' }).click();

  await press(page, '[data-act="growth"][data-g="open"]');
  await expect(page.locator('.leaf.l .growth-memo').first()).toContainText('последний фонарь', {
    timeout: 15_000,
  });
  await expect(page.locator('.leaf.l .growth-steps .is-done')).toHaveCount(1);
  // The choice made in the book comes to the phone.
  await press(page, '.leaf.l [data-g="choose"]');
  await expect(phone.locator('.growth .growth-steps .is-done')).toHaveCount(2, { timeout: 15_000 });
  expect(errors).toEqual([]);
  await phones.close();
});

test('the sheets of paper wear the book’s letters', async ({ page }) => {
  await page.goto('/#print-lighthouse');
  await expect(page.locator('.hero-sheet')).toHaveCount(4);
  await expect(page.locator('.path-sheet').first()).toBeVisible();
  const face = await page
    .locator('.hero-sheet h2')
    .first()
    .evaluate((x) => getComputedStyle(x).fontFamily);
  expect(face).not.toContain('serif, serif');
  await page.getByRole('checkbox', { name: /Раздатки/ }).check();
  await expect(page.locator('.handout-page').first()).toBeVisible();
  await page.getByRole('link', { name: 'К книге' }).click();
  await expect(page.locator('.bk')).toBeVisible();
});

test('in a fight the page names whom it tells of, and a hero without a phone casts', async ({
  page,
}) => {
  const errors = await open(page);
  await tab(page, 'story');
  await press(page, '[data-act="g-tool"][data-tool="fight"]');
  await press(page, '[data-act="g-war"]');
  const foe = page.locator('.tents .side-hostile button').first();
  await foe.click();
  // Its short name, as the row of the turns has it, whoever's turn it is.
  await expect(page.locator('.leaf.l h2')).toContainText(await foe.locator('b').innerText());

  await page.locator('.tents button[aria-label^="Мика"]').click();
  await press(page, '[data-act="fight-cast"]');
  await foe.click();
  await press(page, '[data-act="fight-area-saves"]');
  await expect(page.locator('.area-pick small').first()).toContainText(/спасся/);
  await press(page, '[data-act="fight-area-step"][data-step="how"]');
  // The keyboard types the damage as well as the page's own keys.
  for (const key of ['Backspace', 'Backspace', 'Backspace', '9']) await page.keyboard.press(key);
  await expect(page.locator('.keypad-value')).toHaveText('9');
  await page.keyboard.press('Enter');
  await expect(page.locator('.keypad')).toHaveCount(0);
  expect(errors).toEqual([]);
});

test('the name of any skill stands whole at the head of a check, in the letters of every book', async ({
  page,
}) => {
  const faces = Object.entries(FACES);
  const names = Object.values(SKILLS).map((skill) => skill.name);
  // A phone's one page, then the two narrowest spreads; the book is opened anew for each.
  for (const width of [320, 375, 390, 701, 768]) {
    await page.setViewportSize({ width, height: 844 });
    const errors = await openBook(page);
    await toPage(page, 1, 2);
    await leafTo(page, '.st.k-roll');
    await press(page, '.st.k-roll .open');
    const heading = page.locator('.spread > .leaf.r .tool h2');
    await expect(heading).toBeVisible();
    const cut = await heading.evaluate(
      async (head, { faces, names }) => {
        const root = document.documentElement;
        const body = head.closest('.body');
        const out: string[] = [];
        for (const [face, font] of faces) {
          root.dataset['face'] = face;
          root.style.setProperty('--got', font);
          await document.fonts.load(`20px ${font}`, 'Проницательность');
          for (const name of names) {
            head.textContent = name;
            const sideways = (body?.scrollWidth ?? 0) - (body?.clientWidth ?? 0);
            if (head.scrollWidth > head.clientWidth || sideways > 0) out.push(`${face}: ${name}`);
          }
        }
        return out;
      },
      { faces, names },
    );
    expect(cut, `${String(width)} px wide`).toEqual([]);
    expect(errors).toEqual([]);
    await page.goto('about:blank');
  }
});
