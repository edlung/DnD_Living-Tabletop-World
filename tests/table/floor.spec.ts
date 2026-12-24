import { expect, test, type Page } from '@playwright/test';

import { heroCode, openBook } from './the-book.ts';

/**
 * The floor under a hero's sheet and the table on a TV (ADR 0100). No old browser runs here, so
 * a new one is made to forget what an old one never had: the `@supports` blocks the build wrote
 * for `color-mix()`, container units and `dvh` are taken out of the page, and
 * `DecompressionStream` and `AbortSignal.timeout` are taken away. What is left is what an iPhone
 * on iOS 15 or a TV's own browser of 2023 would draw and run.
 */
interface Seen {
  readonly tag: string;
  readonly colour: number[];
  readonly ground: number[];
  readonly edge: number[] | null;
  readonly font: number;
}

/** Takes the modern `@supports` blocks out; answers how many went, and what is still modern. */
const forgetNewCss = (page: Page): Promise<{ gone: number; left: string[] }> =>
  page.evaluate(() => {
    let gone = 0;
    const walk = (holder: CSSStyleSheet | CSSGroupingRule) => {
      for (let i = holder.cssRules.length - 1; i >= 0; i -= 1) {
        const rule = holder.cssRules[i];
        if (rule instanceof CSSSupportsRule && /color-mix|cqw|dvh/.test(rule.conditionText)) {
          holder.deleteRule(i);
          gone += 1;
        } else if (rule instanceof CSSGroupingRule) walk(rule);
      }
    };
    const left: string[] = [];
    for (const sheet of document.styleSheets) {
      walk(sheet);
      for (const rule of sheet.cssRules)
        if (/color-mix\(|\d(?:cq[wh]|dvh)\b/.test(rule.cssText))
          left.push(rule.cssText.slice(0, 160));
    }
    return { gone, left };
  });

/** Every drawn element's colours and type size, as numbers. */
const look = (page: Page): Promise<Seen[]> =>
  page.evaluate(() => {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 1;
    const ink = canvas.getContext('2d', { willReadFrequently: true });
    const numbers = (colour: string): number[] => {
      if (!ink) return [0, 0, 0, 0];
      ink.clearRect(0, 0, 1, 1);
      ink.fillStyle = colour;
      ink.fillRect(0, 0, 1, 1);
      return [...ink.getImageData(0, 0, 1, 1).data];
    };
    const seen: Seen[] = [];
    for (const element of document.querySelectorAll('body *')) {
      const box = element.getBoundingClientRect();
      if (!box.width || !box.height) continue;
      const style = getComputedStyle(element);
      seen.push({
        tag: `${element.tagName.toLowerCase()}.${element.getAttribute('class') ?? ''}`,
        colour: numbers(style.color),
        ground: numbers(style.backgroundColor),
        edge: style.borderTopWidth === '0px' ? null : numbers(style.borderTopColor),
        font: parseFloat(style.fontSize),
      });
    }
    return seen;
  });

/** What an old browser would lose: colours gone to nothing, colours far off, type of another size. */
function lost(before: readonly Seen[], after: readonly Seen[]) {
  const gone: string[] = [];
  const far: string[] = [];
  const type: string[] = [];
  before.forEach((was, i) => {
    const now = after[i];
    if (!now) return;
    for (const key of ['colour', 'ground', 'edge'] as const) {
      const a = was[key];
      const b = now[key];
      if (!a || !b) continue;
      if ((a[3] ?? 0) > 20 && (b[3] ?? 0) < 6) gone.push(`${key} of ${was.tag}`);
      else if (Math.max(...a.map((x, n) => Math.abs(x - (b[n] ?? 0)))) > 70)
        far.push(`${key} of ${was.tag}`);
    }
    if (Math.abs(was.font - now.font) > 1) type.push(was.tag);
  });
  return { gone, far, type };
}

async function settled(page: Page): Promise<void> {
  await page.evaluate(async () => {
    await document.fonts.ready;
    await Promise.all(
      [...document.images]
        .filter((img) => img.loading !== 'lazy')
        .map((img) => img.decode().catch(() => undefined)),
    );
    await new Promise(requestAnimationFrame);
    await Promise.all(
      document
        .getAnimations()
        .filter(
          (animation) =>
            animation.playState === 'running' &&
            Number.isFinite(animation.effect?.getComputedTiming().endTime),
        )
        .map((animation) => animation.finished.catch(() => undefined)),
    );
  });
}

async function asOld(page: Page, hash: string, ready: string) {
  await page.goto(`/${hash}`);
  await expect(page.locator(ready).first()).toBeVisible();
  // Pictures and the page's own fade-in settle before the first look.
  await settled(page);
  const before = await look(page);
  const { gone, left } = await forgetNewCss(page);
  // The build wrote a plain twin for everything new, or an old browser would drop the rule.
  expect(gone).toBeGreaterThan(40);
  expect(left).toEqual([]);
  await settled(page);
  const after = await look(page);
  expect(after).toHaveLength(before.length);
  return lost(before, after);
}

test('a hero’s sheet keeps its look without the new CSS', async ({ page }) => {
  const { gone, far, type } = await asOld(page, '#player-lighthouse-finn', '.player .vial');
  expect(gone).toEqual([]);
  expect(far).toEqual([]);
  expect(type).toEqual([]);
});

/** The table on the TV with this lying on it from the first moment. */
const laid = (page: Page, view: unknown) =>
  page.addInitScript((view) => {
    const state = { campaign: 'lighthouse', seq: 1, call: null, view };
    localStorage.setItem('ltw-offline:tv', JSON.stringify(state));
  }, view);

test('the TV keeps its look and its sizes without the new CSS', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  await laid(page, { kind: 'title', chapter: 1 });
  const { gone, far, type } = await asOld(page, '#tv-lighthouse', '.tv-words h1');
  expect(gone).toEqual([]);
  expect(far).toEqual([]);
  // The TV's screen is its own container: the viewport's units are the same sizes.
  expect(type).toEqual([]);
  const title = await page.locator('.tv-words h1').evaluate((h) => getComputedStyle(h).fontSize);
  expect(parseFloat(title)).toBeGreaterThan(50);
});

test('the heroes’ cards on the TV keep their look without the new CSS', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  await laid(page, { kind: 'seats', heroes: ['finn', 'tess', 'asya', 'mika'], ready: ['finn'] });
  const { gone, far, type } = await asOld(page, '#tv-lighthouse', '.t-seats li');
  expect(gone).toEqual([]);
  expect(far).toEqual([]);
  expect(type).toEqual([]);
});

test('a phone without the new calls opens a hero’s code and reaches the book', async ({
  page,
  browser,
}) => {
  await openBook(page);
  const code = await heroCode(page);
  expect(code).toContain('#hero-');
  const name = await page.locator('.leaf.r .hero-page h2').innerText();

  const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
  await context.addInitScript(() => {
    // Safari before 16.4 and Chromium before 103 have neither.
    Reflect.deleteProperty(window, 'DecompressionStream');
    Reflect.deleteProperty(AbortSignal, 'timeout');
  });
  const phone = await context.newPage();
  await phone.goto(`/${code}`);
  expect(await phone.evaluate(() => typeof DecompressionStream)).toBe('undefined');
  await expect(phone.locator('.p-head h1')).toHaveText(name);
  await forgetNewCss(phone);
  await expect(phone.locator('.player .vial')).toBeVisible();
  // Its status goes over the relay with a timer in place of `AbortSignal.timeout`.
  await expect(page.locator('.leaf.r .hero-seat')).toHaveText('Телефон игрока на связи', {
    timeout: 10_000,
  });
  await context.close();
});
