import { describe, expect, it } from 'vitest';

import type { Hero, Sheet } from './data.ts';
import { atLevel } from './levels.ts';
import { ownAsHero, type World } from './own-heroes.ts';
import { draftFor, gains, pressed, riseOf, risePage, riseWords } from './rise-page.ts';
import { grownTo } from './risen.ts';
import {
  featRefusal,
  mergeRises,
  readRise,
  readRises,
  riseLevels,
  risesOwed,
  type Rise,
} from './rises.ts';
import { initiative } from './sheet.ts';

const world: World = { level: 3, plain: false, magic: true, armed: true };
const book = { id: 'lighthouse', heroes: [], magic: true };
const hero = (build: string): Hero =>
  ownAsHero(
    book,
    { key: 'own-1', name: 'Соня', build, face: { book: 'lighthouse', hero: 'finn' } },
    world,
  );
const when = Date.now();
const rise = (more: Partial<Rise>): Rise => ({ at: 4, of: 'fighter', when, ...more });
const at = (one: Hero, level: number): Sheet => atLevel(one.sheet, level);

describe('the levels that ask', () => {
  it('are the class table’s, the fighter’s and the rogue’s own among them', () => {
    expect(riseLevels(at(hero('fighter-defender'), 3))).toEqual([]);
    expect(riseLevels(at(hero('fighter-defender'), 14))).toEqual([4, 6, 8, 12, 14]);
    expect(riseLevels(at(hero('cleric-healer'), 20))).toEqual([4, 8, 12, 16, 19]);
    expect(riseLevels(at(hero('rogue-scout'), 10))).toEqual([4, 8, 10]);
  });
  it('are owed until chosen for this class', () => {
    const sheet = at(hero('fighter-defender'), 6);
    expect(risesOwed(sheet)).toEqual([4, 6]);
    expect(risesOwed(sheet, [rise({ up: { str: 2 } })])).toEqual([6]);
    // Chosen while the hero was somebody else: it waits for that class to come back.
    expect(risesOwed(sheet, [rise({ of: 'wizard', up: { int: 2 } })])).toEqual([4, 6]);
  });
});

describe('the sheet grown', () => {
  it('counts what the abilities give: hit points at every level, the armour the hero wears', () => {
    const one = hero('fighter-defender');
    const before = grownTo(one, 4).sheet;
    const tough = grownTo(one, 4, [rise({ up: { con: 2 } })]).sheet;
    expect(tough.hitPoints.max).toBe(before.hitPoints.max + 4);
    expect(tough.armorClass).toBe(before.armorClass);
    // Mail takes nothing of Dexterity; a monk's bare skin does.
    const quick = grownTo(one, 4, [rise({ up: { dex: 2 } })]).sheet;
    expect(quick.armorClass).toBe(before.armorClass);
    const monk = hero('monk-open-hand');
    const swift = grownTo(monk, 4, [rise({ of: 'monk', up: { dex: 2 } })]).sheet;
    expect(swift.armorClass).toBe(grownTo(monk, 4).sheet.armorClass + 1);
  });
  it('leaves out what the level has not given yet, and begins anew from the bare sheet', () => {
    const one = hero('fighter-defender');
    const rises = [rise({ up: { str: 2 } })];
    expect(grownTo(one, 3, rises).sheet).toEqual(grownTo(one, 3).sheet);
    const up = grownTo(one, 4, rises);
    expect(up.sheet.abilities.str).toBe(one.sheet.abilities.str + 2);
    expect(grownTo(up, 4, rises).sheet).toEqual(up.sheet);
  });
  it('knows the feats: an alert hero is quicker by the proficiency bonus', () => {
    const one = hero('fighter-defender');
    const alert = grownTo(one, 4, [rise({ feat: 'alert' })]).sheet;
    expect(initiative(alert)).toBe(initiative(grownTo(one, 4).sheet) + 2);
    expect(featRefusal(alert, 'alert')).toBe('Уже есть.');
    expect(featRefusal(at(hero('cleric-healer'), 4), 'grappler')).toMatch(/Сила или Ловкость/);
  });
});

describe('a rise read from another device', () => {
  it('takes only what the page can write', () => {
    expect(readRise(rise({ up: { str: 2 } }))).toEqual(rise({ up: { str: 2 } }));
    expect(readRise(rise({ up: { str: 1, dex: 1 } }))).toEqual(rise({ up: { str: 1, dex: 1 } }));
    for (const bad of [
      null,
      rise({}),
      rise({ up: { str: 1 } }),
      rise({ up: { str: 2, dex: 2 } }),
      rise({ of: 'constructor', up: { str: 2 } }),
      { ...rise({}), feat: 'toString' },
      rise({ feat: 'skilled', skills: ['arcana', 'arcana', 'history'] }),
      rise({ feat: 'grappler', up: { con: 1 } }),
      rise({ at: 0, up: { str: 2 } }),
    ])
      expect(readRise(bad)).toBeNull();
    // A clock a week ahead does not hold its word for ever.
    expect(readRise(rise({ when: when + 7 * 86_400_000, up: { str: 2 } }))?.when).toBe(0);
  });
  it('holds one choice for a level of a class, the newer one', () => {
    const old = rise({ when: when - 5, up: { str: 2 } });
    const mine = rise({ up: { dex: 2 } });
    const mage = rise({ of: 'wizard', up: { int: 2 } });
    expect(mergeRises([old], [mine])).toEqual([mine]);
    expect(mergeRises([mine], [old])).toEqual([mine]);
    expect(readRises([mage, old, mine, 'x'])).toEqual([mine, mage]);
  });
});

describe('the page', () => {
  const one = grownTo(hero('fighter-defender'), 4);
  it('begins with the class’s main ability, and keeps the last two presses', () => {
    let draft = draftFor(one, [], 4);
    expect(draft.up).toEqual(['str', 'str']);
    draft = pressed(one, [], draft, 'up', 'con');
    expect(draft.up).toEqual(['str', 'con']);
    draft = pressed(one, [], draft, 'up', 'con');
    expect(riseOf(one, draft, when)).toEqual(rise({ up: { con: 2 } }));
    // A third press takes one back, and the page waits for it to be given.
    draft = pressed(one, [], draft, 'up', 'con');
    expect(draft.up).toEqual(['con']);
    expect(riseOf(one, draft, when)).toBeNull();
    expect(risePage(one, [], draft).text).toContain('Выберите ещё 1.');
  });
  it('says what becomes of the numbers, and that an odd point waits for the next', () => {
    const two = grownTo(one, 4, [rise({ up: { str: 2 } })]);
    expect(gains(one, one.sheet, two.sheet).join('; ')).toMatch(/Сила 1\d: бонус \+\d → \+\d/);
    const odd = grownTo(one, 4, [rise({ up: { str: 1, dex: 1 } })]);
    expect(gains(one, one.sheet, odd.sheet).join('; ')).toContain('бонус пока');
  });
  it('waits for three skills', () => {
    let draft = pressed(one, [], draftFor(one, [], 4), 'kind', 'skilled');
    expect(riseOf(one, draft, when)).toBeNull();
    expect(risePage(one, [], draft).text).toContain('Выберите ещё 3.');
    for (const id of ['arcana', 'history', 'stealth', 'nature'])
      draft = pressed(one, [], draft, 'skill', id);
    const made = riseOf(one, draft, when);
    expect(made?.skills).toEqual(['history', 'stealth', 'nature']);
    expect(made && riseWords(made)).toBe('Одарённый: История, Скрытность, Природа');
  });
  it('opens again on what was chosen', () => {
    const rises = [rise({ feat: 'grappler', up: { str: 1 } })];
    const draft = draftFor(grownTo(one, 4, rises), rises, 4);
    expect(draft).toMatchObject({ kind: 'grappler', grip: 'str' });
  });
});
