import { randomUUID } from 'node:crypto';

import type {
  AbilityDice,
  CharacterAbilityRolls,
  CharacterChoices,
  CharacterCreatedResponse,
  CharacterOptionsResponse,
  CharacterPreviewResponse,
  CharacterSheetResponse,
} from '@ltw/contracts';
import { countAbilityDice } from '@ltw/contracts';
import { describe, expect, it } from 'vitest';

import { get, post, ravenfordApp, seededEngine, TOKENS } from '../testing/ravenford-app.ts';
import { worldRolls } from '../dice/world-rolls.ts';

/**
 * The character builder over HTTP (docs/adr/0056-characters-from-the-srd.md §2): what it offers,
 * a preview, and a character made through the World Engine — by the DM for a player or to invite
 * one, by a seated player for themselves; never a player's actor in an answer.
 */
const BASE = '/campaigns/ravenford';

const fighter: CharacterChoices = {
  classId: 'fighter',
  speciesId: 'dwarf',
  backgroundId: 'soldier',
  abilities: {
    method: 'standard-array',
    base: { str: 15, dex: 13, con: 14, int: 8, wis: 12, cha: 10 },
  },
  increases: { plus2: 'str', plus1: 'con' },
  skills: ['acrobatics', 'perception'],
  moreSkills: [],
  expertise: [],
  tools: ['srd-dice-gaming-set'],
  languages: ['dwarvish', 'elvish'],
  equipment: { classOption: 'A', backgroundOption: 'A', picks: ['srd-dice-gaming-set'] },
  fightingStyle: 'defense',
  invocations: [],
  weaponMasteries: ['greatsword', 'flail', 'javelin'],
  cantrips: [],
  spells: [],
  spellbook: [],
};

describe('the character builder’s routes', () => {
  it('offers the twelve classes, the species, backgrounds and level 1 spells to the table', async () => {
    const app = await ravenfordApp();
    const options = (
      await get(app, `${BASE}/character-options`, TOKENS.player)
    ).json<CharacterOptionsResponse>();
    expect(options.classes).toHaveLength(12);
    expect(options.species).toHaveLength(9);
    expect(options.backgrounds.map((one) => one.name)).toEqual([
      'Acolyte',
      'Criminal',
      'Sage',
      'Soldier',
    ]);
    expect(options.originFeats).toHaveLength(4);
    expect(
      options.backgrounds.find((entry) => entry.backgroundId === 'acolyte')?.magicInitiateList,
    ).toBe('cleric');
    expect(
      options.backgrounds.find((entry) => entry.backgroundId === 'sage')?.magicInitiateList,
    ).toBe('wizard');
    expect(options.spells).toHaveLength(339);
    expect(options.levelFeats.map((one) => one.category)).toContain('Epic Boon');
    const wizard = options.classes.find((one) => one.classId === 'wizard');
    expect(wizard?.casting).toEqual({ ability: 'int', cantrips: 3, prepared: 4, slots: 2 });
    expect((await get(app, `${BASE}/character-options`, TOKENS.outsider)).statusCode).toBe(404);
  });

  it('previews the choices and names what does not hold', async () => {
    const app = await ravenfordApp();
    const preview = (
      await post(app, `${BASE}/characters/preview`, { choices: fighter }, TOKENS.dm)
    ).json<CharacterPreviewResponse>();
    expect(preview.problems).toEqual([]);
    // 10 + Con 15's +2 + Dwarven Toughness.
    expect(preview.sheet?.hitPoints.max).toBe(13);
    expect(preview.items.map((item) => item.catalogId)).toContain('srd-chain-mail');
    const wrong = (
      await post(
        app,
        `${BASE}/characters/preview`,
        { choices: { ...fighter, skills: ['arcana', 'perception'] } },
        TOKENS.dm,
      )
    ).json<CharacterPreviewResponse>();
    expect(wrong.problems.map((problem) => problem.field)).toEqual(['skills']);
    expect(wrong.sheet).toBeNull();
  });

  it('makes a character through the World Engine, worn armor counted, once per request', async () => {
    const app = await ravenfordApp();
    const requestId = randomUUID();
    const made = await post(
      app,
      `${BASE}/characters`,
      { requestId, name: 'Brunna Stonehand', choices: fighter },
      TOKENS.dm,
    );
    expect(made.statusCode).toBe(201);
    const { characterId } = made.json<CharacterCreatedResponse>();
    const again = await post(
      app,
      `${BASE}/characters`,
      { requestId, name: 'Brunna Stonehand', choices: fighter },
      TOKENS.dm,
    );
    expect(again.json<CharacterCreatedResponse>().characterId).toBe(characterId);
    const sheet = (
      await get(app, `${BASE}/entities/${characterId}/sheet?perspective=DM`, TOKENS.dm)
    ).json<CharacterSheetResponse>();
    // Chain Mail's 16; Defense's +1 is the rules' at a later stage.
    expect(sheet.sheet.armorClass).toBe(16);
    expect(sheet.sheet.feats).toEqual(['savage-attacker', 'defense']);
    expect(JSON.stringify(made.json())).not.toContain('dev-');
  });

  it('lets a seated player make their own character, never one for another', async () => {
    const app = await ravenfordApp();
    const own = await post(
      app,
      `${BASE}/characters`,
      { requestId: randomUUID(), name: 'Tamsin', choices: fighter },
      TOKENS.player,
    );
    expect(own.statusCode).toBe(201);
    const forAnother = await post(
      app,
      `${BASE}/characters`,
      {
        requestId: randomUUID(),
        name: 'Tamsin',
        choices: fighter,
        forPlayerOf: 'elowen-starwhisper',
      },
      TOKENS.player,
    );
    expect(forAnother.statusCode).toBe(403);
    const refused = await post(
      app,
      `${BASE}/characters`,
      {
        requestId: randomUUID(),
        name: 'Tamsin',
        choices: { ...fighter, fightingStyle: undefined },
      },
      TOKENS.player,
    );
    expect(refused.statusCode).toBe(422);
    expect(JSON.stringify(refused.json())).toContain('fightingStyle');
  });

  it('keeps six private, ordered throws through retries and uses their assigned values exactly once', async () => {
    const dice: [AbilityDice, AbilityDice, AbilityDice, AbilityDice, AbilityDice, AbilityDice] = [
      [1, 1, 6, 4],
      [6, 6, 6, 6],
      [1, 1, 1, 1],
      [2, 3, 5, 6],
      [4, 4, 4, 3],
      [2, 5, 3, 6],
    ];
    const sequence = dice.flat();
    let drawn = 0;
    const engine = await seededEngine(undefined, undefined, {
      next: () => Math.ceil((((sequence[drawn++ % sequence.length] ?? 1) - 1) * 2 ** 32) / 6),
    });
    drawn = 0;
    const app = await ravenfordApp(engine);
    const path = BASE + '/characters/ability-rolls';
    const read = async (who: string) => (await get(app, path, who)).json<CharacterAbilityRolls>();
    const { set } = await read(TOKENS.player);
    const cast = (index: number) => post(app, path, { set, index }, TOKENS.player);
    expect((await get(app, path, TOKENS.outsider)).statusCode).toBe(404);
    expect(
      (await post(app, path, { set, index: 0, faces: [6, 6, 6, 6] }, TOKENS.player)).statusCode,
    ).toBe(400);
    const pair = await Promise.all([cast(0), cast(0)]);
    const first = pair[0].json<CharacterAbilityRolls>();
    expect(first.rolls).toEqual([dice[0]]);
    expect(pair[1].json()).toEqual(first);
    expect((await cast(2)).statusCode).toBe(422);
    expect((await read(TOKENS.dm)).rolls).toEqual([]);
    const slots = [2, 0, 1, 5, 3, 4] as const;
    const choices: CharacterChoices = {
      ...fighter,
      abilities: { method: 'rolled', allocation: { set, slots: [...slots] } },
    };
    const preview = async (picked: CharacterChoices, who: string = TOKENS.player) =>
      (
        await post(app, BASE + '/characters/preview', { choices: picked }, who)
      ).json<CharacterPreviewResponse>();
    expect((await preview(choices)).sheet).toBeNull();
    // A rejected out-of-order command may draw entropy, but it never commits a throw.
    drawn = 4;
    for (let i = 1; i < 6; i++) expect((await cast(i)).statusCode).toBe(200);
    expect((await read(TOKENS.player)).rolls).toEqual(dice);
    expect(countAbilityDice(dice[0])).toEqual({ dropped: 0, total: 11 });
    const snapshot = await engine.load('ravenford');
    if (!snapshot) throw new Error('missing seeded campaign');
    const receipts = snapshot.history.filter((event) => event.type === 'CharacterAbilityRolled');
    expect(receipts).toHaveLength(6);
    expect(worldRolls(receipts, snapshot.state)).toEqual([]);
    const target = receipts[0];
    if (!target) throw new Error('missing recorded throw');
    expect(
      await engine.execute({
        commandId: randomUUID(),
        campaignId: 'ravenford',
        actor: { kind: 'user', actorId: 'dm-ravenford' },
        command: { type: 'UndoCommand', targetCommandId: target.causation.commandId },
      }),
    ).toMatchObject({ status: 'rejected', code: 'UNDO_NOT_SUPPORTED' });
    expect((await cast(6)).statusCode).toBe(400);
    expect((await preview(choices, TOKENS.dm)).sheet).toBeNull();
    expect(
      (
        await preview({
          ...choices,
          abilities: { method: 'rolled', allocation: { set, slots: [0, 0, 1, 2, 3, 4] } },
        })
      ).sheet,
    ).toBeNull();
    const expected = { str: 5, dex: 11, con: 19, int: 14, wis: 14, cha: 12 };
    const proposal = { requestId: randomUUID(), name: 'Lark', choices };
    expect((await preview(choices)).sheet?.abilities).toEqual(expected);
    const prior = drawn;
    const made = await post(app, BASE + '/characters', proposal, TOKENS.player);
    expect(made.statusCode).toBe(201);
    expect(drawn).toBe(prior);
    expect((await post(app, BASE + '/characters', proposal, TOKENS.player)).json()).toEqual(
      made.json(),
    );
    const id = made.json<CharacterCreatedResponse>().characterId;
    expect(
      (
        await get(app, `${BASE}/entities/${id}/sheet?perspective=DM`, TOKENS.dm)
      ).json<CharacterSheetResponse>().sheet.abilities,
    ).toEqual(expected);
    expect(await read(TOKENS.player)).toEqual({ set: id, rolls: [] });
    expect(
      (
        await post(
          app,
          BASE + '/characters',
          { ...proposal, requestId: randomUUID() },
          TOKENS.player,
        )
      ).statusCode,
    ).toBe(422);
    const undoCreation = (requestId: string) =>
      engine.execute({
        campaignId: 'ravenford',
        commandId: randomUUID(),
        actor: { kind: 'user', actorId: 'dm-ravenford' },
        command: { type: 'UndoCommand', targetCommandId: `characters.create.${requestId}` },
      });
    expect((await undoCreation(proposal.requestId)).status).toBe('accepted');
    expect(await read(TOKENS.player)).toEqual({ set, rolls: dice });
    const again = { ...proposal, requestId: randomUUID() };
    const remake = await post(app, BASE + '/characters', again, TOKENS.player);
    expect(remake.statusCode).toBe(201);
    const nextSet = remake.json<CharacterCreatedResponse>().characterId;
    expect((await post(app, path, { set: nextSet, index: 0 }, TOKENS.player)).statusCode).toBe(200);
    expect(await undoCreation(again.requestId)).toMatchObject({
      status: 'rejected',
      code: 'UNDO_UNSAFE',
    });
  });
});
