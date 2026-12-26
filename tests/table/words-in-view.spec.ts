import { expect, test, type Page } from '@playwright/test';

import { keptTable, toPage } from './evening-steps.ts';
import { calm } from './fight-hand.ts';
import { importedBook, importedId, putOnShelf } from './imported-book.ts';
import { begin, openBook, press, tab, tool } from './the-book.ts';

/**
 * The words round a page can be read (found 2026-12-26 on an iPad held upright): the faces of the party
 * lie over none at its foot, and by candle light the links at its head stand out from the dark paper.
 */
test.use({ ...calm, serviceWorkers: 'block' });

/** The words of the small table a face or a hand lies over, and those that end before their end. */
const hidden = (page: Page): Promise<string[]> =>
  page.locator('.spread > .leaf.l > .lfoot').evaluate((foot) => {
    const out: string[] = [];
    const range = document.createRange();
    const over = [...foot.querySelectorAll('.glance-glass, .party button, .turn')]
      .map((x) => [x, x.getBoundingClientRect()] as const)
      .filter(([, r]) => r.width > 0);
    const page = foot.getBoundingClientRect();
    for (const line of foot.querySelectorAll('.glance-words > *')) {
      range.selectNodeContents(line);
      const at = range.getBoundingClientRect();
      if (line.scrollWidth > line.clientWidth) out.push(`${line.textContent}: cut`);
      for (const [x, r] of over)
        if (
          Math.min(r.right, at.right) - Math.max(r.left, at.left) > 0.5 &&
          Math.min(r.bottom, at.bottom) - Math.max(r.top, at.top) > 0.5
        )
          out.push(`${line.textContent}: under ${x.getAttribute('aria-label') ?? x.className}`);
    }
    // Nobody stands beyond the page or on a neighbour.
    const faces = over.filter(([x]) => x.closest('.party')).map(([, r]) => r);
    faces.forEach((r, i) => {
      if (r.left < page.left - 0.5 || r.right > page.right + 0.5)
        out.push(`face ${String(i + 1)}: out`);
      if (r.width < 24) out.push(`face ${String(i + 1)}: ${String(r.width)} px`);
      const next = faces[i + 1];
      if (next && next.left < r.right) out.push(`face ${String(i + 1)}: over the next`);
    });
    return out;
  });

/** Four of the table's own beside the book's four: any size from three to eight. */
const guests = ['Рыжая Соня', 'Том Бочка', 'Ингрид Заря', 'Осип Лось'].map((name, i) => ({
  ...{ key: `own-${String(i + 1)}`, name, build: 'cleric-healer' },
  face: { book: 'lighthouse', hero: 'tess' },
}));

test('three to eight heroes leave the small table its words on a tablet', async ({ page }) => {
  await keptTable(page, { 'ownheroes:lighthouse': { next: 5, list: guests } });
  await page.setViewportSize({ width: 1024, height: 768 });
  const errors = await openBook(page);
  await begin(page);
  for (const size of [3, 4, 5, 6, 7, 8]) {
    await tab(page, 'gather');
    await press(page, `.seat-count [data-size="${String(size)}"]`);
    await toPage(page, 1, 1);
    await expect(page.locator('.lfoot .party li')).toHaveCount(size);
    for (const [width, height] of [
      [701, 900],
      [768, 1024],
      [900, 1100],
      [901, 1100],
      [1024, 768],
      [1100, 700],
    ] as const) {
      await page.setViewportSize({ width, height });
      await expect
        .poll(() => hidden(page), { message: `${String(size)} heroes at ${String(width)} px` })
        .toEqual([]);
    }
  }
  expect(errors).toEqual([]);
});

/** The least contrast of every word at the head of the pages with the pixels it stands on. */
async function pale(page: Page): Promise<string[]> {
  const words = await page.locator('.leaf > .run').evaluateAll((heads) =>
    heads.flatMap((head) =>
      [...head.children].flatMap((x) => {
        const line = x.querySelector('span') ?? x;
        const range = document.createRange();
        range.selectNodeContents(line);
        const [a, b] = [range.getBoundingClientRect(), x.getBoundingClientRect()];
        const leaf = (head.parentElement ?? head).getBoundingClientRect();
        const left = Math.max(a.left, b.left);
        const width = Math.min(a.right, b.right, leaf.right) - left;
        return width > 1
          ? [
              {
                words: x.textContent.trim(),
                ink: getComputedStyle(line).color,
                clip: { x: left, y: a.top, width, height: a.height },
              },
            ]
          : [];
      }),
    ),
  );
  expect(words.length).toBeGreaterThan(1);
  // The paper alone: the same page with the letters and the metal of its corners taken off.
  const bare = await page.addStyleTag({
    content: `.run, .run * { color: transparent !important; text-decoration-color: transparent !important }
      .run .gl, .corner { visibility: hidden }`,
  });
  const out: string[] = [];
  for (const { words: text, ink, clip } of words) {
    const paper = (await page.screenshot({ clip })).toString('base64');
    const least = await page.evaluate(
      async ([png, color]) => {
        const picture = new Image();
        picture.src = `data:image/png;base64,${png}`;
        await picture.decode();
        const canvas = document.createElement('canvas');
        canvas.width = picture.width;
        canvas.height = picture.height;
        const glass = canvas.getContext('2d');
        if (!glass) throw new Error('No canvas');
        glass.drawImage(picture, 0, 0);
        const { data } = glass.getImageData(0, 0, canvas.width, canvas.height);
        const part = (x: number) => (x <= 10.31 ? x / 3294.6 : ((x / 255 + 0.055) / 1.055) ** 2.4);
        const light = (r = 0, g = 0, b = 0) =>
          0.2126 * part(r) + 0.7152 * part(g) + 0.0722 * part(b) + 0.05;
        const letters = light(...(color.match(/[\d.]+/g) ?? []).map(Number));
        let worst = Infinity;
        for (let i = 0; i < data.length; i += 4) {
          const ground = light(data[i], data[i + 1], data[i + 2]);
          worst = Math.min(worst, Math.max(letters, ground) / Math.min(letters, ground));
        }
        return worst;
      },
      [paper, ink] as const,
    );
    if (least < 4.5) out.push(`${text}: ${least.toFixed(2)}`);
  }
  await bare.evaluate((style) => {
    (style as Element).remove();
  });
  return out;
}

for (const [name, id] of [
  ['a pale book', 'lighthouse'],
  ['a dark book', importedId],
] as const)
  test(`by candle light the words at the head of a page can be read: ${name}`, async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    if (id === importedId) await putOnShelf(page, await importedBook());
    const errors = await openBook(page, id);
    await begin(page);
    await tab(page, 'table');
    await press(page, '[data-act="night"]');
    await expect(page.locator('.dm')).toHaveAttribute('data-night', 'on');
    expect(await pale(page), 'the table').toEqual([]);
    await toPage(page, 1, 1);
    expect(await pale(page), 'a scene the table is not at').toEqual([]);
    for (const [width, height] of [
      [768, 1024],
      [390, 844],
    ] as const) {
      await page.setViewportSize({ width, height });
      expect(await pale(page), `a scene at ${String(width)} px`).toEqual([]);
    }
    // The links over the board begin by the fold, where the paper rises to the light.
    await page.setViewportSize({ width: 1440, height: 900 });
    await tool(page, 'fight');
    await press(page, '[data-act="g-war"]');
    await expect(page.locator('.leaf.r .run [data-act="fight-log"]')).toBeVisible();
    expect(await pale(page), 'a fight').toEqual([]);
    expect(errors).toEqual([]);
  });
