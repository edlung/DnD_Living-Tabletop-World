import { expect, test, type Page } from '@playwright/test';

import { figure, slip, startFight, turns } from './fight-hand.ts';
import { press, still } from './the-book.ts';

/**
 * The words round the board of a fight are whole (found 2026-12-26): the last link at the head of the
 * page ran under the bookmarks on an upright tablet, the conditions of a figure at the side of the
 * board were cut by the board's edge, and those of figures side by side lay under one another.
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

/** The conditions the board bears: of who is under the hand at the figure, else on slips. */
const WORDS = '.ails, .token em';

/** What is wrong with the conditions written of the one figure that has them, once it stands still. */
const labelFaults = (page: Page): Promise<string[]> =>
  page.locator('.board').evaluate(async (board, words) => {
    await Promise.all(board.getAnimations({ subtree: true }).map((move) => move.finished));
    const label = [...board.querySelectorAll<HTMLElement>(words)].find((x) => x.offsetWidth > 0);
    const token = board.querySelector('.token.is-marked');
    if (!label || !token) return ['no label'];
    const faults: string[] = [];
    const [it, edge, own] = [label, board, token].map((x) => x.getBoundingClientRect());
    if (!it || !edge || !own) return ['no place'];
    if (it.left < edge.left - 1 || it.right > edge.right + 1) faults.push('over a side');
    if (it.top < edge.top - 1 || it.bottom > edge.bottom + 1) faults.push('over the head or foot');
    // At the edge of its own figure; the face and the number stay in view.
    const deep = Math.min(it.bottom, own.bottom) - Math.max(it.top, own.top);
    const wide = Math.min(it.right, own.right) - Math.max(it.left, own.left);
    if (Math.min(deep, wide) > own.height * 0.1) faults.push('over its own figure');
    // Beside it, or where nobody stands and then with its name.
    const named = label.querySelector('strong') !== null;
    if (Math.min(deep, wide) < (named ? -1.5 * own.height : -8))
      faults.push('away from its figure');
    label.style.pointerEvents = 'auto';
    for (const x of [it.left + 2, (it.left + it.right) / 2, it.right - 2])
      if (!label.contains(document.elementFromPoint(x, (it.top + it.bottom) / 2)))
        faults.push(`cut at ${String(Math.round(x - it.left))} of ${String(Math.round(it.width))}`);
    label.style.pointerEvents = '';
    return faults;
  }, WORDS);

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
  await expect(page.locator('.board .ails')).toContainText('Сбит с ног, Испуган, Отравлен');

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

/**
 * What is wrong with the board where several are marked: words or a number under something else, a
 * figure under words, or a figure whose conditions nothing on the board tells.
 */
const groupFaults = (page: Page): Promise<string[]> =>
  page.locator('.board').evaluate(async (board, words) => {
    await Promise.all(board.getAnimations({ subtree: true }).map((move) => move.finished));
    const faults: string[] = [];
    const labels = [...board.querySelectorAll<HTMLElement>(words)].filter((x) => x.offsetWidth > 0);
    for (const label of labels) label.style.pointerEvents = 'auto';
    const edge = board.getBoundingClientRect();
    const whole = (what: Element, name: string) => {
      const box = what.getBoundingClientRect();
      // A number is written in a circle.
      const inset = what.matches('b') ? box.height / 4 : Math.min(4, box.height / 4);
      const [left, top] = [box.left + inset, box.top + inset];
      const [wide, high] = [box.width - 2 * inset, box.height - 2 * inset];
      for (let i = 0; i <= 8; i += 1)
        for (const y of [top, top + high / 2, top + high]) {
          const over = document.elementFromPoint(left + (wide * i) / 8, y);
          if (what.contains(over)) continue;
          faults.push(
            `${name}: under ${over?.closest('[data-token], .ails')?.className ?? 'something'}`,
          );
          return;
        }
    };
    for (const label of labels) {
      whole(label, label.textContent);
      const box = label.getBoundingClientRect();
      if (box.left < edge.left - 1 || box.right > edge.right + 1) faults.push('over a side');
      if (box.top < edge.top - 1 || box.bottom > edge.bottom + 1)
        faults.push('over the head or foot');
      for (const token of board.querySelectorAll<HTMLElement>('.token')) {
        const own = token.getBoundingClientRect();
        const deep = Math.min(box.bottom, own.bottom) - Math.max(box.top, own.top);
        const wide = Math.min(box.right, own.right) - Math.max(box.left, own.left);
        if (Math.min(deep, wide) > own.height * 0.1)
          faults.push(`${label.textContent}: over ${token.dataset['token'] ?? ''}`);
      }
    }
    for (const token of board.querySelectorAll<HTMLElement>('.token')) {
      const number = token.querySelector('b');
      if (number) whole(number, `number ${number.textContent}`);
      if (!token.classList.contains('is-marked')) continue;
      const id = token.dataset['token'] ?? '';
      const ails = token.querySelector('em')?.textContent ?? '';
      const line = board.querySelector(`.ails p[data-of~="${id}"]`);
      const key = line?.querySelector(`[data-of="${id}"]`)?.textContent;
      const name = token.getAttribute('aria-label') ?? '';
      if (!line?.textContent.replaceAll('\u00a0', ' ').endsWith(ails))
        faults.push(`${id}: not told`);
      else if (
        number ? key !== number.textContent : !name.includes(key?.replace(/[,:]$/, '') ?? '?')
      )
        faults.push(`${id}: not named`);
    }
    for (const label of labels) label.style.pointerEvents = '';
    return faults;
  }, WORDS);

/** Those of a side go by the arrows to these squares of the board, in the order of turns. */
async function stand(page: Page, side: 'party' | 'hostile', squares: readonly [number, number][]) {
  await boardAt(page, 1440, 900);
  for (const [i, [x, y]] of squares.entries()) {
    const id = (await figure(page, side, i).getAttribute('data-id')) ?? '';
    const token = page.locator(`.board [data-token="${id}"]`);
    const [dx, dy] = await token.evaluate(
      (figure, to) => {
        const [w = 1, h = 1] = (figure.parentElement?.style.aspectRatio ?? '')
          .split('/')
          .map(Number);
        const { left, top } = figure.style;
        return [
          to[0] - Math.floor((parseFloat(left) / 100) * w),
          to[1] - Math.floor((parseFloat(top) / 100) * h),
        ] as const;
      },
      [x, y] as const,
    );
    await token.focus();
    for (let n = 0; n < Math.abs(dx); n += 1)
      await page.keyboard.press(dx > 0 ? 'ArrowRight' : 'ArrowLeft');
    for (let n = 0; n < Math.abs(dy); n += 1)
      await page.keyboard.press(dy > 0 ? 'ArrowDown' : 'ArrowUp');
  }
}

/** Everyone of a side gets a condition. */
async function mark(page: Page, side: 'party' | 'hostile', condition: string): Promise<void> {
  await boardAt(page, 1440, 900);
  const all = await page.locator(`.bk .tents li.side-${side}`).count();
  for (let i = 0; i < all; i += 1) {
    await figure(page, side, i).click();
    await slip(page).locator('[data-act="fight-conditions"]').click();
    await slip(page).locator(`[data-condition="${condition}"]`).click();
    await expect(slip(page).locator(`.cond-chip [data-condition="${condition}"]`)).toBeVisible();
  }
}

async function looked(page: Page, what: string): Promise<void> {
  for (const [name, width, height] of DEVICES) {
    await boardAt(page, width, height);
    expect.soft(await groupFaults(page), `${what}, ${name}`).toEqual([]);
  }
}

const ROW = [0, 1, 2, 3].map((i): [number, number] => [3 + i, 3]);
const COLUMN = [0, 1, 2, 3].map((i): [number, number] => [5, 2 + i]);

test('foes side by side keep their numbers and share a slip that names them', async ({ page }) => {
  const errors = await startFight(page);
  // Three of a kind, two of them with a number, and the book's other foe.
  const count = await turns(page).count();
  for (const more of [1, 2]) {
    await press(page, '[data-act="fight-join-open"]');
    await slip(page).locator('[data-act="fight-join"][data-kind="foe"]').first().click();
    await expect(turns(page)).toHaveCount(count + more);
  }
  await expect(page.locator('.board .token b')).toHaveCount(2);
  await mark(page, 'hostile', 'poisoned');
  await stand(page, 'hostile', COLUMN);
  await looked(page, 'a column, poisoned');
  await stand(page, 'hostile', ROW);
  await looked(page, 'a row, poisoned');
  // They stand together, so there is one slip and not four.
  await expect(page.locator('.board .ails')).toHaveCount(1);
  for (const condition of ['prone', 'frightened']) await mark(page, 'hostile', condition);
  await looked(page, 'a row, three conditions');
  await stand(page, 'hostile', COLUMN);
  await looked(page, 'a column, three conditions');

  // One led away wears its own; the slip goes on without it.
  await boardAt(page, 1440, 900);
  const led = page.locator('.board .token', { has: page.locator('b') }).first();
  const number = await led.locator('b').innerText();
  const keys = page.locator('.board .ails b').filter({ visible: true });
  await expect(keys).toHaveCount(2);
  const [board, from] = [await page.locator('.board').boundingBox(), await led.boundingBox()];
  if (!board || !from) throw new Error('No board');
  await page.mouse.move(from.x + from.width / 2, from.y + from.height / 2);
  await page.mouse.down();
  await page.mouse.move(board.x + board.width * 0.2, board.y + board.height * 0.2, { steps: 6 });
  await expect(led.locator('em')).toBeVisible();
  await expect(keys).toHaveCount(1);
  await expect(keys).not.toHaveText(number);
  await page.mouse.up();
  await expect(led.locator('em')).toBeHidden();
  await expect(page.locator('.board .ails')).toHaveCount(2);
  expect(errors).toEqual([]);
});

test('heroes side by side are named on their slip', async ({ page }) => {
  const errors = await startFight(page);
  await mark(page, 'party', 'poisoned');
  await stand(page, 'party', ROW);
  await looked(page, 'a row, poisoned');
  await expect(page.locator('.board .ails strong')).toHaveCount(4);
  for (const condition of ['prone', 'frightened']) await mark(page, 'party', condition);
  await looked(page, 'a row, three conditions');
  await stand(page, 'party', COLUMN);
  await looked(page, 'a column, three conditions');
  expect(errors).toEqual([]);
});
