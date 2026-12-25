import { expect, test, type Page } from '@playwright/test';

import { figure, slip, startFight } from './fight-hand.ts';
import { press, still } from './the-book.ts';

/**
 * The words round the board of a fight are whole (found 2026-12-26): the last link at the head of the
 * page ran under the bookmarks on an upright tablet, and the conditions of a figure at the side of the
 * board were cut by the board's edge.
 */
test.use({ contextOptions: { reducedMotion: 'reduce' }, serviceWorkers: 'block' });

const DEVICES = [
  ['a laptop', 1440, 900],
  ['a tablet on its side', 1024, 768],
  ['a tablet upright', 768, 1024],
  ['a phone', 390, 844],
] as const;

/** The page with the board, at this size of the window; a phone holds the book one page at a time. */
async function boardAt(page: Page, width: number, height: number): Promise<void> {
  await page.setViewportSize({ width, height });
  if (!(await page.locator('.board').isVisible()))
    await press(page, '[data-act="g-side"][data-side="r"]');
  await still(page);
}

/** What is wrong with the links over the board: under something, cut, or one on another. */
const headFaults = (page: Page): Promise<string[]> =>
  page.locator('.spread > .leaf.r').evaluate((leaf) => {
    const faults: string[] = [];
    const page = leaf.getBoundingClientRect();
    const margin = parseFloat(getComputedStyle(leaf).paddingRight);
    for (const link of leaf.querySelectorAll<HTMLElement>('.run > *')) {
      const at = link.getBoundingClientRect();
      if (!at.width) continue;
      const words = link.textContent.trim();
      if (at.right > page.right - margin + 1) faults.push(`${words}: over the margin`);
      if (link.scrollWidth > link.clientWidth + 1) faults.push(`${words}: wider than its press`);
      for (const x of [at.left + 2, (at.left + at.right) / 2, at.right - 2])
        if (!link.contains(document.elementFromPoint(x, (at.top + at.bottom) / 2)))
          faults.push(`${words}: not there to press at ${String(Math.round(x))}`);
    }
    return faults;
  });

test('every link at the head of the board can be read and pressed', async ({ page }) => {
  const errors = await startFight(page);
  const links = page.locator('.leaf.r .run .ink');
  // Without a screen the last of them is the longest.
  await expect(links).toHaveText(['Шаг назад', 'Как вести', 'Ход боя', 'Открыть на телевизоре']);
  for (const [width, height] of [
    [701, 900],
    [768, 1024],
    [834, 1194],
    [1000, 800],
    [1024, 768],
    [1100, 800],
    [1133, 744],
    [1194, 834],
    [1440, 900],
    [390, 844],
  ] as const) {
    await boardAt(page, width, height);
    expect(await headFaults(page), `${String(width)} px wide`).toEqual([]);
    // The board begins under the last line of them.
    const [head, board] = [
      await links.last().boundingBox(),
      await page.locator('.board').boundingBox(),
    ];
    expect((head?.y ?? 0) + (head?.height ?? 0)).toBeLessThanOrEqual((board?.y ?? 0) + 1);
  }
  await boardAt(page, 768, 1024);
  const [tv] = await Promise.all([page.waitForEvent('popup'), links.last().click()]);
  await expect(tv.locator('.tv-words')).toBeAttached();
  expect(errors).toEqual([]);
});

/** What is wrong with the conditions written at a figure, once it stands still. */
const labelFaults = (page: Page): Promise<string[]> =>
  page.locator('.board').evaluate(async (board) => {
    await Promise.all(board.getAnimations({ subtree: true }).map((move) => move.finished));
    const label = board.querySelector('.token em');
    const token = label?.closest('.token');
    if (!label || !token) return ['no label'];
    const faults: string[] = [];
    const [it, edge, own] = [label, board, token].map((x) => x.getBoundingClientRect());
    if (!it || !edge || !own) return ['no place'];
    if (it.left < edge.left - 1 || it.right > edge.right + 1) faults.push('over a side');
    if (it.top < edge.top - 1 || it.bottom > edge.bottom + 1) faults.push('over the head or foot');
    // At the foot of its own figure at most; the face stays in view.
    if (Math.min(it.bottom, own.bottom) - Math.max(it.top, own.top) > own.height * 0.3)
      faults.push('over its own figure');
    if (it.right < own.left || it.left > own.right) faults.push('away from its figure');
    for (const x of [it.left + 2, (it.left + it.right) / 2, it.right - 2])
      if (!label.contains(document.elementFromPoint(x, (it.top + it.bottom) / 2)))
        faults.push(`cut at ${String(Math.round(x - it.left))} of ${String(Math.round(it.width))}`);
    return faults;
  });

test('the conditions of a figure are whole wherever it stands on the board', async ({ page }) => {
  const errors = await startFight(page);
  await figure(page, 'party').click();
  const id = (await figure(page, 'party').getAttribute('data-id')) ?? '';
  for (const condition of ['prone', 'frightened', 'poisoned']) {
    await slip(page).locator('[data-act="fight-conditions"]').click();
    await slip(page).locator(`[data-condition="${condition}"]`).click();
    await expect(slip(page).locator(`.cond-chip [data-condition="${condition}"]`)).toBeVisible();
  }
  const token = page.locator(`.board [data-token="${id}"]`);
  await expect(token.locator('em')).toHaveText('Сбит с ног, Испуган, Отравлен');

  /** Led by the arrows until the edge of the board stops it. */
  const toEdge = async (key: string): Promise<void> => {
    const stands = () => token.evaluate((x) => `${x.style.left} ${x.style.top}`);
    await token.focus();
    for (let was = ''; was !== (await stands());) {
      was = await stands();
      await page.keyboard.press(key);
    }
  };
  for (const [name, width, height] of DEVICES) {
    await boardAt(page, width, height);
    for (const [key, where] of [
      ['ArrowLeft', 'at the left side'],
      ['ArrowDown', 'in the corner at the foot, left'],
      ['ArrowRight', 'in the corner at the foot, right'],
      ['ArrowUp', 'in the corner at the head, right'],
    ] as const) {
      await toEdge(key);
      expect(await labelFaults(page), `${name}, ${where}`).toEqual([]);
    }
  }

  // Under the hand it goes along inside the board, before the figure is let go.
  await boardAt(page, 768, 1024);
  const [board, from] = [await page.locator('.board').boundingBox(), await token.boundingBox()];
  if (!board || !from) throw new Error('No board');
  await page.mouse.move(from.x + from.width / 2, from.y + from.height / 2);
  await page.mouse.down();
  for (const [x, y, where] of [
    [0.03, 0.3, 'the left side'],
    [0.03, 0.96, 'the foot'],
    [0.97, 0.5, 'the right side'],
  ] as const) {
    await page.mouse.move(board.x + board.width * x, board.y + board.height * y, { steps: 6 });
    await expect(token).toHaveClass(/is-dragging/);
    expect(await labelFaults(page), `led to ${where}`).toEqual([]);
  }
  await page.mouse.up();
  await expect(token).not.toHaveClass(/is-dragging/);
  expect(await labelFaults(page), 'let go').toEqual([]);
  expect(errors).toEqual([]);
});
