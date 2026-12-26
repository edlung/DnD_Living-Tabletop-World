import { expect, test, type Page } from '@playwright/test';

import { leafTo, toPage } from './evening-steps.ts';
import { calm } from './fight-hand.ts';
import { openBook, press, seen } from './the-book.ts';

/**
 * The master turns the device in the middle of a scene. The pages are laid out anew for the other shape,
 * and the book stays at the words it lay open at: with the step that was open, the check that is being
 * written or waits for a throw. What stands at the foot of the page is `words-in-view.spec.ts`.
 */
test.use(calm);

const PHONE = { width: 390, height: 844 };
const ON_ITS_SIDE = { width: 1024, height: 768 };
const UPRIGHT = { width: 768, height: 1024 };

/** The device is turned, and the book has laid its pages out for it. */
async function turnTo(page: Page, size: { width: number; height: number }): Promise<void> {
  await page.setViewportSize(size);
  await page.evaluate(
    () =>
      new Promise((done) => {
        requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(done)));
      }),
  );
}
/** Which step is open and which card lies on the right, in every frame from now on. */
async function watch(page: Page): Promise<() => Promise<string[]>> {
  await page.evaluate(() => {
    const w = window as unknown as { met: Set<string>; watching: boolean };
    w.met = new Set();
    w.watching = true;
    const look = () => {
      if (!w.watching) return;
      const step = document.querySelector<HTMLElement>('.st.on > .open')?.dataset['i'];
      const card = document.querySelector<HTMLElement>('.leaf.r .card')?.dataset['k'];
      w.met.add(`${step ?? 'no step'}, ${card ?? 'no card'}`);
      requestAnimationFrame(look);
    };
    requestAnimationFrame(look);
  });
  return () =>
    page.evaluate(() => {
      const w = window as unknown as { met: Set<string>; watching: boolean };
      w.watching = false;
      return [...w.met];
    });
}

test('a check that is being written, and one that waits for a throw, outlive every turn', async ({
  page,
}) => {
  await page.setViewportSize(PHONE);
  const errors = await openBook(page);
  await toPage(page, 1, 2);
  await leafTo(page, '.st.k-roll');
  await press(page, '.st.k-roll .open');
  const card = page.locator('.leaf.r .card');
  await seen(page, '.leaf.r .who4 button').nth(1).click();
  const written = await card.getAttribute('data-k');
  expect(written).toMatch(/^check-/);

  const met = await watch(page);
  for (const size of [ON_ITS_SIDE, UPRIGHT, { width: 1440, height: 900 }, PHONE, ON_ITS_SIDE]) {
    await turnTo(page, size);
    await expect(card).toHaveAttribute('data-k', written ?? '');
    await expect(card).toBeInViewport();
    await expect(card.locator('.who4 .on')).toHaveCount(1);
    if (size.width > 700) await expect(page.locator('.st.on.k-roll')).toBeInViewport();
  }
  // No other step was shown for a moment in between.
  expect(await met()).toHaveLength(1);

  await press(page, '[data-act="g-ask"]');
  await expect(card).toHaveAttribute('data-k', /^asked-/);
  for (const size of [UPRIGHT, PHONE, ON_ITS_SIDE]) {
    await turnTo(page, size);
    await expect(card).toHaveAttribute('data-k', /^asked-/);
    await expect(card).toBeInViewport();
  }
  await press(page, '[data-act="g-roll-for"]');
  await expect(card.locator('.fate')).toBeVisible();
  // The text of a phone's page is the step's own, though it was laid out while the card hid it.
  await turnTo(page, PHONE);
  await press(page, '.leaf.r [data-act="g-side"]');
  await expect(page.locator('.st.on.k-roll')).toBeInViewport();
  expect(errors).toEqual([]);
});

test('a page nobody pressed a step on stays at the words it lay open at', async ({ page }) => {
  await page.setViewportSize(PHONE);
  await openBook(page);
  await toPage(page, 1, 2);
  // Every page of the scene as a phone shows it: the first words of the step that is open there.
  const open = page.locator('.leaf.l .st.on .txt');
  const text = async () => (await open.first().innerText()).replace(/\s+/g, ' ');
  for (let at = 0; at < 4; at += 1) {
    const words = await text();
    const begins = words.slice(0, 24);
    for (const size of [ON_ITS_SIDE, UPRIGHT]) {
      await turnTo(page, size);
      expect(await text()).toContain(begins);
      await expect(open.first()).toBeInViewport();
    }
    await turnTo(page, PHONE);
    expect(await text()).toBe(words);
    await press(page, '.leaf.l .turn.next');
  }
});
