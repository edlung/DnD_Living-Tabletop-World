import { readFile } from 'node:fs/promises';

import { expect, test } from '@playwright/test';

import { calm, tvWindow, turns } from './fight-hand.ts';
import { waitForLinkedPhone } from './linked-phone.ts';
import { begin, heroCode, phoneAt, press, seen, tab, tool } from './the-book.ts';
import {
  add,
  blankBook,
  layDown,
  pen,
  placeHere,
  sceneWords,
  storyId,
  take,
  writeEvening,
} from './the-pen.ts';

/**
 * A story of the master's own (ADR 0124): a blank book from the shelf is written on its own pages with the
 * library's painted places, people and creatures, and is played as every other book.
 */
test.use(calm);

test('a blank book is written on its pages and reads as any other', async ({ page }) => {
  const errors = await blankBook(page, 'Мост через Полночь');
  await writeEvening(page);
  await layDown(page);
  await expect(page.locator('.scenehead')).toHaveText('Трактир у переправы');
  // The place lies on the right with its seal, the fight under it.
  await expect(page.locator('.leaf.r .plate .toTable')).toBeVisible();
  await expect(page.locator('.leaf.r .fights')).toContainText('Те, кто за дальним столом');
  const words = await sceneWords(page);
  expect(words).toContain('никто не поднимает головы.');
  expect(words).toContain('Мост открыт до полуночи.');
  expect(words).toMatch(/Мудрость \(Внимательность\), Сл\s15\./);
  expect(words).toContain('Записка под кружкой');

  // It is all there after the browser was closed: on the shelf under its own name too.
  await page.reload();
  await expect(page.locator('.leaf.l .where')).toHaveAttribute('title', /Трактир у переправы/);
  await tab(page, 'contents');
  await expect(page.locator('.leaf.r .tocs')).toContainText('Трактир у переправы');
  await page.goto('/#start');
  await expect(page.locator('[data-k="row-own"] .tome b')).toHaveText('Мост через Полночь');
  await page.locator('[data-k="row-own"] a.stand').click();
  await expect(page.locator('.title-leaf h1')).toHaveText('Мост через Полночь');
  expect(errors).toEqual([]);
});

test('an evening of it is played on the TV, on a far screen and on a phone', async ({
  page,
  context,
  browser,
}) => {
  const errors = await blankBook(page, 'Мост через Полночь');
  await writeEvening(page);
  await layDown(page);
  const id = await storyId(page);
  const tv = await tvWindow(context, id);

  // A screen of another device has no such book: it is told what lies on the table, and no more.
  await tab(page, 'table');
  await page.locator('.leaf.l [data-act="g-far"]').click();
  const slip = page.getByRole('dialog', { name: 'Телевизор на другом устройстве' });
  await slip.locator('[data-far="toggle"]').click();
  const address = (await slip.locator('.far-address').innerText()).trim();
  const other = await browser.newContext({
    viewport: { width: 1280, height: 720 },
    ...calm.contextOptions,
  });
  const far = await other.newPage();
  await far.goto(address.slice(address.indexOf('/#')));
  await expect(slip.getByRole('status')).toHaveText('Экранов на связи: 1.', { timeout: 20_000 });
  await slip.locator('[data-far="close"]').first().click();
  await expect(far.locator('.tv-words h1')).toHaveText('Мост через Полночь', { timeout: 20_000 });

  // The phone makes the sheet from the code, in the story's own binding.
  const phone = await phoneAt(browser, await heroCode(page), calm.contextOptions);
  await waitForLinkedPhone(phone);
  await expect(phone.locator('.p-head .arched img').first()).toHaveJSProperty('complete', true);

  await tab(page, 'gather');
  await begin(page);
  await expect(tv.locator('.tv-words h1')).toHaveText('Туман на мосту');
  await expect(far.locator('.tv-words h1')).toHaveText('Туман на мосту', { timeout: 15_000 });
  await press(page, '[data-act="g-next"]');
  await expect(page.locator('.scenehead')).toHaveText('Трактир у переправы');
  await press(page, '.leaf.r .toTable');
  await expect(tv.locator('.tv')).toHaveAttribute('data-view', 'scene');
  await expect(far.locator('.tv')).toHaveAttribute('data-view', 'scene', { timeout: 15_000 });
  // Whoever speaks comes to the table too: the far screen knows the name only from now on.
  await press(page, '.story .k-enter .open');
  const who = (await page.locator('.story .k-enter .who').innerText()).trim();
  await press(page, '.leaf.r .toTable');
  await expect(tv.locator('.tv-words')).toContainText(who);
  await expect(far.locator('.tv-words')).toContainText(who, { timeout: 15_000 });

  // The check of the line calls the table to it.
  await press(page, '.story .k-roll .open');
  await expect(page.locator('.leaf.r')).toContainText('Внимательность');
  await press(page, '[data-act="g-who"][data-key="*"]');
  await press(page, '[data-act="g-ask"]');
  await expect(phone.locator('.player')).toContainText('Внимательность', { timeout: 15_000 });

  // The letter comes to the phone, and the fight stands on every screen.
  await tool(page, 'give');
  await expect(page.locator('.leaf.r .note')).toContainText('Он знает ваши имена.');
  await tool(page, 'fight');
  await press(page, '[data-act="g-war"]');
  await expect(turns(page)).toHaveCount(6);
  await expect(tv.locator('.tv-words .tents li')).toHaveCount(6);
  await expect(far.locator('.tv-words .tents li')).toHaveCount(6, { timeout: 15_000 });
  await phone.locator('.p-tabs [data-page="field"]').click();
  await expect(phone.locator('.f-board .ground')).toHaveJSProperty('complete', true);
  await expect(phone.locator('.f-board .side-hostile img')).toHaveCount(2);
  expect(errors).toEqual([]);
  await phone.context().close();
  await other.close();
});

test('scenes and lines move, go and come back, and the marks go with them', async ({ page }) => {
  const errors = await blankBook(page, 'Мост через Полночь');
  await press(page, '.turn.next');
  await pen(page, 'scene::title', 'Первая');
  await add(page, 'do');
  await pen(page, 'line:do:text', 'Дождь усиливается');
  await add(page, 'do');
  await seen(page, '.wr-line.on [data-pen$=":text"]').fill('Гаснет фонарь');
  await press(page, '[data-act="pen-scene"]');
  await pen(page, 'scene::title', 'Вторая');
  await layDown(page).catch(() => undefined);
  await press(page, '.turn.back');
  await expect(page.locator('.scenehead')).toHaveText('Первая');
  // The second step was played; written in before it, another takes its number and not its mark.
  await press(page, '.story .st:nth-child(2) .tick');
  await expect(page.locator('.story .told')).toContainText('Гаснет фонарь');
  await press(page, '.run-pen');
  await pen(page, 'scene::aloud', 'Мост стоит в тумане.');
  await layDown(page);
  await expect(page.locator('.story .told')).toHaveCount(1);
  await expect(page.locator('.story .told')).toContainText('Гаснет фонарь');

  // A line taken out comes back.
  await press(page, '.run-pen');
  await press(page, '.wr-line:has-text("") .wr-mark');
  await press(page, '.wr-line.on [data-act="pen-drop"]');
  await expect(page.locator('.wr-line')).toHaveCount(1);
  await page.locator('.toast button', { hasText: 'Вернуть' }).click();
  await expect(page.locator('.wr-line')).toHaveCount(2);
  // So does a scene, long after the notice is gone: it lies in «Убранное».
  await page.locator('[data-act="pen-drop-scene"]').click();
  await expect(seen(page, '[data-pen$=":title"]')).toHaveValue('Вторая');
  await page.reload();
  await tab(page, 'contents');
  await expect(page.locator('.wr-scenes li')).toHaveCount(1);
  await page.locator('.wr-gone summary').click();
  await press(page, '.wr-gone [data-act="pen-back"]');
  await expect(seen(page, '[data-pen$=":title"]')).toHaveValue('Первая');
  await expect(page.locator('.wr-line')).toHaveCount(2);

  // The contents change the scenes' order, and the open scene stays the same one.
  await tab(page, 'contents');
  await expect(page.locator('.wr-scenes b')).toHaveText(['Первая', 'Вторая']);
  await press(page, '.wr-scenes li:first-child [data-act="pen-scene-move"][data-by="1"]');
  await expect(page.locator('.wr-scenes b')).toHaveText(['Вторая', 'Первая']);
  await tab(page, 'story');
  await expect(seen(page, '[data-pen$=":title"]')).toHaveValue('Первая');
  expect(errors).toEqual([]);
});

test('it is written in the hand too, a page at a time', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 700 });
  const errors = await blankBook(page, 'Мост через Полночь');
  await pen(page, 'night::aloud', 'Дорога вывела вас к мосту, которого нет на карте. '.repeat(9));
  await layDown(page);
  // Printed it takes more than one page; under the pen the next page is the next scene.
  await press(page, '.run-pen');
  await press(page, '.turn.next');
  await pen(page, 'scene::title', 'Трактир у переправы');
  await placeHere(page);
  // A picture taken leads back to the words, and a speaker to what they say.
  await expect(seen(page, '[data-pen$=":aloud"]')).toBeFocused();
  await add(page, 'say');
  await take(page);
  await expect(seen(page, '.wr-line.on [data-pen$=":text"]')).toBeFocused();
  // Whoever thinks better of a speaker leaves no empty line behind.
  await add(page, 'say');
  await press(page, '[data-act="pen-pick-off"]');
  await expect(page.locator('.wr-line')).toHaveCount(1);
  expect(errors).toEqual([]);
});

test('a story goes to another master in a file, without what the table did', async ({
  page,
  browser,
}) => {
  await blankBook(page, 'Мост через Полночь');
  await press(page, '.turn.next');
  await pen(page, 'scene::title', 'Трактир у переправы');
  await layDown(page).catch(() => undefined);
  await page.goto(`/#start-${await storyId(page)}`);
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.locator('[data-act="file"]').click(),
  ]);
  // WebKit on Linux writes the spaces of a name as underscores.
  expect(download.suggestedFilename().replaceAll('_', ' ')).toBe('Мост через Полночь.json');
  const file = await readFile(await download.path());

  const others = await browser.newContext();
  const shelf = await others.newPage();
  const sent = { name: 'story.json', mimeType: 'application/json', buffer: file };
  await shelf.goto('/#start-new');
  await shelf.locator('input[data-blank="file"]').setInputFiles(sent);
  await expect(shelf.locator('.title-leaf h1')).toHaveText('Мост через Полночь');
  // The drawer takes it too, and knows it again.
  await shelf.goto('/#start-drawer');
  await shelf.locator('input[data-x="add"]').setInputFiles(sent);
  await expect(shelf.locator('.drawer-sheet')).toContainText('уже стоит на вашей полке');
  await shelf.goto('/#start');
  await expect(shelf.locator('[data-k="row-own"] a.stand')).toHaveCount(1);
  await others.close();
  // Off the shelf only when it was said twice.
  await page.locator('[data-act="off"]').click();
  await page.locator('[data-act="off"]').click();
  await expect(page.locator('[data-k="row-own"]')).toContainText('Начать свою историю');
});
