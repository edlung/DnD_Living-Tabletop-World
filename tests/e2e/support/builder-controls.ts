import { expect, type Locator, type Page } from '@playwright/test';

export async function checkSelectArrow(select: Locator) {
  await expect
    .poll(() =>
      select.evaluate((el) => {
        const style = getComputedStyle(el);
        const inset = Number(style.backgroundPositionX.match(/([\d.]+)px/)?.[1]);
        const width = parseFloat(style.backgroundSize);
        return (
          style.appearance === 'none' &&
          style.backgroundImage !== 'none' &&
          inset >= 12 &&
          width >= 10 &&
          parseFloat(style.paddingInlineEnd) >= inset + width + 7.9
        );
      }),
    )
    .toBe(true);
}

export async function checkStepPicker(picker: Locator) {
  await expect(picker).toBeInViewport({ ratio: 1 });
  const fits = await picker.evaluate((element) => {
    if (!(element instanceof HTMLSelectElement)) return false;
    const label = element.selectedOptions[0]?.text;
    const canvas = document.createElement('canvas').getContext('2d');
    if (!label || !canvas) return false;
    const style = getComputedStyle(element);
    canvas.font = `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
    const available =
      element.clientWidth -
      parseFloat(style.paddingInlineStart) -
      parseFloat(style.paddingInlineEnd);
    return canvas.measureText(label).width <= available && element.options.length === 7;
  });
  expect(fits).toBe(true);
  await checkSelectArrow(picker);
}

export async function checkNameFocus(page: Page, field: Locator) {
  for (const [width, height] of [
    [320, 568],
    [390, 844],
    [568, 320],
    [768, 1024],
    [1440, 900],
  ] as const) {
    await page.setViewportSize({ width, height });
    await field.scrollIntoViewIfNeeded();
    await field.focus();
    await expect(field).toBeFocused();
    const fits = await field.evaluate((el) => {
      const scroll = el.closest('.builder-body')?.getBoundingClientRect();
      const box = el.getBoundingClientRect(),
        style = getComputedStyle(el);
      const ring = Math.max(0, parseFloat(style.outlineWidth) + parseFloat(style.outlineOffset));
      return (
        !!scroll &&
        style.outlineStyle !== 'none' &&
        parseFloat(style.outlineWidth) >= 2 &&
        box.left - ring >= scroll.left + 3 &&
        box.right + ring <= scroll.right - 3 &&
        box.top - ring >= scroll.top &&
        box.bottom + ring <= scroll.bottom
      );
    });
    expect(fits).toBe(true);
  }
}
