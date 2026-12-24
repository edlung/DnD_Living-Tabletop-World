import { expect, test, type Page } from '@playwright/test';

import { leaf, notesRead } from './phone-sheet.ts';

/**
 * The way through a hero's sheet on a phone: the hit points and what a turn needs first stand on the
 * first screen, and a row of bookmarks under the head stays in view and opens each part at its top.
 */
test.use({ viewport: { width: 390, height: 844 } });

const PAGES = [
  ['deeds', 'Дела', '.panel.attacks'],
  ['skills', 'Навыки', '.skills'],
  ['bag', 'Вещи', '.panel.purse'],
  ['diary', 'Дневник', '.story-of'],
] as const;

const box = async (page: Page, selector: string) => {
  const found = await page.locator(selector).first().boundingBox();
  if (!found) throw new Error(`no ${selector}`);
  return found;
};
const bookmarks = (page: Page) => page.locator('.p-tabs button:visible');
async function openSheet(page: Page, hero: string): Promise<void> {
  await notesRead(page);
  await page.goto(`/#player-lighthouse-${hero}`);
  await expect(page.locator('.weapon').first()).toBeVisible();
  await expect(page.locator('.p-welcome')).toHaveCount(0);
}
/** The bookmarks stand on one line, each a full target, none past the screen's edge or another. */
async function onOneLine(page: Page): Promise<void> {
  const boxes = await bookmarks(page).evaluateAll((buttons: Element[]) =>
    buttons.map((button) => {
      const at = button.getBoundingClientRect();
      const whole = button.scrollWidth <= button.clientWidth;
      return { top: Math.round(at.top), left: at.left, right: at.right, height: at.height, whole };
    }),
  );
  expect(boxes).toHaveLength(PAGES.length);
  expect(new Set(boxes.map((at) => at.top)).size).toBe(1);
  boxes.forEach((at, i) => {
    expect(at.whole).toBe(true);
    expect(at.height).toBeGreaterThanOrEqual(40);
    expect(at.left).toBeGreaterThanOrEqual((boxes[i - 1]?.right ?? 0) - 1);
    expect(at.right).toBeLessThanOrEqual(391);
  });
}

test('the first screen holds the hit points and the attacks; the bookmarks stay and open each part', async ({
  page,
}) => {
  await openSheet(page, 'asya');
  const dice = await box(page, '.player-dice');
  for (const first of ['.p-name h1', '.vial', '.cond-open', '.panel.attacks']) {
    const at = await box(page, first);
    expect(at.y, first).toBeGreaterThanOrEqual(0);
    expect(at.y + at.height, first).toBeLessThanOrEqual(dice.y);
  }
  // A caster's spells begin on the first screen too, before the class's features and the rests.
  expect((await box(page, '.spell-book h2')).y).toBeLessThan(dice.y);
  const order = await page
    .locator('.p-page[data-of="deeds"] > .panel')
    .evaluateAll((panels: Element[]) =>
      panels.map((panel) => [...panel.classList].filter((name) => name !== 'panel').join(' ')),
    );
  expect(order).toEqual(['attacks', 'spell-book', 'features', 'rests']);

  await expect(bookmarks(page)).toHaveText(PAGES.map(([, word]) => word));
  await onOneLine(page);

  // Far down a page the head and the bookmarks are where they were, and the next one opens at its top.
  const head = await box(page, '.p-tabs');
  for (const [name, word, part] of [...PAGES.slice(1), PAGES[0]]) {
    await page.locator('.sheet').evaluate((sheet) => {
      sheet.scrollTop = sheet.scrollHeight;
    });
    expect((await box(page, '.p-tabs')).y).toBe(head.y);
    await expect(page.locator('.hp-now')).toBeInViewport();
    await bookmarks(page).filter({ hasText: word }).click();
    await expect(page.locator(`.p-tabs [data-page="${name}"]`)).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    await expect(page.locator('.p-page:visible')).toHaveCount(1);
    const offset = (await box(page, part)).y - (head.y + head.height);
    expect(offset, part).toBeGreaterThanOrEqual(-1);
    expect(offset, part).toBeLessThan(120);
  }
});

test('words wider than the line leave every bookmark within the screen', async ({ page }) => {
  // Wider letters stand for a wider system font or larger text: an Android maker's font, a setting.
  await page.addInitScript(() => {
    addEventListener('DOMContentLoaded', () => {
      const wide = document.createElement('style');
      wide.textContent = '.p-tabs button { letter-spacing: 0.2em; }';
      document.head.append(wide);
    });
  });
  await openSheet(page, 'asya');
  await onOneLine(page);
});

test('one press brings a caster to the class’s features and to the rests', async ({ page }) => {
  await openSheet(page, 'asya');
  for (const [word, part] of [
    ['Умения', '.panel.features h2'],
    ['Отдых', '.panel.rests h2'],
  ] as const) {
    // From the top of the page, where its bookmark opens it.
    await leaf(page, 'deeds');
    await page.locator('.player').getByRole('button', { name: word, exact: true }).click();
    await expect(page.locator(part)).toBeInViewport();
  }
});
