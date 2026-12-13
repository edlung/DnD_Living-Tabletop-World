import { expect as baseExpect, type Locator } from '@playwright/test';

import { expectAccessible } from './support/axe.ts';
import { checkNameFocus, checkSelectArrow } from './support/builder-controls.ts';
import { test } from './support/journey.ts';
import { enterWorld, TOKENS } from './support/session.ts';
import { openCharacter, openSheet } from './support/shell.ts';
import { SIGN_IN_CAMPAIGNS, SIGN_IN_ORIGIN, WORDS, joinAsDm } from './support/sign-in.ts';

/**
 * The character builder (docs/adr/0056-characters-from-the-srd.md §2): the DM makes a level 1
 * Dwarf Fighter, a Soldier, step by step; each step is marked while its choices do not hold; the
 * World Engine makes her with her gear worn, and the invitation form offers her to a player. A
 * Russian table reads the builder in Russian.
 */
const expect = baseExpect.configure({ timeout: 15_000 });

const next = (dialog: Locator) => dialog.getByRole('button', { name: 'Next', exact: true }).click();

test('the DM makes a level 1 character step by step and may invite a player to her', async ({
  browser,
}) => {
  test.setTimeout(120_000);
  const dm = await (await browser.newContext({ baseURL: SIGN_IN_ORIGIN })).newPage();
  await joinAsDm(dm, SIGN_IN_CAMPAIGNS.builder);
  await openSheet(dm, 'Players');
  const sheet = dm.locator('#sheet-players');
  await sheet.getByRole('button', { name: 'Make a character', exact: true }).click();
  const dialog = dm.getByRole('dialog', { name: 'Make a character' });
  await expect(dialog.getByRole('radio', { name: /^Fighter/ })).toBeVisible();

  await dialog.getByRole('radio', { name: /^Fighter/ }).click();
  await expect(dialog).toContainText('Second Wind');
  await expectAccessible(dm, 'the builder’s class step');
  await next(dialog);
  await dialog.getByRole('radio', { name: /^Dwarf/ }).click();
  await dialog.getByRole('radio', { name: /^Soldier/ }).click();
  // Common and two standard languages (SRD 5.2.1).
  const languages = dialog.getByRole('group', { name: /^Languages beside Common/ });
  for (const language of ['Dwarvish', 'Giant'])
    await languages.getByLabel(language, { exact: true }).check();
  await next(dialog);
  // The standard array as offered; Strength and Constitution raised by the Soldier.
  await expect(dialog.getByLabel('Strength', { exact: true })).toHaveValue('15');
  const strength = dialog.getByLabel('Strength', { exact: true });
  await checkSelectArrow(strength);
  await strength.selectOption('14');
  await expect(dialog.getByLabel('Dexterity', { exact: true })).toHaveValue('15');
  await strength.selectOption('15');
  await next(dialog);

  const skills = dialog.getByRole('group', { name: /^Class skills/ });
  await skills.getByLabel('Acrobatics', { exact: true }).check();
  await skills.getByLabel('Perception', { exact: true }).check();
  await expect(skills.getByLabel('History', { exact: true })).toBeDisabled();
  await dialog
    .getByRole('group', { name: /^Tools/ })
    .getByLabel('Dice (Gaming Set)')
    .check();
  await dialog.getByRole('group', { name: 'Fighting style' }).getByLabel('Defense').check();
  const masteries = dialog.getByRole('group', { name: /^Weapon Mastery/ });
  for (const weapon of ['Greatsword', 'Flail', 'Javelin'])
    await masteries.getByLabel(weapon, { exact: true }).check();
  await expectAccessible(dm, 'the builder’s skills step');
  await next(dialog);
  await dialog
    .getByLabel('Gaming Set', { exact: true })
    .selectOption({ label: 'Dice (Gaming Set)' });
  const diceSet = dialog.getByLabel('Gaming Set', { exact: true });
  const selectedSet = await diceSet.inputValue();
  const classKit = dialog.getByRole('group', { name: 'From your class' });
  for (const label of [/^B\b/, /^A\b/]) {
    await classKit.getByRole('radio', { name: label }).check();
    await expect(diceSet).toHaveValue(selectedSet);
  }
  await next(dialog);
  await expect(dialog).toContainText('Your class casts no spells at level 1.');
  await next(dialog);

  // Every step holds: the summary shows her numbers; the World Engine makes her.
  await expect(dialog.locator('.builder-nav-open')).toHaveCount(0);
  await expect(dialog).toContainText('Chain Mail');
  const name = dialog.getByLabel('Name', { exact: true });
  const submit = dialog.getByRole('button', { name: 'Make the character', exact: true });
  await name.fill('Brunna Stonehand');
  await checkNameFocus(dm, name);
  const steps = dialog.locator('.builder-nav-step');
  await steps.first().click();
  await dialog.getByRole('radio', { name: /^Fighter/ }).click();
  await steps.last().click();
  await expect(name).toHaveValue('Brunna Stonehand');
  await expect(submit).toBeEnabled();
  // A fresh change invalidates the old preview immediately. A temporary failure is recoverable.
  await dm.route('**/characters/preview', (route) => route.abort(), { times: 1 });
  await steps.nth(3).click();
  await skills.getByLabel('Acrobatics', { exact: true }).uncheck();
  await steps.last().click();
  await expect(submit).toBeDisabled();
  await dialog.getByRole('button', { name: 'Try again' }).click();
  await dialog
    .getByRole('group', { name: 'Choices to finish' })
    .getByRole('button', { name: 'Skills' })
    .click();
  await skills.getByLabel('Acrobatics', { exact: true }).check();
  await steps.last().click();
  await expect(submit).toBeEnabled();
  await expect(name).toHaveValue('Brunna Stonehand');
  await expectAccessible(dm, 'the builder’s last step');
  // The World Engine has saved the first submission, but the browser never received its reply.
  const attempts: string[] = [];
  await dm.route('**/characters', async (route) => {
    attempts.push(route.request().postData() ?? '');
    if (attempts.length === 1) {
      const result = await route.fetch();
      expect(result.status()).toBe(201);
      await route.abort();
    } else await route.continue();
  });
  await name.press('Enter');
  const retry = dialog.getByRole('button', { name: 'Retry creation' });
  await expect(retry).toBeEnabled();
  await expect(name).toBeDisabled();
  await retry.click();
  await expect(
    sheet.getByRole('status').filter({ hasText: 'Brunna Stonehand is made.' }),
  ).toBeVisible();
  await expect(dialog).toBeHidden();
  expect(attempts).toHaveLength(2);
  expect(attempts[1]).toBe(attempts[0]);
  await expect(
    sheet
      .getByLabel('Character', { exact: true })
      .locator('option', { hasText: 'Brunna Stonehand' }),
  ).toHaveCount(1);
});

test('a step whose choices do not hold is marked, and a Russian table reads it in Russian', async ({
  browser,
}) => {
  test.setTimeout(120_000);
  // The sign-in screen speaks the browser's language; the table, the campaign's.
  const context = await browser.newContext({ baseURL: SIGN_IN_ORIGIN, locale: 'ru-RU' });
  const dm = await context.newPage();
  await joinAsDm(dm, SIGN_IN_CAMPAIGNS.builderRu, 0, WORDS.ru);
  await openSheet(dm, 'Игроки');
  await dm.getByRole('button', { name: 'Создать персонажа', exact: true }).click();
  const dialog = dm.getByRole('dialog', { name: 'Создать персонажа' });
  await dialog.getByRole('radio', { name: /^Волшебник/ }).click();
  await dialog.getByRole('button', { name: 'Далее', exact: true }).click();
  await dialog.getByRole('radio', { name: /^Эльф/ }).click();
  await dialog.getByRole('radio', { name: /^Мудрец/ }).click();
  // The Elf's lineage is not chosen yet: the Origin step is marked, with the problem in Russian.
  await expect(dialog.locator('.builder-nav-open').first()).toBeVisible();
  await expect(dialog).toContainText('Выберите одно из: Дроу, Высший эльф, Лесной эльф');
  await expectAccessible(dm, 'the Russian builder');
  // A translated background still prescribes the SRD spell list. An unfinished feat can be previewed.
  await dialog.getByRole('radio', { name: /^Прислужник/ }).click();
  const steps = dialog.locator('.builder-nav-step');
  await steps.nth(5).click();
  const feat = dialog.getByRole('group', { name: 'Посвящённый в магию', exact: true });
  const ownCantrips = feat.getByRole('group', { name: /заговор/i });
  const firstCantrip = ownCantrips.getByRole('checkbox').first();
  const partial = dm.waitForResponse(
    (r) => r.url().endsWith('/characters/preview') && r.request().method() === 'POST',
  );
  await firstCantrip.check();
  expect((await partial).status()).toBe(200);
  await expect(feat.getByRole('radiogroup')).toHaveCount(0);
  await expect(ownCantrips).toContainText('Священное пламя');
  await steps.nth(2).click();
  await dialog.getByRole('radio', { name: 'Покупка очков' }).check();
  for (const ability of ['Сила', 'Ловкость', 'Телосложение'])
    await dialog.getByLabel(ability, { exact: true }).selectOption('15');
  const intelligence = dialog.getByLabel('Интеллект', { exact: true });
  await expect(intelligence.locator('option[value="9"]')).toBeDisabled();
  await dialog.getByLabel('Сила', { exact: true }).selectOption('14');
  await expect(intelligence.locator('option[value="9"]')).toBeEnabled();
});

test('a player makes another character of their own from the character dialog', async ({
  page,
}) => {
  test.setTimeout(120_000);
  await enterWorld(page, TOKENS.player, 'ui-builder-player');
  const overview = await openCharacter(page, 'Overview');
  await overview.getByRole('button', { name: 'Make a character', exact: true }).click();
  const dialog = page.getByRole('dialog', { name: 'Make a character' });
  await dialog.getByRole('radio', { name: /^Rogue/ }).click();
  await next(dialog);
  await dialog.getByRole('radio', { name: /^Halfling/ }).click();
  await dialog.getByRole('radio', { name: /^Criminal/ }).click();
  // A Rogue's third language may be a rare one; Thieves' Cant is hers already.
  const languages = dialog.getByRole('group', { name: /^Languages beside Common/ });
  for (const language of ['Halfling', 'Elvish', 'Undercommon (rare)'])
    await languages.getByLabel(language, { exact: true }).check();
  await expect(languages.getByLabel('Thieves’ Cant (rare)', { exact: true })).toHaveCount(0);
  await next(dialog);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await dialog.getByRole('radio', { name: 'Roll 4d6' }).click();
  const cast = dialog.getByRole('button', { name: /^Throw 4d6/ });
  const totals: number[] = [];
  for (let i = 0; i < 6; i++) {
    await cast.click();
    await expect(dialog.locator('.ability-bank li:not([data-empty])')).toHaveCount(i + 1);
    const row = dialog.locator('.ability-equation');
    const faces = (await row.locator('span, del').allTextContents()).map(Number);
    const discarded = Math.min(...faces);
    await expect(row.locator('del')).toHaveText(String(discarded));
    const sum = faces.reduce((a, b) => a + b, 0) - discarded;
    await expect(row.locator('strong')).toHaveText(String(sum));
    totals.push(sum);
    if (i === 0) {
      await expect(dialog.getByRole('button', { name: 'Next', exact: true })).toBeDisabled();
      await dialog.getByRole('button', { name: 'Back', exact: true }).click();
      await next(dialog);
      await expect(dialog.locator('.ability-equation strong')).toHaveText(String(sum));
    }
  }
  await dialog.getByRole('button', { name: 'Assign scores', exact: true }).click();
  const selects = dialog.locator('.ability-assignments select');
  for (let i = 0; i < 6; i++) await selects.nth(i).selectOption(String(i));
  await selects.first().selectOption('1');
  await expect(selects.nth(1)).toHaveValue('0');
  await expect(dialog.getByRole('status').filter({ hasText: '6 of 6 assigned' })).toBeVisible();
  await next(dialog);
  const skills = dialog.getByRole('group', { name: /^Class skills/ });
  for (const skill of ['Acrobatics', 'Athletics', 'Deception', 'Insight'])
    await skills.getByLabel(skill, { exact: true }).check();
  const expertise = dialog.getByRole('group', { name: /^Expertise/ });
  for (const skill of ['Stealth', 'Acrobatics'])
    await expertise.getByLabel(skill, { exact: true }).check();
  const masteries = dialog.getByRole('group', { name: /^Weapon Mastery/ });
  for (const weapon of ['Dagger', 'Shortsword'])
    await masteries.getByLabel(weapon, { exact: true }).check();
  for (let step = 0; step < 3; step += 1) await next(dialog);
  await expect(dialog.locator('.builder-nav-open')).toHaveCount(0);
  await expect(dialog.locator('.builder-summary')).toContainText(`Strength ${String(totals[1])} (`);
  await dialog.getByLabel('Name', { exact: true }).fill('Pip Underbough');
  await dialog.getByRole('button', { name: 'Make the character', exact: true }).click();
  await expect(
    overview.getByRole('status').filter({ hasText: 'Pip Underbough is made.' }),
  ).toBeVisible();
  // The new character is the player's: the perspective control offers her.
  await page.keyboard.press('Escape');
  const perspective = page.getByLabel('Perspective', { exact: true });
  const pip = perspective.locator('option', { hasText: 'Pip Underbough' });
  await expect(pip).toHaveCount(1);
  // Her sheet knows her languages: Common, those chosen and the Rogue's own Thieves' Cant.
  await perspective.selectOption((await pip.getAttribute('value')) ?? '');
  const skillsTab = await openCharacter(page, 'Skills');
  await expect(
    skillsTab.getByRole('region', { name: 'Origin, tools and languages' }),
  ).toContainText('Common, Halfling, Elvish, Undercommon, Thieves’ Cant');
});

test('the DM awards experience and grants a level; the player takes it with an improvement', async ({
  browser,
}) => {
  test.setTimeout(120_000);
  const dm = await (await browser.newContext()).newPage();
  await enterWorld(dm, TOKENS.dm, 'ui-builder-levels');
  await openSheet(dm, 'Party');
  const award = dm.getByRole('region', { name: 'Experience' });
  await award.getByLabel('Experience points', { exact: true }).fill('600');
  await award.getByRole('button', { name: 'Award, divided evenly' }).click();
  await expect(award.getByRole('status')).toContainText('XP to each.');
  // Her card on the Party sheet opens her sheet.
  await dm
    .locator('.party-list > li')
    .filter({ hasText: 'Elowen Starwhisper' })
    .getByRole('button', { name: 'Sheet' })
    .click();
  const dmOverview = await openCharacter(dm, 'Overview');
  await dmOverview.getByRole('button', { name: 'Grant a level to take' }).click();
  await expect(dmOverview.getByText('A level is granted to take.')).toBeVisible();

  const player = await (await browser.newContext()).newPage();
  await enterWorld(player, TOKENS.player, 'ui-builder-levels');
  const overview = await openCharacter(player, 'Overview');
  const levels = overview.getByRole('region', { name: 'Experience and levels' });
  // 600 among the four: 150 each; her next level at the table's 195,000.
  await expect(levels).toContainText('150 XP; level 16 at 195,000 XP.');
  await expect(levels).toContainText('Levels granted by the DM to take: 1.');
  await levels.getByRole('button', { name: 'Take level 16' }).click();
  const dialog = player.getByRole('dialog', { name: 'Level 16' });
  await expect(dialog.getByLabel('Class', { exact: true })).toHaveValue('ranger');
  await expect(dialog).toContainText('This level gives: Ability Score Improvement.');
  await dialog
    .getByLabel('Take', { exact: true })
    .selectOption({ label: 'Ability Score Improvement' });
  const scores = dialog.getByRole('group', { name: /^\+2 to one, or \+1 to two/ });
  await scores.getByLabel('Wisdom', { exact: true }).check();
  await scores.getByLabel('Constitution', { exact: true }).check();
  await expectAccessible(player, 'taking a level');
  await dialog.getByRole('button', { name: 'Take the level' }).click();
  await expect(levels.getByText('Level 16 is taken.')).toBeVisible();
  await expect(player.getByRole('dialog').first()).toContainText('Ranger 8');
});
