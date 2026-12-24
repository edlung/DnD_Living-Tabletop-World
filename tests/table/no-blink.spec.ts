import { expect, test, type Page } from '@playwright/test';
import { openBook, tab } from './the-book.ts';

/**
 * Nothing goes dark between two states of a page (the owner, 2026-12-24: «когда выбираешь число
 * игроков в "Кто за столом", на секунду черный экран»). A settled page shows none of it, so every frame
 * between the press and the end is looked at.
 */
interface Seen {
  frames: number;
  /** Frames in which what was asked for stood nowhere on the page. */
  empty: number;
}
/** Counts the frames of the page in which nothing answers to `there`. */
async function watch(page: Page, there: string): Promise<() => Promise<Seen>> {
  await page.evaluate((css) => {
    const seen = { frames: 0, empty: 0 };
    const w = window as unknown as { seen: Seen; watching: boolean };
    w.seen = seen;
    w.watching = true;
    const look = () => {
      if (!w.watching) return;
      seen.frames += 1;
      const box = document.querySelector(css)?.getBoundingClientRect();
      if (!box || box.width < 40 || box.height < 40) seen.empty += 1;
      requestAnimationFrame(look);
    };
    requestAnimationFrame(look);
  }, there);
  return () =>
    page.evaluate(() => {
      const w = window as unknown as { seen: Seen; watching: boolean };
      w.watching = false;
      return w.seen;
    });
}
const size = (page: Page, n: number) =>
  page
    .locator('.leaf.l [data-act="party"]')
    .filter({ hasText: new RegExp(`^\\s*${String(n)}\\s*$`) });

test('the number of players changes on the page that lies there', async ({ page }) => {
  const errors = await openBook(page);
  await tab(page, 'gather');
  const glass = page.locator('.leaf .mirror .world canvas');
  await expect(glass).toBeVisible();
  await glass.evaluate((canvas) => {
    canvas.dataset['first'] = 'yes';
  });
  const stop = await watch(page, '.bk .leaf.l .body');
  await size(page, 3).click();
  await expect(size(page, 3)).toHaveAttribute('aria-pressed', 'true');
  await size(page, 4).click();
  await expect(size(page, 4)).toHaveAttribute('aria-pressed', 'true');
  const seen = await stop();
  expect(seen.frames).toBeGreaterThan(3);
  expect(seen.empty).toBe(0);
  // The small table is the very same one, with its light on.
  await expect(page.locator('.leaf .mirror .world canvas')).toHaveAttribute('data-first', 'yes');
  await expect(page.locator('.leaf .mirror .tv')).not.toHaveClass(/is-coming/);
  expect(errors).toEqual([]);
});

test('the small table goes from page to page and never begins from the dark', async ({ page }) => {
  await openBook(page);
  await tab(page, 'gather');
  const glass = page.locator('.leaf .mirror .world canvas');
  await glass.evaluate((canvas) => {
    canvas.dataset['first'] = 'yes';
  });
  await tab(page, 'heroes');
  await expect(glass).toHaveCount(0);
  await tab(page, 'table');
  await expect(glass).toHaveAttribute('data-first', 'yes');
});

test('a turning page keeps its signs and its pictures, and is hardly shaded', async ({ page }) => {
  await openBook(page);
  await tab(page, 'gather');
  const turned = await page.evaluate(async () => {
    document.querySelector<HTMLElement>('.tabs [data-tab="rules"]')?.click();
    let [most, frames] = [0, 0];
    let lost = 0;
    let glass = 0;
    const until = performance.now() + 4_000;
    while (performance.now() < until) {
      await new Promise(requestAnimationFrame);
      const air = document.querySelector('.turning');
      if (!air) {
        if (frames) break;
        continue;
      }
      frames += 1;
      glass = Math.max(glass, air.querySelectorAll('.mirror canvas').length);
      for (const shade of air.querySelectorAll('.face-side > i, .rear-side > i'))
        most = Math.max(most, Number(getComputedStyle(shade).opacity));
      for (const sign of air.querySelectorAll('.leaf .gl'))
        if (getComputedStyle(sign).position === 'absolute') lost += 1;
    }
    return { most, frames, lost, glass };
  });
  // A busy computer shows few of them; each that is seen is judged.
  expect(turned.frames).toBeGreaterThan(0);
  expect(turned.most).toBeLessThan(0.16);
  expect(turned.lost).toBe(0);
  expect(turned.glass).toBeGreaterThan(0);
});

test('from the book to the shelf and back the glass is never empty', async ({ page }) => {
  await openBook(page);
  let stop = await watch(page, '.bk .leaf.l .body, .case');
  await page.evaluate(() => {
    location.hash = 'start';
  });
  await expect(page.locator('.case')).toBeVisible();
  expect((await stop()).empty).toBe(0);
  stop = await watch(page, '.case, .title-spread');
  await page.evaluate(() => {
    location.hash = 'start-lighthouse';
  });
  await expect(page.locator('.title-spread')).toBeVisible();
  expect((await stop()).empty).toBe(0);
  stop = await watch(page, '.title-spread, .bk .leaf.l .body');
  await page.evaluate(() => {
    location.hash = 'dm-lighthouse';
  });
  await expect(page.locator('.bk .leaf.l .body')).toBeVisible();
  expect((await stop()).empty).toBe(0);
});

test('a slip opened while the page is made ready anew does not close under the hands', async ({
  page,
}) => {
  await page.goto('/#player-lighthouse-finn');
  const sheet = page.locator('.player.has-sheet');
  await expect(page.locator('.player .p-name')).toBeVisible();
  await page.locator('.player').evaluate((card) => {
    card.dataset['first'] = 'yes';
    // A word came from elsewhere, and in the very next moment the player opens a slip.
    window.dispatchEvent(new HashChangeEvent('hashchange'));
    card.querySelector<HTMLElement>('.hp-open')?.click();
  });
  await expect(sheet).toBeVisible();
  await page.waitForTimeout(1_500);
  await expect(sheet).toHaveAttribute('data-first', 'yes');
  // Put away, the page is drawn as it was asked.
  await page.keyboard.press('Escape');
  await expect(page.locator('.player')).not.toHaveAttribute('data-first', 'yes');
  await expect(sheet).toHaveCount(0);
});
