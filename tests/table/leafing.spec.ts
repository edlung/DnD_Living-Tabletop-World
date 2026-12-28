import { expect, test, type Page } from '@playwright/test';
import { leafTo, playHere, tableOf } from './evening-steps.ts';
import { begin, fight, openBook, press, seen, still, tab, tool } from './the-book.ts';

/**
 * The master leafs on, presses something, leafs back (the owner, 2026-12-28: «когда листаешь страницы
 * вперед и назад, взаимодействуешь с элементами интерфейса и снова листаешь … там что-то не так»). A page
 * that is opened begins at its top, one that is come back to lies as it was left, no press throws the
 * book to another page, and what was only leafed through was not played.
 */
const right = (page: Page) => page.locator('.spread > .leaf.r > .body');
const line = (page: Page): Promise<number> => right(page).evaluate((body) => body.scrollTop);
const readTo = (page: Page, top: number): Promise<number> =>
  right(page).evaluate((body, to) => {
    body.scrollTop = to;
    return body.scrollTop;
  }, top);
const pageOf = (page: Page) => page.locator('.spread > .leaf.l .story').getAttribute('data-k');
const openStep = (page: Page) => page.locator('.spread > .leaf.l .st.on');
/** On to the first page of the book's first scene. */
const toScene = async (page: Page) => {
  while (!(await page.locator('.scenehead', { hasText: 'Ваш стол на празднике' }).count()))
    await press(page, '.turn.next');
};

test('a page opens at its top and is come back to at the line and the step it was left at', async ({
  page,
}) => {
  const errors = await openBook(page);
  await begin(page);
  // The long page of the evening's opening, read to its middle.
  expect(await readTo(page, 150)).toBe(150);
  await toScene(page);
  expect(await line(page)).toBe(0);
  while (await page.locator('.turn.back:enabled').count()) await press(page, '.turn.back');
  expect(await line(page)).toBe(150);

  // A step chosen by hand, the last one of its page.
  await toScene(page);
  await press(page, '.turn.next');
  const last = page.locator('.spread > .leaf.l .st .open').last();
  await last.click();
  const words = await openStep(page).innerText();
  await press(page, '.turn.next');
  expect(await openStep(page).innerText()).not.toBe(words);
  await press(page, '.turn.back');
  expect(await openStep(page).innerText()).toBe(words);
  expect(errors).toEqual([]);
});

test('another face of the same list opens at its top', async ({ page }) => {
  await openBook(page);
  await tab(page, 'people');
  const faces = page.locator('.leaf.l [data-act="g-person"]');
  await faces.nth(0).click();
  expect(await readTo(page, 200)).toBeGreaterThan(50);
  await faces.nth(1).click();
  expect(await line(page)).toBe(0);
});

test('a mark made ahead does not throw the book back to a step that was passed over', async ({
  page,
}) => {
  await openBook(page);
  await begin(page);
  await toScene(page);
  // Two pages on, with nothing marked before.
  await press(page, '.turn.next');
  await press(page, '.turn.next');
  const here = await pageOf(page);
  const ticks = page.locator('.spread > .leaf.l .st:not(.maybe) .tick');
  await ticks.first().click();
  await still(page);
  if ((await pageOf(page)) !== here) {
    // It was the page's only step that waits: the book goes on, never back.
    expect(Number((await pageOf(page))?.split('-')[2])).toBeGreaterThan(
      Number(here?.split('-')[2]),
    );
    await press(page, '.turn.back');
  }
  await expect(ticks.first()).toHaveAttribute('aria-pressed', 'true');
  const step = await openStep(page).innerText();
  await page.reload();
  await expect(page.locator('.story')).toBeVisible();
  const now = Number((await pageOf(page))?.split('-')[2]);
  expect(now).toBeGreaterThanOrEqual(Number(here?.split('-')[2]));
  expect(step).not.toBe('');
});

test('a check half written waits on its page', async ({ page }) => {
  await openBook(page);
  await begin(page);
  await tab(page, 'contents');
  await press(page, '.tocs li:nth-child(3) button');
  await leafTo(page, '.st.k-roll .open');
  await seen(page, '.st.k-roll .open').first().click();
  const finn = page.locator('.leaf.r [data-act="g-who"][data-key="finn"]');
  await finn.click();
  await expect(finn).toHaveAttribute('aria-pressed', 'true');
  await press(page, '.turn.next');
  await press(page, '.turn.back');
  await expect(finn).toHaveAttribute('aria-pressed', 'true');
  // The words of another step were read meanwhile.
  await page.locator('.spread > .leaf.l .st:not(.k-roll) .open').first().click();
  await expect(finn).toHaveCount(0);
  await seen(page, '.st.k-roll .open').first().click();
  await expect(finn).toHaveAttribute('aria-pressed', 'true');
});

test('the tray of dice lies over any page and moves nothing under it', async ({ page }) => {
  await openBook(page);
  await begin(page);
  expect(await readTo(page, 100)).toBe(100);
  await tool(page, 'dice');
  await expect(page.locator('.bk-dice')).toBeVisible();
  expect(await line(page)).toBe(100);
  await press(page, '.bk-dice-off');
  expect(await line(page)).toBe(100);
  await tab(page, 'heroes');
  await tool(page, 'dice');
  await expect(page.locator('.bk-dice')).toBeVisible();
  await expect(page.locator('.bk')).toHaveClass(/at-heroes/);
  await press(page, '.bk-dice-off');
  // From a hero's page back to the scene in one press.
  await press(page, '.leaf.r .runlink');
  await expect(page.locator('.story')).toBeVisible();
});

test('every quick press turns its leaf, and a redraw does not cut one off', async ({ page }) => {
  await openBook(page);
  await begin(page);
  const turned = await page.evaluate(async () => {
    const wait = (ms: number) => new Promise((done) => window.setTimeout(done, ms));
    const at = () => document.querySelector<HTMLElement>('.leaf.l .story')?.dataset['k'];
    const airs = () => document.querySelectorAll('.turning').length;
    const seen: { page: string | undefined; airs: number }[] = [];
    for (let i = 0; i < 4; i += 1) {
      document.querySelector<HTMLElement>('.rfoot .turn.next')?.click();
      await wait(90);
      seen.push({ page: at(), airs: airs() });
    }
    // A word from a phone or a late letter draws the book again under the leaf.
    document.fonts.dispatchEvent(new Event('loadingdone'));
    return { seen, drawn: airs() };
  });
  expect(new Set(turned.seen.map((x) => x.page)).size).toBe(4);
  expect(turned.seen.map((x) => x.airs)).toEqual([1, 1, 1, 1]);
  expect(turned.drawn).toBe(1);
  await still(page);
  await expect(page.locator('.ribbon.is-over')).toHaveCount(0);
});

test('what was only leafed through is neither in the chronicle nor on the table', async ({
  page,
}) => {
  await openBook(page);
  await begin(page);
  await toScene(page);
  // The table is at the first scene's second page; the master looks what comes after it, twice.
  await press(page, '.onward');
  const here = await pageOf(page);
  const ahead = page.locator('.spread > .leaf.l .scenehead', { hasText: 'Три одинаковых звона' });
  while (!(await ahead.count())) await press(page, '.turn.next');
  await press(page, '.leaf.r [data-act="g-ribbon"]');
  expect(await pageOf(page)).toBe(here);
  while (!(await ahead.count())) await press(page, '.turn.next');

  await tab(page, 'journal');
  const chronicle = page.locator('.annals');
  await expect(chronicle).toContainText('Ваш стол на празднике');
  await expect(chronicle).not.toContainText('Три одинаковых звона');
  await press(page, '.leaf.r [data-act="evening-end"]');
  const leaf = (await tableOf(page)).locator('.t-leaf');
  await expect(leaf).toContainText('Ваш стол на празднике');
  await expect(leaf).not.toContainText('Три одинаковых звона');
});

test('a scene that lay open long enough was played, though nothing was pressed', async ({
  page,
}) => {
  await page.clock.install();
  await openBook(page);
  await begin(page);
  await toScene(page);
  await page.clock.fastForward('02:00');
  await press(page, '.turn.next');
  const kept = () =>
    page.evaluate(() => localStorage.getItem('ltw-table:journal:lighthouse') ?? '');
  expect(await kept()).not.toContain('Ваш стол на празднике');
  await page.clock.fastForward('03:10');
  await expect.poll(kept).toContain('Ваш стол на празднике');
});

test('the scene lies at its step whichever bookmark the book was opened at', async ({ page }) => {
  await openBook(page);
  await begin(page);
  await toScene(page);
  // Past the scene's first page.
  while (await page.locator('.spread > .leaf.l .scenehead').count()) await press(page, '.onward');
  await press(page, '.onward');
  const here = await pageOf(page);
  const step = await openStep(page).getAttribute('data-k');
  await tab(page, 'heroes');
  await page.reload();
  await expect(page.locator('.bk')).toHaveClass(/at-heroes/);
  await tab(page, 'story');
  expect(await pageOf(page)).toBe(here);
  await expect(openStep(page)).toHaveAttribute('data-k', step ?? '');
  // The evening is closed, and the next time goes on from there.
  await tab(page, 'journal');
  await press(page, '.leaf.r [data-act="evening-end"]');
  await page.evaluate(() => {
    sessionStorage.clear();
  });
  await page.reload();
  await press(page, '.leaf.r [data-act="g-begin"]');
  expect(await pageOf(page)).toBe(here);
  await expect(openStep(page)).toHaveAttribute('data-k', step ?? '');
});

test('words read aloud that open with a quote keep it beside the painted letter', async ({
  page,
}) => {
  await openBook(page);
  await tab(page, 'contents');
  await press(page, '.toc [data-act="g-evening"][data-n="2"]');
  await press(page, '.tocs li:first-child button');
  await expect(page.locator('.leaf.l .drop b')).toHaveText('«Ч');
});

test('a check nobody has finished waits under its seal through leafing', async ({ page }) => {
  await openBook(page);
  await begin(page);
  await toScene(page);
  await tool(page, 'check');
  await press(page, '.leaf.r [data-act="g-who"][data-key="finn"]');
  await press(page, '.leaf.r [data-act="g-who"][data-key="tess"]');
  await press(page, '.leaf.r [data-act="g-ask"]');
  const finn = page.locator('.leaf.r [data-told="finn"]');
  await finn.fill('17');
  await press(page, '.turn.next');
  await press(page, '.turn.back');
  await tool(page, 'check');
  await expect(page.locator('.leaf.r .rolls')).toContainText('17');
  await expect(page.locator('.leaf.r [data-told="tess"]')).toBeVisible();
  // Once everybody threw, the seal asks for another one.
  await page.locator('.leaf.r [data-told="tess"]').fill('4');
  await page.locator('.leaf.r [data-told="tess"]').press('Enter');
  await expect(page.locator('.leaf.r .fate')).toBeVisible();
  await press(page, '.leaf.r .runlink');
  await tool(page, 'check');
  await expect(page.locator('.leaf.r .who4')).toBeVisible();
});

test('a field put away leaves the scene at the step the fight broke off', async ({ page }) => {
  await openBook(page);
  await begin(page);
  await toScene(page);
  await press(page, '.turn.next');
  await page.locator('.spread > .leaf.l .st .open').last().click();
  const step = await openStep(page).getAttribute('data-k');
  await fight(page);
  await press(page, '[data-act="fight-end-ask"]');
  await press(page, '[data-act="fight-end"]');
  await press(page, '[data-act="fight-close"]');
  await expect(openStep(page)).toHaveAttribute('data-k', step ?? '');
});

test('the game stays at its step while the master looks ahead, and comes where he brings it', async ({
  page,
}) => {
  await openBook(page);
  await begin(page);
  await toScene(page);
  await playHere(page);
  await press(page, '.onward');
  const game = page.locator('.spread > .leaf.l .st.here');
  const step = await game.first().getAttribute('data-k');
  await press(page, '.turn.next');
  await press(page, '.turn.next');
  await expect(game).toHaveCount(0);
  await expect(page.locator('.leaf.l .where')).toContainText(/Сцена 1 из 3.*стр\. \d из \d/);
  // Enter leads back to the game, it does not play what was only looked at.
  await page.keyboard.press('Enter');
  await still(page);
  await expect(game.first()).toHaveAttribute('data-k', step ?? '');
  await press(page, '.turn.next');
  const there = await pageOf(page);
  await press(page, '[data-act="g-play"]');
  await expect(game).not.toHaveCount(0);
  await page.reload();
  await expect(game).not.toHaveCount(0);
  expect(await pageOf(page)).toBe(there);
});

test('before an evening the book is read: nothing is marked, and the page is remembered', async ({
  page,
}) => {
  await openBook(page);
  await tab(page, 'story');
  for (let i = 0; i < 5; i += 1) await press(page, '.onward');
  await expect(page.locator('.st.told')).toHaveCount(0);
  const read = await pageOf(page);
  await page.reload();
  await expect(page.locator('.story')).toBeVisible();
  expect(await pageOf(page)).toBe(read);
  await tab(page, 'gather');
  await begin(page);
  await expect(page.locator('.st.told')).toHaveCount(0);
  await expect(page.locator('.spread > .leaf.l .st.here .num')).toHaveText('1');
});

test('the great press of a card is in view on a tablet, whatever the card holds', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1024, height: 768 });
  await openBook(page);
  await begin(page);
  for (const [name, act] of [
    ['check', 'g-ask'],
    ['give', 'cast'],
  ] as const) {
    await tool(page, name);
    await expect(page.locator(`.leaf.r > .act [data-act="${act}"]`)).toBeInViewport({ ratio: 1 });
  }
  // What is played keeps the size it was read at.
  const size = (sel: string) =>
    page
      .locator(sel)
      .first()
      .evaluate((node) => getComputedStyle(node).fontSize);
  await press(page, '.leaf.r .runlink');
  const before = await size('.spread > .leaf.l .st .open');
  while (!(await page.locator('.spread > .leaf.l .st.told').count())) await press(page, '.onward');
  expect(await size('.spread > .leaf.l .st.told .open')).toBe(before);
});
