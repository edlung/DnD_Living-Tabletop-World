import { expect, type Page } from '@playwright/test';

import { press, seen, still } from './the-book.ts';

/** How the journeys write a story of the master's own (ADR 0124): what a hand does with the pen. */

/** A blank book from the shelf, open at its first page with the pen ready. */
export async function blankBook(page: Page, title: string): Promise<string[]> {
  const errors: string[] = [];
  page.on('pageerror', (error) => {
    if (!/\/relay\/\S+ due to access control checks/.test(error.message))
      errors.push(error.message);
  });
  await page.goto('/#start');
  await seen(page, '[data-k="row-own"] a[href="#start-new"]').first().click();
  await page.locator('[data-blank="title"]').fill(title);
  await expect(page.locator('.blank-cover .tome b')).toHaveText(title);
  await page.locator('[data-act="begin"]').click();
  await expect(page.locator('.bk .wr')).toBeVisible();
  await still(page);
  return errors;
}

/** Words into a field of the open page: `scene::aloud` is that of the scene that lies open. */
export async function pen(page: Page, field: string, words: string): Promise<void> {
  const [of = '', key = '', name = ''] = field.split(':');
  const at = seen(page, `[data-pen^="${of}:${key}"][data-pen$=":${name}"]`).first();
  await at.fill(words);
  await expect(at).toHaveValue(words);
}

/** The next thing that happens in the scene. */
export const add = (page: Page, kind: string): Promise<void> =>
  press(page, `[data-act="pen-add"][data-kind="${kind}"]`);

/** Takes something of the library that lies on the right page. */
export async function take(page: Page, n = 0): Promise<void> {
  await expect(page.locator('.wr-pick [data-act="pen-take"]').first()).toBeVisible();
  await page.locator('.wr-pick [data-act="pen-take"]').nth(n).click();
  await still(page);
}

/** The place of the open scene. */
export async function placeHere(page: Page, n = 0): Promise<void> {
  await press(page, '.leaf.l [data-act="pen-pick"][data-what="place"]');
  await take(page, n);
}

/** An evening ready to be played: a place, somebody who speaks, a check, a letter, a fight. */
export async function writeEvening(page: Page): Promise<void> {
  await pen(page, 'night::title', 'Туман на мосту');
  await pen(page, 'night::aloud', 'Дорога вывела вас к мосту, которого нет на карте.');
  await press(page, '.turn.next');
  await placeHere(page);
  await pen(page, 'scene::title', 'Трактир у переправы');
  await pen(page, 'scene::aloud', 'Все столы заняты, и никто не поднимает головы.');
  await add(page, 'say');
  await take(page);
  await pen(page, 'line:say:text', 'Мост открыт до полуночи.');
  await add(page, 'roll');
  await pen(page, 'line:roll:text', 'Разглядеть, кто сидит за дальним столом');
  await press(page, '[data-act="pen-trial"][data-dc="15"]');
  await add(page, 'letter');
  await pen(page, 'line:letter:name', 'Записка под кружкой');
  await pen(page, 'line:letter:text', 'Не пейте. Он знает ваши имена.');
  await add(page, 'fight');
  await take(page);
  await press(page, '[data-act="pen-pick"][data-what="foe"]');
  await take(page);
  await press(page, '[data-act="pen-foe"][data-by="1"]');
  await pen(page, 'line:fight:name', 'Те, кто за дальним столом');
}

/** The pen laid down: the page is read as every other. */
export async function layDown(page: Page): Promise<void> {
  await press(page, '.run-pen');
  await expect(page.locator('.story .st').first()).toBeVisible();
}

/** The words of the open scene, over all its pages: how many it takes is a matter of the window. */
export async function sceneWords(page: Page): Promise<string> {
  let words = '';
  for (let i = 0; i < 6; i += 1) {
    words += ` ${(await page.locator('.leaf.l .story').innerText()).replace(/\s+/g, ' ')}`;
    await press(page, '.turn.next');
    // A scene's name stands over its first page: this one is the next leaf.
    if (await page.locator('.scenehead').count()) break;
  }
  await press(page, '.turn.back');
  return words;
}

export const storyId = (page: Page): Promise<string> =>
  page.evaluate(() => location.hash.replace(/^#dm-/, ''));
