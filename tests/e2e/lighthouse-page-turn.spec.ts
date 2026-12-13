import { expect, test, type Locator, type Page } from '@playwright/test';
import sharp from 'sharp';

import { chooseBookPage } from './support/lighthouse-reading.ts';
import { makeLighthouseTable } from './support/lighthouse.ts';
import { SIGN_IN_CAMPAIGNS, SIGN_IN_ORIGIN } from './support/sign-in.ts';

test.use({
  baseURL: SIGN_IN_ORIGIN,
  locale: 'ru-RU',
  deviceScaleFactor: 2,
  trace: 'off',
  screenshot: 'off',
});

const opening = 'Яблоко, которое не хотело становиться завтраком';
const picnic = 'Пикник среди недозрелых яблок';
const water = 'Вода ищет новый путь';
const fruit = 'Кому достанется первый плод';
const nextChapter = 'Книга с двумя правдивыми концами';
type Region = { left: number; top: number; width: number; height: number };

function devicePixels(box: Region, scale: number): Region {
  return {
    left: Math.ceil(box.left * scale),
    top: Math.ceil(box.top * scale),
    width: Math.floor(box.width * scale),
    height: Math.floor(box.height * scale),
  };
}

async function inkIn(frame: Buffer, region: Region) {
  const pixels = await sharp(frame).extract(region).greyscale().raw().toBuffer();
  let count = 0;
  for (const pixel of pixels) if (pixel < 145) count++;
  return count;
}

async function checkTurn(
  page: Page,
  button: Locator,
  regions: Region[],
  destination: string,
  keyboard = false,
) {
  const menu = page.locator('#sheet-book .reading-bar');
  await button.scrollIntoViewIfNeeded();
  if (keyboard) {
    await button.focus();
    await menu.locator('button:visible').first().hover();
  } else await button.hover();
  await menu.evaluate(async (el) => {
    await Promise.all(el.getAnimations({ subtree: true }).map((a) => a.finished));
  });
  const bar = await menu.boundingBox();
  if (!bar) throw new Error('Missing DM reading menu');
  const scale = await page.evaluate(() => devicePixelRatio);
  const barRegion = devicePixels(
    { left: bar.x, top: bar.y, width: bar.width, height: bar.height },
    scale,
  );
  const menuPixels = (png: Buffer) => sharp(png).extract(barRegion).removeAlpha().raw().toBuffer();
  const snapshot = () => page.screenshot({ scale: 'device', animations: 'allow' });
  const before = await snapshot();
  const unchangedMenu = await menuPixels(before);
  const expectSteadyMenu = async (frame: Buffer, when: string) => {
    const same = (await menuPixels(frame)).equals(unchangedMenu);
    if (!same) {
      for (const [name, image] of [
        ['before', before],
        ['during', frame],
      ] as const) {
        const path = test.info().outputPath(`menu-${name}.png`);
        await sharp(image).extract(barRegion).png().toFile(path);
        await test.info().attach(`Upper menu ${name}`, { path, contentType: 'image/png' });
      }
    }
    expect(same, when).toBe(true);
  };
  const originals = await Promise.all(
    regions
      .map((r) => devicePixels(r, scale))
      .map(async (region) => ({ region, ink: await inkIn(before, region) })),
  );
  for (const { ink } of originals) expect(ink).toBeGreaterThan(250);

  // Arm before the click. Slower browsers may otherwise finish the turn before
  // the test finds it. Pause only the book's own animations, at their real duration.
  const held = await page.evaluateHandle(() => {
    const turns: Animation[] = [];
    const hold = (event: AnimationEvent) => {
      if (!event.animationName.startsWith('folio-')) return;
      for (const animation of document.getAnimations()) {
        if (animation instanceof CSSAnimation && animation.animationName.startsWith('folio-')) {
          if (!turns.includes(animation)) {
            animation.pause();
            turns.push(animation);
          }
        }
      }
    };
    document.addEventListener('animationstart', hold, true);
    return {
      turns,
      release: () => {
        document.removeEventListener('animationstart', hold, true);
      },
    };
  });
  if (keyboard) await page.keyboard.press('Enter');
  else await button.click();
  await expect.poll(() => held.evaluate(({ turns }) => turns.length)).toBeGreaterThan(0);
  for (const fraction of [0.25, 0.5, 0.8, 0.96]) {
    await held.evaluate(async ({ turns }, progress) => {
      for (const animation of turns) {
        animation.currentTime = Number(animation.effect?.getTiming().duration) * progress;
      }
      await new Promise<void>((resolve) => {
        requestAnimationFrame(() => {
          requestAnimationFrame(() => {
            resolve();
          });
        });
      });
    }, fraction);
    const frame = await snapshot();
    await expectSteadyMenu(frame, `upper menu at ${fraction} of turn to ${destination}`);
    for (const [index, { region, ink }] of originals.entries()) {
      expect(
        await inkIn(frame, region),
        `printed region ${index} at ${fraction} of the turn`,
      ).toBeGreaterThan(ink * 0.12);
    }
  }
  await held.evaluate(({ turns, release }) => {
    release();
    for (const animation of turns) animation.finish();
  });
  await held.dispose();
  await expect(page.locator('.dmb-title:visible')).toHaveText(destination);
  await expect(
    page.locator('[data-folio-turn], [data-turn-face], [data-turn-landing]'),
  ).toHaveCount(0);
  await expectSteadyMenu(await snapshot(), 'upper menu after landing');
}

async function stablePassage(book: Locator) {
  const reading = await book.evaluate(async (el) => {
    const text = el.querySelector<HTMLElement>('.dmb-text[data-screens]');
    const count = el.querySelector<HTMLElement>('.dmb-turn-count');
    if (!text || !count) throw new Error('Missing text or page number');
    const frames = new Map<string, string>();
    for (let i = 0; i < 32; i++) {
      await new Promise<number>((resolve) => {
        requestAnimationFrame(resolve);
      });
      frames.set(
        count.innerText + '\n' + text.innerText,
        `${count.innerText} (${text.innerText.length} characters in ${text.clientHeight}px)`,
      );
    }
    const range = document.createRange();
    const words = document.createTreeWalker(text, NodeFilter.SHOW_TEXT);
    let bottom = 0;
    for (let word = words.nextNode(); word; word = words.nextNode()) {
      if (!word.textContent?.trim()) continue;
      range.selectNodeContents(word);
      bottom = Math.max(bottom, range.getBoundingClientRect().bottom);
    }
    return {
      variants: [...frames.values()],
      passage: text.innerText.trim(),
      fits: bottom <= text.getBoundingClientRect().bottom + 1,
    };
  });
  expect(reading.variants, 'printed passage and page number at rest').toHaveLength(1);
  expect(reading.fits, 'the last printed line fits on the leaf').toBe(true);
  return reading.passage;
}

// This is the last page of the chapter. Going back to it asks for its last
// part while the ribbon stays in the following chapter and takes up its own space.
async function readFruit(page: Page, book: Locator) {
  await page.setViewportSize({ width: 1512, height: 860 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await chooseBookPage(book, 'Оглавление');
  await book.getByRole('button', { name: `Читать главу 3: ${opening}` }).click();
  const title = book.locator('.dmb-title');
  const controls = book.locator('.dmb-turn');
  const forward = controls.locator('button').last();
  const back = controls.getByRole('button', { name: 'Назад' });
  for (let i = 0; i < 15 && (await title.textContent()) !== water; i++) await forward.click();
  await expect(title).toHaveText(water);
  await book.getByRole('button', { name: 'Закладку сюда' }).click();
  while ((await forward.getAttribute('aria-label')) === 'Дальше') await forward.click();
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  const ink = [{ left: 24, top: 72, width: 700, height: 688 }];
  await checkTurn(page, forward, ink, fruit, true);
  const complete = (await book.locator('.dmb-measure').textContent())?.trim();
  const parts = [await stablePassage(book)];
  while ((await forward.getAttribute('aria-label')) === 'Дальше') {
    await checkTurn(page, forward, ink, fruit);
    parts.push(await stablePassage(book));
  }
  expect(parts.join(' ')).toBe(complete);
  await checkTurn(page, forward, ink, nextChapter);
  await checkTurn(page, back, ink, fruit, true);
  const reverse = [await stablePassage(book)];
  while (reverse.join(' ') !== complete && reverse.length < 12) {
    await checkTurn(page, back, ink, fruit, true);
    reverse.unshift(await stablePassage(book));
  }
  expect(reverse.join(' ')).toBe(complete);
  await checkTurn(page, back, ink, water, true);
}

async function readLargerType(page: Page, book: Locator) {
  await page.setViewportSize({ width: 1180, height: 820 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await chooseBookPage(book, 'Оглавление');
  await book.getByRole('button', { name: `Читать главу 3: ${opening}` }).click();
  await book.locator('.dmb-size').click();
  await book.getByRole('button', { name: 'Закладку сюда' }).click();
  const forward = book.locator('.dmb-turn button').last();
  const parts = [];
  const complete = (await book.locator('.dmb-measure').textContent())?.trim();
  await page.evaluate(() => document.fonts.ready);
  for (let i = 0; i < 12; i++) {
    await expect(book.locator('.dmb-title')).toHaveText(opening);
    parts.push(await stablePassage(book));
    const more = (await forward.getAttribute('aria-label')) === 'Дальше';
    await forward.click();
    if (!more) break;
  }
  expect(parts.length).toBeGreaterThan(1);
  expect(parts.join(' ')).toBe(complete);
  await expect(book.locator('.dmb-title')).toHaveText(picnic);
}

test('the orchard keeps its printed pages and menu steady through the end of the chapter and back', async ({
  page,
  browserName,
}) => {
  test.setTimeout(120_000);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await makeLighthouseTable(
    page,
    browserName === 'webkit'
      ? SIGN_IN_CAMPAIGNS.lighthouseTurnWebkit
      : SIGN_IN_CAMPAIGNS.lighthouseTurnChromium,
  );
  const book = page.locator('#sheet-book');
  // Check the toolbar on the first animated turn as well as when its icons are already painted.
  await readFruit(page, book);
  const encounter = book.locator('#dock-encounter');
  const encounterIcon = encounter.locator('.glyph');
  const ink = await encounterIcon.evaluate((el) => getComputedStyle(el).backgroundColor);
  await encounter.hover();
  await expect(encounterIcon).toHaveCSS('background-color', ink);
  const hoverInk = await encounterIcon.evaluate(async (el) => {
    const colors = [];
    for (let i = 0; i < 16; i++) {
      await new Promise<number>((resolve) => {
        requestAnimationFrame(resolve);
      });
      colors.push(getComputedStyle(el).backgroundColor);
    }
    return [...new Set(colors)];
  });
  expect(hoverInk).toEqual([ink]);
  for (const [width, height] of [
    [1440, 900],
    [626, 854],
  ] as const) {
    await page.setViewportSize({ width, height });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await chooseBookPage(book, 'Оглавление');
    await book.getByRole('button', { name: `Читать главу 3: ${opening}` }).click();
    await expect(book.locator('.dmb-title')).toHaveText(opening);
    await page.evaluate(() => document.fonts.ready);
    const controls = book.locator('.dmb-turn');
    const forward = controls.getByRole('button', { name: 'Следующая страница' });
    const part = controls.getByRole('button', { name: 'Дальше', exact: true });
    while (await part.isVisible()) await part.click();
    await expect(forward).toBeVisible();
    // Exclude the stationary toolbar. Check the story and DM guidance separately
    // so one surviving half cannot hide the other half turning blank in Safari.
    const regions = [
      { left: 16, top: 72, width: (width > 900 ? width / 2 : width) - 32, height: height - 152 },
    ];
    if (width > 900) {
      await expect(book.locator('.dmb-plate')).toHaveCount(0);
      await expect(controls.getByRole('button', { name: 'Оглавление' })).toHaveCount(0);
      await expect(forward).toHaveText('');
      await expect(controls.getByRole('button', { name: 'Назад' })).toHaveText('');
      const guidance = book.locator('.dmb-side');
      await expect(guidance.getByRole('heading', { name: 'Как мы это играем' })).toBeVisible();
      const box = await guidance.boundingBox();
      if (!box) throw new Error('The DM guidance is missing');
      regions.push({
        left: Math.ceil(box.x),
        top: Math.ceil(box.y),
        width: Math.floor(box.width) - 1,
        height: Math.floor(box.height) - 1,
      });
      await forward.hover();
      await expect(forward).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
      await expect(forward).toHaveCSS('text-decoration-line', 'none');
      await expect(book.locator('.reading-bar .master-spread-tab[aria-pressed="true"]')).toHaveCSS(
        'text-decoration-line',
        'none',
      );
    }
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await checkTurn(page, forward, regions, picnic);
    await checkTurn(page, controls.getByRole('button', { name: 'Назад' }), regions, opening, true);
  }
  await readLargerType(page, book);
});
