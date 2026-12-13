import { expect, type Locator } from '@playwright/test';

export async function revealBookmarks(book: Locator) {
  const picker = book.locator('.reading-picker');
  if ((await picker.isVisible()) && (await picker.getAttribute('aria-expanded')) === 'false')
    await picker.click();
}

export async function chooseBookPage(book: Locator, name: string) {
  await revealBookmarks(book);
  await book.locator('.folio-bookmarks').getByRole('button', { name, exact: true }).click();
}

/** Measure the painted binding, not just the outer section that holds it. */
export async function expectFullBook(book: Locator) {
  await expect
    .poll(() =>
      book.evaluate((section) => {
        const binding = section.querySelector('.dmb, .player-folio')?.getBoundingClientRect();
        const bar = section.querySelector('.reading-bar')?.getBoundingClientRect();
        const triggers = [
          ...section.querySelectorAll<HTMLElement>(
            '.reading-bar .reading-picker,.reading-bar .folio-bookmarks button,.reading-bar .dock-button,.reading-settings summary',
          ),
        ]
          .filter((el) => el.checkVisibility())
          .map((el) => el.getBoundingClientRect())
          .sort((a, b) => a.left - b.left);
        const reachable = triggers.every(
          (box, index) =>
            box.width >= 44 &&
            box.height >= 44 &&
            box.left >= (triggers[index - 1]?.right ?? 0) - 1 &&
            box.right <= innerWidth + 1,
        );
        return Boolean(
          reachable &&
          binding &&
          bar &&
          Math.abs(binding.left) <= 1 &&
          Math.abs(binding.top) <= 1 &&
          Math.abs(binding.right - innerWidth) <= 1 &&
          Math.abs(binding.bottom - innerHeight) <= 1 &&
          bar.top === binding.top &&
          bar.height <= 56 &&
          document.documentElement.scrollWidth === innerWidth,
        );
      }),
    )
    .toBe(true);
}
