import { expect, test } from '@playwright/test';

import {
  acting,
  calm,
  closeThrow,
  drag,
  endFight,
  figure,
  round,
  slip,
  startFight,
  strike,
  turns,
  tvWindow,
  typed,
} from './fight-hand.ts';
import { press, seen, tool } from './the-book.ts';

/**
 * Offline Stages 1250 and 1340 (ADR 0078): a fight at the table. Laid out from the book, it takes
 * both pages and goes to the TV — the figures, whose turn, the last line, never a hit point. The book
 * suggests and the master decides: an attack against armour class, damage in one press, a number
 * typed, a condition with rounds, a creature joining; ended, its table of blows; put away, the fight
 * is ready again.
 */
test.use(calm);

/** Hit points in the two ways the book writes them. */
const HIT_POINTS = /\d+\s*(?:\/|из)\s*\d+/;

test('a fight over both pages and on the TV: blows against armour class, a condition', async ({
  page,
  context,
}) => {
  const tv = await tvWindow(context);
  const errors = await startFight(page);
  tv.on('pageerror', (error) => errors.push(error.message));

  const figures = await turns(page).count();
  expect(figures).toBeGreaterThan(2);
  await expect(acting(page)).toHaveCount(1);
  await expect(page.locator('.board [data-token]')).toHaveCount(figures);
  const words = tv.locator('.tv-words');
  const onTv = words.locator('.tents li');
  await expect(onTv).toHaveCount(figures);
  await expect(words.locator('.tents .now')).toHaveCount(1);
  await expect(words).toContainText('Раунд 1');
  await expect(tv.locator('.tv')).not.toContainText(HIT_POINTS);

  // A hero's attack the player said aloud: typed, a target, the outcome against armour class.
  await figure(page, 'party').click();
  await typed(page, 'attack', '20');
  await expect(slip(page).locator('h3')).toHaveText('Атака 20: по кому?');
  await slip(page).locator('.target-btn.side-hostile').first().click();
  await expect(slip(page).locator('.verdict')).toContainText(/Попадание|Критическое/);
  await typed(page, 'hit', '3');
  await slip(page).locator('[data-act="fight-apply"]').click();
  await expect(slip(page).locator('.slip-done')).toHaveText('Снято: 3 хита.');
  await expect(words.locator('.slip')).toContainText('попадает по цели');
  await expect(tv.locator('.tv')).not.toContainText(HIT_POINTS);

  // A foe's attack: the book rolls it and says the outcome.
  await slip(page).locator('[data-act="fight-idle"]').last().click();
  await figure(page, 'hostile').click();
  await slip(page).locator('[data-act="fight-attack"]').first().click();
  await strike(page, slip(page).locator('.target-btn.side-party').first());
  await slip(page).locator('.slip-back').click();

  // A condition for two rounds: on the slip, on the board, said on the TV.
  await figure(page, 'hostile').click();
  await slip(page).locator('[data-act="fight-conditions"]').click();
  await slip(page).locator('[data-rounds="2"]').click();
  await slip(page).locator('[data-condition="prone"]').click();
  await expect(slip(page).locator('.cond-chip')).toContainText('Сбит с ног');
  await expect(page.locator('.board .token.is-marked em')).toHaveText('Сбит с ног');
  await expect(words.locator('.slip')).toContainText('сбит с ног (2 р.)');
  expect(errors).toEqual([]);
});

test('a creature joins, a condition runs out, and the fight outlives a reload to its end', async ({
  page,
  context,
}) => {
  const tv = await tvWindow(context);
  const errors = await startFight(page);
  const figures = await turns(page).count();
  const words = tv.locator('.tv-words');
  const onTv = words.locator('.tents li');
  await expect(onTv).toHaveCount(figures);
  await figure(page, 'hostile').click();
  await slip(page).locator('[data-act="fight-conditions"]').click();
  await slip(page).locator('[data-rounds="2"]').click();
  await slip(page).locator('[data-condition="prone"]').click();
  await expect(page.locator('.board .token.is-marked')).toHaveCount(1);

  await press(page, '[data-act="fight-join-open"]');
  await slip(page).locator('[data-act="fight-join"][data-kind="foe"]').first().click();
  await expect(turns(page)).toHaveCount(figures + 1);
  await expect(onTv).toHaveCount(figures + 1);
  for (let i = 0; i < 40 && (await round(page)) !== 3; i += 1)
    await press(page, '[data-act="fight-next"]');
  expect(await round(page)).toBe(3);
  await expect(words).toContainText('Раунд 3');
  await expect(page.locator('.board .token.is-marked')).toHaveCount(0);
  await page.reload();
  await expect(turns(page)).toHaveCount(figures + 1);
  expect(await round(page)).toBe(3);

  // The end: the table of blows, then the fight is ready again and the TV back at the place.
  await expect(await endFight(page)).toHaveCount(figures + 1);
  await expect(page.locator('.leaf.l .tool')).toContainText('Раундов: 3');
  await expect(onTv).toHaveCount(0);
  await press(page, '[data-act="fight-close"]');
  await expect(page.locator('.story .st').first()).toBeVisible();
  await tool(page, 'fight');
  await expect(seen(page, '[data-act="g-war"]')).toHaveText('Разложить поле');
  expect(errors).toEqual([]);
});

test('a figure moved next to its target is in reach; one far away is said first', async ({
  page,
}) => {
  await startFight(page);
  await figure(page, 'hostile').click();
  const foe = page.locator('.board [data-token].is-picked');
  await slip(page).locator('[data-act="fight-attack"]').first().click();
  const target = slip(page).locator('.target-btn.side-party').first();
  await expect(target).toContainText('не достаёт');
  await target.click();
  await expect(slip(page).locator('.slip-warn')).toContainText('не в досягаемости');

  // Next to the hero: one square to its right.
  const hero = page.locator('.board [data-token].side-party').first();
  const [to, square] = await Promise.all([
    hero.boundingBox(),
    page.locator('.board').evaluate((board) => {
      const cells = Number(
        board.querySelector<HTMLElement>('.token')?.style.getPropertyValue('--cells'),
      );
      return board.getBoundingClientRect().width / cells;
    }),
  ]);
  if (!to) throw new Error('no figures');
  await drag(page, foe, { x: to.x + to.width / 2 + square, y: to.y + to.height / 2 });
  // «5 фт» exactly: «15 фт» also contains it.
  await expect(target.locator('small')).toHaveText(/^5 фт/);
  await expect(page.locator('.board .cell.reach')).not.toHaveCount(0);
  await target.click();
  await expect(slip(page).locator('.slip-warn')).toHaveCount(0);
  await closeThrow(page);
  await expect(slip(page).locator('.verdict')).toBeVisible();
});

test('a condition can be read on the TV for as long as it lasts', async ({ page, context }) => {
  const tv = await tvWindow(context);
  await startFight(page);
  await figure(page, 'hostile').click();
  await slip(page).locator('[data-act="fight-conditions"]').click();
  await slip(page).locator('[data-rounds="none"]').click();
  await slip(page).locator('[data-condition="frightened"]').click();
  await expect(slip(page).locator('.cond-chip')).toContainText('Испуган');
  // Another event takes the place of the line that said it: the figure still wears the word.
  await figure(page, 'party').click();
  await slip(page).locator('[data-act="fight-concentrate"]').click();
  await expect(tv.locator('.tv-words .slip')).not.toContainText('испуган');
  await expect(tv.locator('.tv-words .tents .side-hostile').first()).toContainText(/испуган/i);
  await figure(page, 'hostile').click();
  await slip(page).locator('[data-act="fight-uncondition"]').click();
  await expect(tv.locator('.tv-words .tents')).not.toContainText(/испуган/i);
});
