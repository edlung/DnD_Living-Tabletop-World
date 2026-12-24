import { fileURLToPath } from 'node:url';

import { expect, test, type BrowserContext, type Locator, type Page } from '@playwright/test';

import { calm, figure, named, next, phoneHp, slip, turns, tvWindow } from './fight-hand.ts';
import { fight, openBook, press, seen, tab, tool } from './the-book.ts';

/**
 * The playtest of 2026-12-09, findings 18, 21, 24 and 26: the TV read from the sofa (a letter in
 * upright type, page by page; short names in a fight), a hero's code across the whole screen, the
 * sheet that asks before another hero is chosen and names its tools, and the page that is deaf for a
 * moment after a throw was closed.
 */
test.use(calm);

const crown = fileURLToPath(
  new URL('../../apps/table/packs-out/marrow-crown.ltwbook', import.meta.url),
);
/** Letters are read against what lies under them: the contrast of a control's own colours. */
const contrast = (control: Locator): Promise<number> =>
  control.evaluate((el) => {
    const rgb = (color: string) => (/[\d.]+/g[Symbol.match](color) ?? []).map(Number);
    const light = (color: string) => {
      const [r = 0, g = 0, b = 0] = rgb(color).map((x) => {
        const c = x / 255;
        return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
      });
      return 0.2126 * r + 0.7152 * g + 0.0722 * b;
    };
    let under: Element | null = el;
    while (under && (rgb(getComputedStyle(under).backgroundColor)[3] ?? 1) < 1)
      under = under.parentElement;
    const [a, b] = [
      light(getComputedStyle(el).color),
      light(under ? getComputedStyle(under).backgroundColor : 'rgb(255, 255, 255)'),
    ];
    return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
  });

/** A long letter of a book from a file laid on the table: the seal that lays it, and the TV. */
async function longLetter(page: Page, context: BrowserContext) {
  await page.goto('/#start-drawer');
  await page.locator('input[data-x="add"]').setInputFiles(crown);
  await expect(page.locator('.drawer-parts')).toContainText('стоит на полке');
  const errors = await openBook(page, 'marrow-crown');
  const tv = await tvWindow(context, 'marrow-crown');
  await tv.setViewportSize({ width: 1280, height: 720 });
  await tab(page, 'story');
  await tool(page, 'give');
  await page.locator('details[data-k="give-others"] summary').click();
  await seen(page, '[data-act="g-gift"]:has-text("Лист глубины и запаса")').first().click();
  await expect(page.locator('.leaf.r .note h3')).toHaveText('Лист глубины и запаса');
  const lay = seen(page, '.leaf.r .do1 [data-act="cast"]');
  await lay.click();
  await expect(page.locator('.toasts')).toContainText('страница 1 из');
  const paper = tv.locator('.t-letter');
  await expect(paper.locator('.t-letter-page')).toHaveText(/^1 \/ \d$/);
  const type = await paper.locator('.t-letter-text p').evaluateAll((all) =>
    all.map((el) => {
      const style = getComputedStyle(el);
      return { size: parseFloat(style.fontSize), italic: style.fontStyle };
    }),
  );
  expect(type.length).toBeGreaterThan(0);
  return { errors, lay, paper, type };
}

test('a long letter on the TV is set in type of 4 % of its height', async ({ page, context }) => {
  const { type } = await longLetter(page, context);
  for (const { size } of type) expect(size).toBeGreaterThanOrEqual(0.04 * 720 - 0.5);
});

test('a long letter goes to the TV page by page, in upright type, whole', async ({
  page,
  context,
}) => {
  const { errors, lay, paper, type } = await longLetter(page, context);
  for (const { italic } of type) expect(italic).toBe('normal');
  // Nothing of the page is cut by the paper's edge.
  expect(
    await paper.evaluate((el) => el.scrollHeight <= el.clientHeight + 1),
    'the page fits its paper',
  ).toBe(true);
  const first = await paper.locator('.t-letter-text').innerText();

  await lay.click();
  await expect(page.locator('.toasts')).toContainText('страница 2 из');
  await expect(paper.locator('.t-letter-page')).toHaveText(/^2 \/ \d$/);
  expect(await paper.locator('.t-letter-text').innerText()).not.toBe(first);
  expect(errors).toEqual([]);
});

test('a fight on the TV names its figures shortly, and no name is cut', async ({
  page,
  context,
}) => {
  await openBook(page);
  const tv = await tvWindow(context);
  await tv.setViewportSize({ width: 1280, height: 720 });
  await fight(page);
  const names = tv.locator('.tv-words .tents li b');
  await expect(names).toHaveCount(await turns(page).count());
  for (const name of await names.allInnerTexts()) expect(name.trim()).not.toMatch(/\s\D/);
  const size = await names.first().evaluate((el) => parseFloat(getComputedStyle(el).fontSize));
  expect(size).toBeGreaterThanOrEqual(0.022 * 720);
  expect(
    await names.evaluateAll((all) => all.every((el) => el.scrollWidth <= el.clientWidth + 1)),
  ).toBe(true);
});

test('the hero’s code opens large from the hero’s page and from the gathering', async ({
  page,
}) => {
  await openBook(page);
  for (const [at, opener] of [
    ['gather', '.gather-phones [data-act="qr-big"]'],
    ['heroes', '.hero-page [data-act="qr-big"]'],
  ] as const) {
    if (at === 'heroes') await tab(page, at);
    const code = seen(page, opener).first();
    const link = await code.locator('svg.qr').getAttribute('data-link');
    await code.click();
    const overlay = page.locator('.qr-overlay');
    const big = overlay.locator('svg.qr');
    await expect(big).toBeVisible();
    await expect(big).toHaveAttribute('data-link', link ?? '');
    // Read by a camera from across the table.
    expect((await big.boundingBox())?.width).toBeGreaterThan(280);
    const close = overlay.getByRole('button', { name: 'Закрыть' });
    expect(await contrast(close)).toBeGreaterThan(4.5);
    await close.click();
    await expect(overlay).toHaveCount(0);
  }
});

test('the sheet asks before another hero, names its tools and dims attacks at 0', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/#player-lighthouse');
  await page.locator('.choose a').first().click();
  const sheet = page.locator('.player');
  await expect(sheet.locator('.hp-now')).toBeVisible();
  const address = page.url();
  const diary = () => sheet.locator('.p-tabs [data-page="diary"]').click();
  await diary();
  await expect(sheet.locator('[data-p="sound"]')).toHaveText('Звук');

  await sheet.getByRole('button', { name: 'Другой герой' }).click();
  const ask = page.getByRole('dialog', { name: 'Сменить героя?' });
  await expect(ask).toContainText('останется на телефоне');
  await ask.getByRole('button', { name: 'Остаться' }).click();
  await expect(ask).toHaveCount(0);
  expect(page.url()).toBe(address);

  // At 0 hit points the attacks are dimmed and say why.
  await phoneHp(page, 'damage', Number(await sheet.locator('.hp-now').innerText()));
  await expect(sheet.locator('.hp-now')).toHaveText('0');
  await sheet.locator('.p-tabs [data-page="deeds"]').click();
  await expect(sheet.locator('.attacks-down')).toBeVisible();
  const blow = sheet.locator('.attacks .weapon').first();
  const dim = await blow.evaluate((el) =>
    [el, el.querySelector('.roll-pill') ?? el].map((x) => Number(getComputedStyle(x).opacity)),
  );
  expect(Math.min(...dim)).toBeLessThan(0.7);

  await diary();
  await sheet.getByRole('button', { name: 'Другой герой' }).click();
  await ask.getByRole('link', { name: 'Сменить героя' }).click();
  await expect(page).toHaveURL(/#player-lighthouse$/);
});

test('a closed throw leaves the page deaf a moment, by candlelight as well', async ({ page }) => {
  await openBook(page);
  await tab(page, 'table');
  await press(page, '[data-act="night"]');
  await expect(page.locator('.dm')).toHaveAttribute('data-night', 'on');
  await fight(page);

  // A press right after the throw was closed does not reach what lay under it, here the seal that
  // passes the turn: both come within the same moment, as a double tap does.
  const acting = page.locator('.bk .tents li.now');
  const turn = (await acting.getAttribute('data-k')) ?? '';
  await figure(page, 'hostile').click();
  await slip(page).locator('.save-btn').first().click();
  await expect(page.locator('.end-throw')).toBeVisible();
  await page.evaluate(() => {
    const seals = [...document.querySelectorAll('[data-act="fight-next"]')];
    const at = seals.map((x) => x.getBoundingClientRect()).find((box) => box.width > 0);
    if (!at) throw new Error('no seal of the next turn');
    document.querySelector<HTMLElement>('.end-throw')?.click();
    const under = document.elementFromPoint(at.x + at.width / 2, at.y + at.height / 2);
    under?.closest('button')?.click();
  });
  await expect(page.locator('.throw')).toHaveCount(0);
  await expect(acting).toHaveAttribute('data-k', turn);
  // …and it hears again when the moment is over.
  await next(page);

  // By candlelight the slip's choices are read as well as by day.
  await named(page, 'Финн').click();
  await slip(page).locator('[data-act="fight-conditions"]').first().click();
  expect(await contrast(slip(page).locator('.cond-pick b').first())).toBeGreaterThan(4.5);
});
