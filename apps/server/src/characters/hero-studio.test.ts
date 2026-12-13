import { randomUUID } from 'node:crypto';
import Fastify from 'fastify';
import sharp from 'sharp';
import { describe, expect, it, vi } from 'vitest';
import { outputResponse } from '@ltw/ai';
import type { KernelCommand, CharacterChoices, CharacterCreatedResponse } from '@ltw/contracts';
import { InMemoryEventStore, WorldEngine, SequentialIds, SteppingClock } from '@ltw/domain';
import { InMemoryAssetContentStore } from '../assets/content-store.ts';
import { InMemoryNoteStore } from '../notes/note-store.ts';
import { registerCharacterRoutes } from '../http/routes/character-routes.ts';
import { registerCharacterCreationRoutes } from './creation-routes.ts';
import { registerStudioRoutes } from './studio-routes.ts';
import { characterBuilder } from './builder-port.ts';
import { MemoryStudio } from './studio-store.ts';
import { openAiPortrait, HERO_IMAGE_MODEL } from '../images/hero-portrait.ts';
import { Secret } from '../platform/config/config.ts';
import { get, post, testAiGateway, testProvider } from '../testing/ravenford-app.ts';

const input = {
  name: 'Ива',
  species: 'Эльф',
  vocation: 'Воин',
  origin: 'Гавань',
  appearance: 'Зелёный плащ',
  idea: 'Пропавшее письмо',
};
const choices: CharacterChoices = {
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
const png = () =>
  sharp({ create: { width: 32, height: 32, channels: 3, background: '#315653' } })
    .png()
    .toBuffer();
describe('private Lighthouse character studio', () => {
  it('reserves before contacting direct OpenAI, sends only visual traits, normalizes a WebP and settles the reservation', async () => {
    const picture = await png(),
      ledger = {
        reserve: vi.fn().mockResolvedValueOnce('ceiling').mockResolvedValue('reserved'),
        settle: vi.fn(),
      };
    const send = vi
      .fn<typeof fetch>()
      .mockResolvedValue(
        new Response(JSON.stringify({ data: [{ b64_json: picture.toString('base64') }] })),
      );
    const artist = openAiPortrait(new Secret('test-only'), ledger, send);
    expect(await artist('table', randomUUID(), input)).toBe('budget');
    expect(send).not.toHaveBeenCalled();
    const result = await artist('table', randomUUID(), input);
    expect(typeof result).toBe('object');
    if (typeof result === 'object')
      expect((await sharp(result.bytes).metadata()).format).toBe('webp');
    const [url, opts] = send.mock.calls[0] ?? [];
    if (typeof opts?.body !== 'string') throw Error('Expected JSON request body');
    expect(url).toBe('https://api.openai.com/v1/images/generations');
    expect(JSON.parse(opts.body)).toMatchObject({
      model: HERO_IMAGE_MODEL,
      n: 1,
      size: '1024x1024',
    });
    expect(opts.body).toContain(input.appearance);
    expect(opts.body).not.toContain(input.idea);
    expect(opts.body).not.toContain(input.name);
    expect(ledger.settle).toHaveBeenCalledWith(
      expect.any(String),
      expect.objectContaining({ outcome: 'generated' }),
    );
  });
  it('reuses a paid click, isolates drafts, and saves the selected edition once through the real creation route', async () => {
    const engine = new WorldEngine({
      store: new InMemoryEventStore(),
      ids: new SequentialIds(),
      clock: new SteppingClock(),
      characters: characterBuilder,
      entropy: { next: () => 12345 },
    });
    const campaignId = 'studio',
      actor = { kind: 'user' as const, actorId: 'keeper' };
    async function command(command: KernelCommand) {
      expect(
        (await engine.execute({ campaignId, actor, commandId: randomUUID(), command })).status,
      ).toBe('accepted');
    }
    await command({
      type: 'CreateCampaign',
      name: 'Маяк Между Ветрами',
      worldName: 'Острова',
      startsAt: 0,
      language: 'ru',
    });
    for (const player of ['first', 'second']) {
      await command({
        type: 'CreateEntity',
        entityId: player,
        kind: 'character',
        name: player,
        existsSince: null,
      });
      await command({ type: 'AssignCharacter', characterId: player, playerActorId: player });
    }
    const words = { description: 'Серый плащ.', backstory: 'Хранит письмо.' };
    const author = vi.fn().mockResolvedValue(outputResponse(words, 'claude-sonnet-5-5'));
    const ai = testAiGateway(testProvider('anthropic', 'remote', author));
    const notes = new InMemoryNoteStore(),
      image = await sharp(await png())
        .webp()
        .toBuffer();
    const artist = vi.fn().mockResolvedValue({ bytes: image }),
      studio = { store: new MemoryStudio(notes), artist };
    const deps = {
      engine,
      studio,
      ai,
      assets: { contents: new InMemoryAssetContentStore() },
      authenticator: {
        authenticate: ({ authorization }: { authorization?: string | undefined }) =>
          Promise.resolve(
            authorization
              ? { actor: { kind: 'user' as const, actorId: authorization.slice(7) }, campaignId }
              : null,
          ),
      },
    };
    const app = Fastify();
    registerStudioRoutes(app, deps);
    registerCharacterCreationRoutes(app, deps);
    registerCharacterRoutes(app, deps);
    const prefix = '/campaigns/studio',
      path = prefix + '/characters/studio',
      body = { requestId: randomUUID(), creationId: randomUUID(), input };
    try {
      expect((await get(app, path, 'first')).json()).toEqual({
        portrait: true,
        words: 'no-session',
      });
      expect(
        (await post(app, path + '/words', { ...body, requestId: randomUUID() }, 'first')).json(),
      ).toEqual({ status: 'unavailable' });
      expect(author).not.toHaveBeenCalled();
      await command({ type: 'StartSession', title: 'Огонь' });
      const manuscript = await post(
        app,
        path + '/words',
        { ...body, requestId: randomUUID() },
        'first',
      );
      expect(manuscript.json()).toEqual({ status: 'words', words });
      expect(author).toHaveBeenCalledTimes(1);
      expect((await post(app, path + '/portrait', body, 'stranger')).statusCode).toBe(404);
      expect((await post(app, path + '/portrait', body, 'first')).json()).toMatchObject({
        status: 'portrait',
        portraitId: body.requestId,
      });
      const repeated = await post(app, path + '/portrait', body, 'first');
      expect(repeated.json()).toMatchObject({ status: 'portrait' });
      expect(artist).toHaveBeenCalledTimes(1);
      expect(
        (
          await post(
            app,
            path + '/portrait',
            { ...body, input: { ...input, idea: 'Другая' } },
            'first',
          )
        ).statusCode,
      ).toBe(409);
      const draft = path + '/portraits/' + body.requestId;
      expect((await get(app, draft, 'second')).statusCode).toBe(404);
      expect((await get(app, draft, 'first')).rawPayload).toEqual(image);
      const make = {
        requestId: randomUUID(),
        name: 'Ива',
        choices,
        edition: {
          creationId: body.creationId,
          portraitId: body.requestId,
          description: 'Зелёный плащ.',
          backstory: 'Берегу письмо бабушки.',
        },
      };
      expect((await post(app, prefix + '/characters', make, 'second')).statusCode).toBe(400);
      const made = await post(app, prefix + '/characters', make, 'first');
      expect(made.statusCode, made.body).toBe(201);
      const { characterId } = made.json<CharacterCreatedResponse>();
      const hero = prefix + '/entities/' + characterId;
      expect((await get(app, hero + '/sheet?perspective=DM', 'keeper')).json()).toMatchObject({
        hasPersonalPortrait: true,
        description: make.edition.description,
      });
      expect(
        (await get(app, hero + '/studio-portrait?perspective=PLAYER', 'second')).statusCode,
      ).toBe(404);
      expect(
        (await get(app, hero + '/studio-portrait?perspective=DM', 'keeper')).rawPayload,
      ).toEqual(image);
      expect((await notes.backstory(campaignId, characterId))?.body).toBe(make.edition.backstory);
      await notes.writeBackstory({
        campaignId,
        characterId,
        body: '',
        writtenBy: 'player',
        updatedAt: new Date().toISOString(),
      });
      expect((await post(app, prefix + '/characters', make, 'first')).statusCode).toBe(200);
      expect(await notes.backstory(campaignId, characterId)).toBeNull();
    } finally {
      await app.close();
    }
  });
});
