import { expect, type Locator, type Page } from '@playwright/test';
import { playerControlIssues } from './lighthouse-controls.ts';
import { chooseBookPage, expectFullBook, revealBookmarks } from './lighthouse-reading.ts';

/** The gear and its whole menu stay reachable even above an open page of the book. */
async function checkSettingsSpacing(player: Page) {
  const settings = player.locator('.player-settings');
  const trigger = settings.locator('summary');
  await expect(player.locator('.topbar .live-badge')).toHaveCount(0);
  await expect(trigger).toHaveAccessibleName('Настройки стола');
  const gaps = await trigger.evaluate((el) => {
    const header = el.closest('.reading-bar');
    const glyph = el.querySelector('.glyph')?.getBoundingClientRect();
    const tools = header?.querySelector('.reading-dock')?.getBoundingClientRect();
    if (!header || !glyph || !tools) throw new Error('Missing binding controls');
    const bar = header.getBoundingClientRect();
    const box = el.getBoundingClientRect();
    return {
      above: box.top - bar.top,
      below: bar.bottom - parseFloat(getComputedStyle(header).borderBottomWidth) - box.bottom,
      right: bar.right - box.right,
      besideTools: box.left - tools.right,
      centeredY: Math.abs(glyph.top - box.top - (box.bottom - glyph.bottom)),
      centeredX: Math.abs(glyph.left - box.left - (box.right - glyph.right)),
      width: box.width,
      height: box.height,
    };
  });
  expect(gaps.above).toBeGreaterThanOrEqual(2);
  expect(gaps.below).toBeCloseTo(gaps.above, 0);
  expect(Math.min(gaps.besideTools, gaps.right)).toBeGreaterThanOrEqual(4);
  expect(gaps.centeredY).toBeLessThan(1);
  expect(gaps.height).toBeGreaterThanOrEqual(44);
  expect(gaps.width).toBe(44);
  expect(gaps.centeredX).toBeLessThan(1);

  await trigger.press('Enter');
  const menu = settings.locator('.session-controls');
  await expect(menu).toBeVisible();
  const fits = await menu.evaluate((el) => {
    const box = el.getBoundingClientRect();
    const header = el.closest('.reading-bar')?.getBoundingClientRect();
    const button = el.closest('details')?.querySelector('summary')?.getBoundingClientRect();
    if (!header || !button) return false;
    return (
      box.top >= header.bottom + 4 &&
      box.bottom <= innerHeight - 8 &&
      box.left >= 8 &&
      box.right <= innerWidth - 8 &&
      Math.abs(box.right - button.right) <= 4
    );
  });
  expect(fits).toBe(true);
  await menu.getByRole('combobox').click({ trial: true });
  await player.keyboard.press('Escape');
  await expect(menu).toBeHidden();
  await expect(trigger).toBeFocused();
}

/** An element may pass toBeInViewport while the actions panel covers its text or steals a tap. */
async function checkBookTabs(book: Locator) {
  await expect
    .poll(() =>
      book.locator('.folio-bookmarks button').evaluateAll((buttons) => {
        return buttons
          .filter((button) => {
            const box = button.getBoundingClientRect();
            const glyph = button.querySelector('.glyph')?.getBoundingClientRect();
            if (
              !glyph ||
              glyph.width < 16 ||
              glyph.height < 16 ||
              glyph.top < box.top ||
              glyph.bottom > box.bottom
            )
              return true;
            const label = button.querySelector('span:not(.glyph)');
            if (!label) return true;
            const range = document.createRange();
            range.selectNodeContents(label);
            const text = range.getBoundingClientRect();
            const taps = [
              [0.1, 0.5],
              [0.5, 0.1],
              [0.9, 0.5],
              [0.5, 0.9],
            ] as const;
            return (
              box.height < 44 ||
              box.width < 44 ||
              text.left < box.left + 4 ||
              text.right > box.right - 4 ||
              text.top < box.top ||
              text.bottom > box.bottom ||
              taps.some(
                ([x, y]) =>
                  !button.contains(
                    document.elementFromPoint(box.left + box.width * x, box.top + box.height * y),
                  ),
              )
            );
          })
          .map((button) => ({ label: button.textContent, viewport: [innerWidth, innerHeight] }));
      }),
    )
    .toEqual([]);
}

export async function checkPlayerBookmarks(player: Page, book: Locator) {
  for (const [width, height, label] of [
    [320, 568, 'Дневник'],
    [390, 844, 'Место'],
    [768, 1024, 'Герой'],
    [1440, 900, 'Герой'],
  ] as const) {
    await player.setViewportSize({ width, height });
    await expectFullBook(book);
    await checkSettingsSpacing(player);
    await revealBookmarks(book);
    await checkBookTabs(book);
    await chooseBookPage(book, label);
    await expect(book.locator('.folio-bookmarks [aria-current="page"]')).toHaveText(label);
    await expect(player.locator('.player-dock button')).toHaveCount(1);
    await expect.poll(() => player.evaluate(playerControlIssues)).toEqual([]);
  }
  await player.setViewportSize({ width: 390, height: 844 });
  await chooseBookPage(book, 'Герой');
}

export async function checkMapSpacing(player: Page, field: Locator) {
  const strip = player.locator('.stage--battle .initiative');
  await expect
    .poll(() =>
      strip
        .locator('.initiative-name')
        .evaluateAll(
          (names) =>
            names.length > 0 && names.every((el) => el.clientHeight + 2 >= el.scrollHeight),
        ),
    )
    .toBe(true);
  await expect
    .poll(() =>
      field.evaluate((el) => {
        const map = el.querySelector('.board-plane')?.getBoundingClientRect();
        const frame = el.querySelector('.board-viewport')?.getBoundingClientRect();
        const tools = [...el.querySelectorAll('.board-controls button')];
        return (
          !!map &&
          !!frame &&
          map.width + 2 >= frame.width &&
          map.height + 2 >= frame.height &&
          tools.length > 0 &&
          tools.every((tool) => {
            const box = tool.getBoundingClientRect();
            return box.width >= 44 && box.height >= 44;
          })
        );
      }),
    )
    .toBe(true);
  const arrows = player.locator('.stage--battle .initiative-arrows button:enabled');
  await expect
    .poll(() =>
      strip.evaluate((list) => {
        const band = list.closest('.initiative-band');
        const button = band?.querySelector('.initiative-arrows button:enabled');
        const fits = list.getBoundingClientRect().right <= innerWidth + 1;
        return fits && list.scrollWidth > list.clientWidth && button?.getClientRects().length
          ? null
          : {
              screen: innerWidth,
              viewport: list.clientWidth,
              content: list.scrollWidth,
              canPage: !!button,
            };
      }),
    )
    .toBeNull();
  const panels = player.getByRole('button', { name: 'Панели боя', exact: true });
  const clear = await panels.evaluate((el) => {
    const stage = el.closest('.stage--battle');
    const band = stage?.querySelector('.initiative-band')?.getBoundingClientRect();
    const arrows = stage?.querySelector('.initiative-arrows')?.getBoundingClientRect();
    const first = stage?.querySelector('.initiative-entry')?.getBoundingClientRect();
    if (!band || !arrows || !first) return false;
    const box = el.getBoundingClientRect();
    return (
      box.top - band.top >= 8 &&
      band.right - box.right >= 8 &&
      box.left - arrows.right >= 8 &&
      first.top - box.bottom >= 8
    );
  });
  expect(clear).toBe(true);
  await panels.click({ trial: true });
  const before = await strip.evaluate((el) => el.scrollLeft);
  await arrows.first().click();
  await expect.poll(() => strip.evaluate((el) => el.scrollLeft)).not.toBe(before);
}
