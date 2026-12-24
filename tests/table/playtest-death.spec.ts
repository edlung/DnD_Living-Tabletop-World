import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { deflateRawSync, inflateRawSync } from 'node:zlib';

import { expect, test } from '@playwright/test';

import { readPack } from '../../apps/table/src/packs/format.ts';
import { endFight, figure, phoneHp, slip, startFight, typed } from './fight-hand.ts';
import { importedBook } from './imported-book.ts';
import { still, tab } from './the-book.ts';

/**
 * The playtest of 2026-12-09, finding 7: a book that rolls no death saving throws says so in its
 * pack (`noDeathSaves`), and the hero's sheet, the master's fight and the rules follow it — a hero
 * at 0 hit points lies unconscious and rises with 1 when the fight ends.
 */
const crown = fileURLToPath(
  new URL('../../apps/table/packs-out/marrow-crown.ltwbook', import.meta.url),
);
const gentleId = 'test-gentle-crown';

test('the sheet of such a book shows the way up, not death saves', async ({ page }) => {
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
  await expect(page.locator('.player h1')).toHaveText(hero.name);
  const now = page.locator('.hp-now');
  await phoneHp(page, 'damage', Number(await now.innerText()));
  await expect(now).toHaveText('0');

  const down = page.locator('.death');
  await expect(down).toHaveAttribute('data-state', 'resting');
  await expect(down).toContainText('спасброски от смерти не бросают');
  await expect(down.getByRole('button', { name: 'Бросить спасбросок' })).toHaveCount(0);
  await expect(down.getByRole('button', { name: 'Урон на нуле' })).toHaveCount(0);
  // Damage at 0 marks nothing.
  await phoneHp(page, 'damage', 1);
  await expect(down).toHaveAttribute('data-state', 'resting');

  await page.locator('.p-tabs [data-page="diary"]').click();
  await page.getByRole('button', { name: 'Как играть' }).click();
  await expect(page.locator('.help-text')).toContainText('спасброски от смерти не бросают');
  await page.locator('.sheet-actions [data-p="sheet-close"]').click();

  await page.locator('.p-tabs [data-page="deeds"]').click();
  await down.getByRole('button', { name: 'Бой кончился: встать с 1 хитом' }).click();
  await expect(now).toHaveText('1');
  await expect(page.locator('.death')).toHaveCount(0);
});

test('the master’s fight and rules follow the book’s setting', async ({ page }) => {
  await page.goto('/#start-drawer');
  await page
    .locator('input[data-x="add"]')
    .setInputFiles(await importedBook(gentleId, { noDeathSaves: true }));
  await expect(page.locator('.drawer-parts')).toContainText('стоит на полке');

  // A hero with no phone is taken to 0: the slip says what follows in this book.
  const errors = await startFight(page, gentleId);
  await figure(page, 'party').click();
  await expect(slip(page).locator('.slip-hp')).toContainText('ведёт мастер');
  await typed(page, 'damage', '99');
  await expect(slip(page).locator('.slip-hp b')).toHaveText(/^0\//);
  await expect(slip(page).locator('.slip-down')).toHaveText(
    'Без сознания: встанет после боя с 1 хитом',
  );
  await expect(slip(page).locator('.slip-death')).toHaveCount(0);

  // The fight ends: the book lifts the hero it keeps.
  await endFight(page);
  const kept = await page.evaluate(
    (id) => JSON.parse(localStorage.getItem(`ltw-table:herohp:${id}`) ?? '{}') as object,
    gentleId,
  );
  const left = Object.values(kept).map((hero) => (hero as { hp: number }).hp);
  expect(left).toContain(1);
  expect(left).not.toContain(0);

  await tab(page, 'rules');
  await still(page);
  await expect(page.locator('.bk .spread')).toContainText(
    'В этой книге герой лежит без сознания и встаёт после боя с 1 хитом',
  );
  expect(errors).toEqual([]);
});
