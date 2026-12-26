import { expect, test, type Page } from '@playwright/test';

import { keptTable, leafTo, tableOf, toPage } from './evening-steps.ts';
import { importedBook, packFile, putOnShelf } from './imported-book.ts';
import { waitForLinkedPhone } from './linked-phone.ts';
import { heroCode, openBook, phoneAt, press, seen, still } from './the-book.ts';

/**
 * «Провал — на карточке проверки»: a step that sends the master there finds the book's own words on
 * its card, the failure first, before the throw and after it; the table and the phones hear none of it.
 */
test.use({ contextOptions: { reducedMotion: 'reduce' } });

const card = (page: Page) => seen(page, '.leaf.r .card');

/** Opens the step of the scene that says these words. */
async function openStep(page: Page, words: string): Promise<void> {
  const row = page.locator('.spread > .leaf.l .st.k-roll').filter({ hasText: words });
  for (let i = 0; i < 6 && !(await row.count()); i += 1) await press(page, '.turn.next');
  await row.first().locator('.open').click();
  await still(page);
}

/** A number said aloud stands for the throw. */
async function told(page: Page, sum: number): Promise<void> {
  const field = seen(page, '.leaf.r input[data-told]').first();
  await field.fill(String(sum));
  await field.press('Enter');
  await expect(page.locator('.leaf.r .fate')).toBeVisible();
}

test('the failure a step promises is on its card before the throw and after it', async ({
  page,
  browser,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await putOnShelf(page, packFile('ravenford'));
  const errors = await openBook(page, 'ravenford');
  const tv = await tableOf(page, 'ravenford');
  const phone = await phoneAt(browser, await heroCode(page), { reducedMotion: 'reduce' });
  await waitForLinkedPhone(phone);
  await toPage(page, 1, 2);
  await openStep(page, 'строку о караване переписали');

  const failure = /видно только, что бумага потёрта/;
  const words = card(page).locator('.check-words');
  await expect(words.locator('h3')).toHaveText('Карточка проверки');
  await expect(words.locator('div').first()).toHaveClass('lost');
  await expect(words.locator('.lost')).toHaveText(failure);
  await expect(words.locator('.lost b').first()).toHaveText('Провал');
  for (const [width, height] of [
    [1440, 900],
    [1024, 768],
  ] as const) {
    await page.setViewportSize({ width, height });
    await still(page);
    await expect(words.locator('.lost')).toBeInViewport({ ratio: 1 });
  }

  await card(page).locator('[data-act="g-who"]').first().click();
  await press(page, '.leaf.r [data-act="g-ask"]');
  await expect(tv.locator('.tv-words .slip h2')).toHaveText('Анализ');
  await expect(words.locator('.lost')).toHaveText(failure);

  // It did not come off: the failure stands under the word, once.
  await told(page, 2);
  await expect(card(page).locator('.fate')).toHaveText('Неудача');
  await expect(card(page).locator('.fate + .check-words')).toHaveText(/^Видно только, что бумага/);
  expect((await card(page).innerText()).match(/бумага потёрта/g)).toHaveLength(1);

  // The number was heard wrong: it came off, and the failure is out of the way.
  await press(page, '.leaf.r [data-act="g-throw-again"]');
  await told(page, 25);
  await expect(card(page).locator('.fate')).toHaveText('Успех');
  await expect(card(page).locator('.fate + .check-words')).toHaveCount(0);
  await expect(words.locator('.lost')).toHaveText(failure);

  for (const screen of [tv, phone])
    await expect(screen.locator('body')).not.toContainText('потёрта');
  expect(errors).toEqual([]);
  await phone.context().close();
});

test('on a phone the master reads the failure without a scroll', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await putOnShelf(page, packFile('ravenford'));
  await openBook(page, 'ravenford');
  await toPage(page, 1, 2);
  await leafTo(page, '.st.k-roll');
  await seen(page, '.st.k-roll .open').first().click();
  await still(page);
  await expect(card(page).locator('.check-words .lost')).toBeInViewport({ ratio: 1 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
});

test('one line for several checks: each step shows its own part', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await putOnShelf(page, packFile('broken-wheel'));
  await openBook(page, 'broken-wheel');
  await toPage(page, 1, 2);
  await openStep(page, 'кровь остановлена');
  const words = card(page).locator('.check-words');
  await expect(words.locator('> .lost')).toHaveText(/она слабеет/);

  // The seal is another check: the wounded rider's failure is not its own, and what the scene does
  // next is said in its place.
  await openStep(page, 'Узнать печать');
  await expect(words).toBeVisible();
  await expect(words.locator('> .lost')).toHaveCount(0);
  await expect(card(page).locator('.hush')).toContainText('Если не вышло.');
  await expect(card(page).locator('.hush')).toBeInViewport();
  const more = words.locator('details');
  await expect(more).not.toHaveAttribute('open', '');
  await more.locator('summary').click();
  await expect(more).toContainText('она слабеет');
});

test('a step no skill is named for, and the search, lead to the card’s words', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await openBook(page);
  await toPage(page, 11, 1);
  await openStep(page, 'Рискованный монтаж');
  await expect(card(page).locator('[data-act="g-ask"]')).toHaveCount(0);
  await expect(card(page).locator('.check-words .lost')).toHaveText(/страховочный тормоз/);

  // A step that sends nowhere is not said over again.
  await toPage(page, 2, 1);
  await openStep(page, 'Бросков нет');
  await expect(card(page)).toBeVisible();
  await expect(card(page).locator('.check-words')).toHaveCount(0);

  await page.keyboard.press('/');
  await page.getByRole('searchbox').fill('страховочный тормоз');
  await page.locator('.find-hit').first().click();
  await still(page);
  await expect(page.locator('.st.on')).toContainText('Рискованный монтаж');
  await expect(card(page).locator('.check-words .lost')).toHaveText(/страховочный тормоз/);
});

/** The longest names of the library, on whoever plays; the first check says two difficulties. */
const NAMES = ['Василиса', 'Григорий', 'Роксана', 'Пелагея', 'Иероним', 'Казимир', 'Аркадий'];
type Named = { key: string; name: string };
type Book = {
  heroes: Named[];
  roster?: Named[];
  chapters: { pages: { steps: { kind: string; text: string }[]; check: object }[] }[];
};
function longNames(raw: Record<string, unknown>): Record<string, unknown> {
  const { heroes, roster = [], chapters } = structuredClone(raw) as Book;
  const keys = [...new Set([...roster, ...heroes].map((hero) => hero.key))];
  for (const hero of [...heroes, ...roster])
    hero.name = NAMES[keys.indexOf(hero.key) % NAMES.length] ?? hero.name;
  const scene = chapters[0]?.pages[0];
  const step = scene?.steps.find((x) => x.kind === 'roll');
  if (!scene || !step) throw new Error('the book has no check in its first scene');
  step.text = 'Сила (Атлетика) Сл 10; Сл 15, если опоздали.';
  const check = { kind: 'skill', skill: 'athletics' };
  const options = [10, 15].map((dc) => ({ check, dc }));
  scene.check = { line: step.text, roll: 'asked', options };
  return { heroes, roster, chapters };
}

for (const size of [5, 6])
  test(`${String(size)} heroes with long names stand apart, and one difficulty is chosen`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    const id = `test-long-names-${String(size)}`;
    await keptTable(page, { [`party:${id}`]: size });
    await putOnShelf(page, await importedBook(id, longNames));
    await openBook(page, id);
    await toPage(page, 1, 1);
    await leafTo(page, '.st.k-roll');
    await seen(page, '.st.k-roll .open').first().click();
    await still(page);
    const names = card(page).locator('.who4 b');
    await expect(names).toHaveCount(size);

    // One skill at two difficulties: one way is ringed, and the page says its number.
    const ways = card(page).locator('[data-act="g-way"]');
    await expect(ways).toHaveText([/Сл\s10$/, /Сл\s15$/]);
    const ringed = card(page).locator('[data-act="g-way"][aria-pressed="true"]');
    await expect(ringed).toHaveText([/Сл\s10$/]);
    await ways.nth(1).click();
    await expect(ringed).toHaveText([/Сл\s15$/]);
    await expect(card(page).locator('.tool')).toContainText('Сложность 15');

    for (const [width, height] of [
      [1440, 900],
      [1024, 768],
      [912, 1368],
      [768, 1024],
      [390, 844],
      [360, 740],
      [320, 640],
    ] as const) {
      await page.setViewportSize({ width, height });
      await still(page);
      const least = await names.evaluateAll((all) => {
        const boxes = all.map((name) => {
          const words = document.createRange();
          words.selectNodeContents(name);
          return words.getBoundingClientRect();
        });
        const page = all[0]?.closest('.who4')?.getBoundingClientRect();
        const apart = boxes.flatMap((a, i) =>
          boxes
            .slice(i + 1)
            .flatMap((b) =>
              Math.abs(a.top - b.top) < 6 ? [Math.max(b.left - a.right, a.left - b.right)] : [],
            ),
        );
        const inside = boxes.flatMap((x) =>
          page ? [x.left - page.left, page.right - x.right] : [],
        );
        return { apart: Math.min(...apart), inside: Math.min(...inside) };
      });
      expect(least.apart, `${String(width)} px: between two names`).toBeGreaterThanOrEqual(4);
      expect(least.inside, `${String(width)} px: to the page's edge`).toBeGreaterThanOrEqual(-1);
    }
  });
