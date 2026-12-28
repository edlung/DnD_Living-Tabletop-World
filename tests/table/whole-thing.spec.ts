import { expect, test, type Page } from '@playwright/test';
import sharp from 'sharp';

import { tableOf } from './evening-steps.ts';
import { begin, openBook, press, tool } from './the-book.ts';

/**
 * A thing of the story is seen whole on the TV (ADR 0129): its picture is square, the opening of the
 * altarpiece is wide and arched, and an umbrella shown from «Вручить» had no handle. The book's things
 * are given a grey square with a mark of its own colour near each corner; all four must be on the glass.
 */
test.use({ contextOptions: { reducedMotion: 'reduce' }, serviceWorkers: 'block' });

const SIDE = 640;
/** How far a mark stands from the picture's edges, and how large it is. */
const [FROM, MARK] = [58, 64];
const MARKS = {
  'the upper left': { left: FROM, top: FROM, background: '#ff00ff' },
  'the upper right': { left: SIDE - FROM - MARK, top: FROM, background: '#00ff00' },
  'the lower left': { left: FROM, top: SIDE - FROM - MARK, background: '#00ffff' },
  'the lower right': { left: SIDE - FROM - MARK, top: SIDE - FROM - MARK, background: '#0000ff' },
} as const;
type Corner = keyof typeof MARKS;

const square = async (): Promise<Buffer> =>
  sharp({ create: { width: SIDE, height: SIDE, channels: 3, background: '#808080' } })
    .composite(
      Object.values(MARKS).map(({ left, top, background }) => ({
        input: { create: { width: MARK, height: MARK, channels: 3, background } },
        left,
        top,
      })),
    )
    .png()
    .toBuffer();

/** Whose mark a point is: the lamps warm it, so only a strong colour counts. */
function markOf(r: number, g: number, b: number): Corner | null {
  const strong = (x: number, ...others: number[]) => others.every((y) => x > 90 && x > y * 1.7);
  if (strong(Math.min(r, b), g)) return 'the upper left';
  if (strong(g, r, b)) return 'the upper right';
  if (strong(Math.min(g, b), r)) return 'the lower left';
  return strong(b, r, g) ? 'the lower right' : null;
}

/** Each mark's width and height on the glass, looked for within the middle of the altarpiece. */
async function marksOn(tv: Page): Promise<Record<string, readonly [number, number]>> {
  const { data, info } = await sharp(await tv.screenshot())
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  const rows = new Map<Corner, Map<number, number>>();
  const columns = new Map<Corner, Map<number, number>>();
  const add = (all: typeof rows, corner: Corner, at: number) => {
    const line = all.get(corner) ?? new Map<number, number>();
    all.set(corner, line.set(at, (line.get(at) ?? 0) + 1));
  };
  for (let y = 0; y < info.height * 0.62; y += 1)
    for (let x = Math.round(info.width * 0.3); x < info.width * 0.7; x += 1) {
      const i = (y * info.width + x) * 3;
      const corner = markOf(data[i] ?? 0, data[i + 1] ?? 0, data[i + 2] ?? 0);
      if (!corner) continue;
      add(rows, corner, y);
      add(columns, corner, x);
    }
  // A line of a mark holds many of its points; a spark of the same colour elsewhere is no mark.
  const lines = (all: typeof rows, corner: Corner) =>
    [...(all.get(corner)?.values() ?? [])].filter((n) => n > 8).length;
  return Object.fromEntries(
    (Object.keys(MARKS) as Corner[]).map((corner) => [
      corner,
      [lines(columns, corner), lines(rows, corner)] as const,
    ]),
  );
}

test('a square picture of a thing stands whole under the arch', async ({ page }) => {
  await page.context().route('**/packs/lighthouse/book.json', async (route) => {
    const answer = await route.fetch();
    const book = (await answer.json()) as { items: Record<string, { img?: unknown }> };
    for (const item of Object.values(book.items))
      if (item.img) item.img = { src: 'img/square.png', thumb: 'img/square.png' };
    await route.fulfill({ response: answer, json: book });
  });
  const picture = await square();
  await page
    .context()
    .route('**/img/square.png', (route) =>
      route.fulfill({ contentType: 'image/png', body: picture }),
    );
  const errors = await openBook(page);
  await begin(page);
  const tv = await tableOf(page);
  await tv.setViewportSize({ width: 1280, height: 720 });
  await page.bringToFront();
  await tool(page, 'give');
  await page.locator('[data-k="give-things"] summary').click();
  await press(page, '[data-k="give-things"] [data-act="g-gift"]');
  await press(page, '.leaf.r .plate.of-thing [data-act="cast"]');
  await expect(tv.locator('.tv[data-view="item"]')).toBeVisible();
  await tv.bringToFront();
  // On a glass 720 points high the square is some 330 high, and a mark a tenth of it.
  await expect(async () => {
    for (const [corner, [wide, high]] of Object.entries(await marksOn(tv))) {
      expect(wide, `${corner} mark is as wide as it was painted`).toBeGreaterThan(26);
      expect(high, `${corner} mark is as high as it was painted`).toBeGreaterThan(26);
    }
  }).toPass();
  expect(errors).toEqual([]);
});
