import { expect, test, type Page } from '@playwright/test';

import { figure, next, slip, startFight, turns } from './fight-hand.ts';
import { press } from './the-book.ts';

/**
 * Whoever the fight's left page tells of stands at its foot (found 2026-12-25 on the orchard's last
 * fight: the figure hid the end of an attack and «Урон: ввести число»). It is an ornament: it takes what
 * the words leave, and lies over no word and nothing that can be pressed, whatever comes to the page.
 */
test.use({ contextOptions: { reducedMotion: 'reduce' }, serviceWorkers: 'block' });

interface Stands {
  /** The height the figure stands at; 0 where the page has none. */
  readonly tall: number;
  /** The words and the presses its box lies over, with how far the page was scrolled. */
  readonly over: readonly string[];
}
/** Looks at the page at its head, in its middle and at its end: other words come above the figure. */
const stands = (page: Page): Promise<Stands> =>
  page.locator('.spread > .leaf.l').evaluate((leaf) => {
    const it = leaf.querySelector('.acting');
    const body = leaf.querySelector('.body');
    if (!it || !body) throw new Error('No figure or no page');
    const over = new Set<string>();
    const look = (share: number): number => {
      body.scrollTop = (body.scrollHeight - body.clientHeight) * share;
      const at = it.getBoundingClientRect();
      if (!at.width || getComputedStyle(it).visibility === 'hidden') return 0;
      const page = body.getBoundingClientRect();
      const covers = (node: Node, r: DOMRect): boolean => {
        // What is scrolled out of the page is not seen under the figure either.
        const [top, bottom] = body.contains(node)
          ? [Math.max(r.top, page.top), Math.min(r.bottom, page.bottom)]
          : [r.top, r.bottom];
        const wide = Math.min(r.right, at.right) - Math.max(r.left, at.left);
        return wide > 1 && Math.min(bottom, at.bottom) - Math.max(top, at.top) > 1;
      };
      const words = document.createTreeWalker(leaf, NodeFilter.SHOW_TEXT);
      const range = document.createRange();
      while (words.nextNode()) {
        const node = words.currentNode;
        if (!node.nodeValue?.trim()) continue;
        range.selectNodeContents(node);
        if ([...range.getClientRects()].some((r) => covers(node, r)))
          over.add(`${String(share)}: ${node.nodeValue}`);
      }
      for (const box of leaf.querySelectorAll('button, a, input, textarea, summary, [data-act]'))
        if (covers(box, box.getBoundingClientRect()))
          over.add(`${String(share)}: [${box.textContent.trim()}]`);
      return at.height;
    };
    const tall = Math.max(look(0.5), look(1), look(0));
    return { tall, over: [...over] };
  });

/** Nothing of the page is under the figure; answers how tall it stands. */
async function clear(page: Page, where: string): Promise<number> {
  await expect
    .poll(() => page.locator('.leaf.l .acting').evaluate((x: HTMLImageElement) => x.complete))
    .toBe(true);
  const seen = await stands(page);
  expect(seen.over, where).toEqual([]);
  return seen.tall;
}

for (const [name, width, height] of [
  ['a laptop', 1440, 900],
  ['a tablet', 1024, 768],
  ['a phone', 390, 844],
] as const)
  test(`the figure lies over no word and no press of its page: ${name}`, async ({ page }) => {
    // Laid out on the open spread; a phone then holds the book one page at a time.
    const errors = await startFight(page);
    await page.setViewportSize({ width, height });
    const wide = width > 700;
    const heights: number[] = [];
    const count = await turns(page).count();
    for (let i = 0; i < count; i += 1) {
      heights.push(await clear(page, `turn ${String(i + 1)}`));
      await next(page);
    }
    // A phone has no room for it; elsewhere it always stands, larger where the words are few.
    if (wide) expect(Math.min(...heights)).toBeGreaterThan(48);
    else expect(Math.max(...heights)).toBe(0);

    // The page grows under the hand: conditions with their lines, a list of targets, the keys. On a
    // phone the figures lie on the other page, and the page turns to the one that was pressed.
    for (const side of ['party', 'hostile'] as const) {
      if (!wide) await press(page, '[data-act="g-side"][data-side="r"]');
      await figure(page, side).click();
      const plain = await clear(page, side);
      for (const id of ['prone', 'frightened', 'poisoned']) {
        await slip(page).locator('[data-act="fight-conditions"]').click();
        await clear(page, `${side}: the conditions`);
        await slip(page).locator(`[data-condition="${id}"]`).click();
        await expect(slip(page).locator(`.cond-chip [data-condition="${id}"]`)).toBeVisible();
      }
      expect(await clear(page, `${side}: three conditions`)).toBeLessThanOrEqual(plain);
      await slip(page).locator('[data-act="fight-attack"]').first().click();
      await clear(page, `${side}: the targets`);
      await slip(page).locator('.slip-back').click();
      await slip(page).locator('[data-act="fight-keypad"][data-purpose="damage"]').click();
      await clear(page, `${side}: the keys`);
      await slip(page).locator('.slip-back').click();
    }
    expect(errors).toEqual([]);
  });

test('a figure whose picture comes late does not come down on the words', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  // The miniatures are held back until the page has been drawn and read.
  let send = (): void => undefined;
  const asked = new Promise<void>((go) => (send = go));
  await page.route(/\/packs\/[^/]+\/img\/(?:mini|foe|token|m)-[^/]*$/, async (route) => {
    await asked;
    await route.continue();
  });
  await startFight(page);
  // A hero, whoever won the initiative: arms, a spell and the throws of real dice fill the page.
  await figure(page, 'party').click();
  const it = page.locator('.leaf.l .acting');
  await expect(it).toBeAttached();
  expect(await it.evaluate((x: HTMLImageElement) => x.naturalWidth)).toBe(0);
  send();
  await expect.poll(() => it.evaluate((x: HTMLImageElement) => x.naturalWidth)).toBeGreaterThan(0);
  expect(await clear(page, 'the picture came')).toBeGreaterThan(48);
});
