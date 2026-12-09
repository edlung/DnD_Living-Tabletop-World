import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { deflateRawSync, inflateRawSync } from 'node:zlib';

import { expect, test } from '@playwright/test';

import { readPack } from '../../apps/table/src/packs/format.ts';
import { importedBook } from './imported-book.ts';

/**
 * The playtest of 2026-12-09, finding 7: a book that rolls no death saving throws says so in its
 * pack (`noDeathSaves`), and the card, the DM's fight and «Как вести игру» follow it — a hero at 0
 * hit points lies unconscious and rises with 1 when the fight ends.
 */
const crown = fileURLToPath(
  new URL('../../apps/table/packs-out/marrow-crown.ltwbook', import.meta.url),
);
const gentleId = 'test-gentle-crown';

test('the card of such a book shows the way up, not death saves', async ({ page }) => {
  const pack = await readPack(new Blob([await readFile(crown)]));
  const book = JSON.parse((await pack.file('book.json')?.text()) ?? '{}') as {
    heroes: { name: string; code: string }[];
  };
  const hero = book.heroes[0];
  if (!hero) throw new Error('no hero in the pack');
  // The hero's code as the builder writes it for a book with the setting.
  const code = JSON.parse(inflateRawSync(Buffer.from(hero.code, 'base64url')).toString()) as {
    book: Record<string, unknown>;
  };
  code.book = { ...code.book, id: gentleId, noDeathSaves: true };
  const link = deflateRawSync(JSON.stringify(code), { level: 9 }).toString('base64url');

  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(`/#hero-${link}`);
  await expect(page.locator('.hero-name-plate h1')).toHaveText(hero.name);
  const hp = Number(await page.locator('.hp-now').innerText());
  const minus = page.getByRole('button', { name: 'Минус хит' });
  for (let i = 0; i < hp; i += 1) await minus.click();
  await expect(page.locator('.hp-now')).toHaveText('0');

  const down = page.locator('.death');
  await expect(down).toHaveAttribute('data-state', 'resting');
  await expect(down).toContainText('спасброски от смерти не бросают');
  await expect(down.getByRole('button', { name: 'Бросить спасбросок' })).toHaveCount(0);
  await expect(down.getByRole('button', { name: 'Урон на нуле' })).toHaveCount(0);
  // Damage at 0 marks nothing.
  await minus.click();
  await expect(down).toHaveAttribute('data-state', 'resting');

  await page.getByRole('button', { name: 'Как играть' }).click();
  await expect(page.locator('.help-text')).toContainText('спасброски от смерти не бросают');
  await page.locator('.sheet-actions [data-p="sheet-close"]').click();

  await down.getByRole('button', { name: 'Бой кончился: встать с 1 хитом' }).click();
  await expect(page.locator('.hp-now')).toHaveText('1');
  await expect(page.locator('.death')).toHaveCount(0);
});

test('the DM’s fight and rules follow the book’s setting', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/');
  await page
    .locator('input[data-add]')
    .setInputFiles(await importedBook(gentleId, { noDeathSaves: true }));
  await expect(page.locator('.shelf-note')).toHaveText(/добавлена/);
  await page
    .locator(`.shelf-book[data-book="${gentleId}"]`)
    .getByRole('link', { name: 'Книга мастера' })
    .click();
  await expect(page.locator('.dm .spread')).toBeVisible();

  await page.locator('.bookmarks [data-act="contents"]').click();
  await page.locator('.toc.parts button', { hasText: 'Как вести игру' }).click();
  await expect(page.locator('.dm .page.right')).toContainText(
    'В этой книге спасброски от смерти не бросают',
  );

  await page.locator('.bookmark[data-part="fights"]').click();
  await page.getByRole('button', { name: 'Начать бой' }).first().click();
  await expect(page.locator('.spread.is-sheet .fsheet')).toBeVisible();
  await page
    .locator('.pip [data-act="pip-close"]')
    .click({ timeout: 2000 })
    .catch(() => null);

  // A hero with no phone is taken to 0: the slip says what follows in this book.
  await page.locator('.faces li.side-party .face').first().click();
  await expect(page.locator('.slip .slip-hp')).toContainText('ведёт мастер');
  await page.locator('.slip').getByRole('button', { name: 'Урон', exact: true }).click();
  for (const key of '99') await page.locator(`.keypad [data-key="${key}"]`).click();
  await page.locator('.keypad [data-key="ok"]').click();
  await expect(page.locator('.slip .slip-hp')).toContainText('0/');
  await expect(page.locator('.slip .slip-death')).toHaveText(
    'Без сознания: встанет после боя с 1 хитом',
  );

  // The fight ends: the book lifts the hero it keeps.
  await page.locator('[data-act="fight-end-ask"]').click();
  await page.locator('[data-act="fight-end"]').click();
  await expect(page.locator('.fsheet.is-summary')).toBeVisible();
  const kept = await page.evaluate(
    (id) => JSON.parse(localStorage.getItem(`ltw-table:herohp:${id}`) ?? '{}') as object,
    gentleId,
  );
  expect(Object.values(kept).map((hero) => (hero as { hp: number }).hp)).toContain(1);
  expect(Object.values(kept).map((hero) => (hero as { hp: number }).hp)).not.toContain(0);
});
