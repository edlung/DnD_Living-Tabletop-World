import { expect, test, type Locator } from '@playwright/test';

import { leafTo, tableOf, toPage } from './evening-steps.ts';
import { begin, fight, openBook, press, seen, tab } from './the-book.ts';

/**
 * A face is painted close to the upper edge of its picture. The right page cut 16 % off the top and laid
 * the rest out as a band as wide as the page: Ильма of «Последний перевозчик» stood there from the nose
 * down (found 2026-12-26). Nothing is cut at the top of a face or a figure, and the plate of whoever
 * speaks is never wider than twice its height: of all who speak in the library, nobody then loses the
 * forehead or the eyes.
 */
test.use({ contextOptions: { reducedMotion: 'reduce' }, serviceWorkers: 'block' });

/** How the frame cuts a picture: the pixels lost above, and how wide the frame is for its height. */
const cutOf = (picture: Locator): Promise<{ above: number; shape: number }> =>
  picture.evaluate(async (img: HTMLImageElement) => {
    await img.decode();
    const [w, h] = [img.offsetWidth, img.offsetHeight];
    const scale = Math.max(w / img.naturalWidth, h / img.naturalHeight);
    const share = parseFloat(getComputedStyle(img).objectPosition.split(' ')[1] ?? '');
    return { above: ((img.naturalHeight * scale - h) * share) / 100, shape: w / h };
  });

/** Every such picture in view shows its upper edge. */
async function wholeAbove(pictures: Locator): Promise<void> {
  await expect(pictures.first()).toBeVisible();
  for (const picture of await pictures.all())
    expect((await cutOf(picture)).above).toBeLessThan(0.5);
}

/** The longest name under a plate in the library («Карнавал Заводных Масок»): it makes the plate wider. */
const LONGEST = 'Голос Бляма из медных труб';

for (const [width, height] of [
  [1440, 900],
  [1280, 720],
  [1024, 768],
  [768, 1024],
  [390, 844],
] as const)
  test(`the right page shows the whole face of whoever speaks: ${width}×${height}`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height });
    const errors = await openBook(page);
    await toPage(page, 9, 3);
    const step = '.story .st.k-enter:has(.who:text-is("Мастер Ильер")) .open';
    await leafTo(page, step);
    await press(page, step);
    const plate = seen(page, '.plate.of-person');
    const caption = plate.locator('figcaption');
    await expect(caption).toHaveText('Мастер Ильер');
    for (const name of ['Мастер Ильер', LONGEST]) {
      await caption.evaluate((x, text) => {
        x.textContent = text;
      }, name);
      const { above, shape } = await cutOf(plate.locator('> img'));
      expect(above, name).toBeLessThan(0.5);
      expect(shape, name).toBeLessThan(2.02);
      const room = await plate.evaluate((figure: HTMLElement) => {
        const card = figure.parentElement as HTMLElement;
        const words = figure.querySelector('figcaption') as HTMLElement;
        const left = figure.offsetLeft - card.offsetLeft;
        const right = card.offsetWidth - left - figure.offsetWidth;
        return { left, right, spills: words.scrollWidth - words.clientWidth };
      });
      expect(room.left, `${name}: inside the page`).toBeGreaterThanOrEqual(0);
      expect(Math.abs(room.left - room.right), `${name}: in the middle`).toBeLessThan(2);
      expect(room.spills, `${name}: the name fits`).toBeLessThanOrEqual(0);
    }
    expect(errors).toEqual([]);
  });

test('faces and figures keep their foreheads on the page of the table and on the TV', async ({
  page,
}) => {
  const errors = await openBook(page);
  await begin(page);
  await tab(page, 'table');
  await wholeAbove(page.locator('.plates .is-face img'));
  await tab(page, 'story');
  await fight(page);
  const tv = await tableOf(page);
  await wholeAbove(tv.locator('.tv-words .tents img'));
  expect(errors).toEqual([]);
});
