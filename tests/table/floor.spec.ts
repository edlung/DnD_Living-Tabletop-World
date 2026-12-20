import { expect, test, type Page } from '@playwright/test';

/**
 * Offline Stage 1620 (ADR 0100): the floor under the card and the TV. No old browser runs here, so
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

/** Takes the modern `@supports` blocks out; answers how many went. */
const forgetNewCss = (page: Page): Promise<number> =>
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
    for (const sheet of document.styleSheets) walk(sheet);
    return gone;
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
  expect(await forgetNewCss(page)).toBeGreaterThan(100);
  await settled(page);
  const after = await look(page);
  expect(after).toHaveLength(before.length);
  return lost(before, after);
}

test('a hero’s card keeps its look without the new CSS', async ({ page }) => {
  const { gone, far, type } = await asOld(page, '#player-lighthouse-finn', '.player .vitals');
  expect(gone).toEqual([]);
  expect(type).toEqual([]);
  // A mix of two colours becomes the heavier one: a few edges differ, nothing more.
  expect(far.length).toBeLessThanOrEqual(6);
});

test('the TV keeps its look and its sizes without the new CSS', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.addInitScript(() => {
    const state = {
      campaign: 'lighthouse',
      seq: 1,
      call: null,
      view: { kind: 'title', chapter: 1 },
    };
    localStorage.setItem('ltw-offline:tv', JSON.stringify(state));
  });
  const { gone, far, type } = await asOld(page, '#tv-lighthouse', '.tv-title-block h1');
  expect(gone).toEqual([]);
  expect(far).toEqual([]);
  // The TV's screen is its own container: the viewport's units are the same sizes.
  expect(type).toEqual([]);
  const title = await page
    .locator('.tv-title-block h1')
    .evaluate((h) => getComputedStyle(h).fontSize);
  expect(parseFloat(title)).toBeGreaterThan(50);
});

test('a phone without the new calls opens a hero’s code and reaches the book', async ({
  page,
  browser,
}) => {
  await page.goto('/#dm-lighthouse');
  await page.locator('.bookmark[data-part="heroes"]').click();
  const hero = page.locator('.hero-page').first();
  const link = (await hero.locator('svg.qr').getAttribute('data-link')) ?? '';
  expect(link).toContain('#hero-');
  const name = (await hero.locator('h3').textContent()) ?? '';

  const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
  await context.addInitScript(() => {
    // Safari before 16.4 and Chromium before 103 have neither.
    Reflect.deleteProperty(window, 'DecompressionStream');
    Reflect.deleteProperty(AbortSignal, 'timeout');
  });
  const phone = await context.newPage();
  await phone.goto(`/${link.slice(link.indexOf('#'))}`);
  expect(await phone.evaluate(() => typeof DecompressionStream)).toBe('undefined');
  await expect(phone.locator('.hero-name-plate h1')).toHaveText(name);
  await forgetNewCss(phone);
  await expect(phone.locator('.player .vitals')).toBeVisible();
  // Its status goes over the relay with a timer in place of `AbortSignal.timeout`.
  await expect(hero.locator('.hero-seat')).toHaveText('Телефон игрока на связи', {
    timeout: 10_000,
  });
  await context.close();
});
