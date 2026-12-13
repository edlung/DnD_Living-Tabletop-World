import { z } from 'zod';
import {
  ABILITIES,
  actorIdSchema,
  castSchema,
  countAbilityDice,
  creationPageRequestSchema,
  type Cast,
  type CastResponse,
  type CreationPage,
  type CreationShow,
  type ShownAbilityThrow,
  type ShownCreationPage,
} from '@ltw/contracts';
import {
  campaignRole,
  currentAbilityRolls,
  knownEntityIds,
  resolvePerspective,
  type Actor,
  type CampaignSnapshot,
} from '@ltw/domain';
import { characterOptions } from '../characters/options.ts';
import type { DisplayStore, StoredCast } from './display-store.ts';

type Snapshot = CampaignSnapshot;
const recordSchema = z
  .object({
    scene: castSchema,
    restore: castSchema.optional(),
    owner: actorIdSchema,
    since: z.number().int(),
    version: z.number().int(),
    frame: creationPageRequestSchema.omit({ revision: true }).extend({ at: z.number() }).nullable(),
    finishedAt: z.number().nullable(),
  })
  .strict();
type Record = z.infer<typeof recordSchema>;
const PAGE_LEASE_MS = 18_000;
// A slow TV can still play all six throws before the completed broadcast is cleared.
const FINISH_WINDOW_MS = 120_000;

export function startCreationCast(scene: Cast, snapshot: Snapshot, restore?: Cast) {
  if (scene.kind !== 'scene' || !scene.creation) return scene;
  const owner = snapshot.state.roster.get(scene.creation.seatId);
  return owner
    ? ({
        scene,
        ...(restore && { restore }),
        owner,
        since: snapshot.state.version,
        version: 0,
        frame: null,
        finishedAt: null,
      } satisfies Record)
    : null;
}

function readRecord(stored: StoredCast | null) {
  if (!stored?.cast || typeof stored.cast !== 'object' || !('scene' in stored.cast)) return null;
  const parsed = recordSchema.safeParse(stored.cast);
  return parsed.success ? parsed.data : null;
}

export function sharedBeforeCreation(stored: StoredCast | null): Cast | null {
  const record = readRecord(stored);
  if (!record || record.scene.kind !== 'scene') return null;
  if (record.restore) return record.restore;
  const base = { ...record.scene };
  delete base.creation;
  return base;
}

function seatReleased(record: Record, snapshot: Snapshot, seat: string) {
  return snapshot.history
    .slice(record.since)
    .some(
      (e) =>
        e.type === 'CharacterReleased' &&
        e.payload.characterId === seat &&
        e.payload.playerActorId === record.owner,
    );
}

function eventsFor(record: Record, snapshot: Snapshot) {
  const rolls: ShownAbilityThrow[] = [];
  // Histories are in contiguous stream order. Skip every event before the DM's explicit selection.
  for (let i = record.since; i < snapshot.history.length; i++) {
    const e = snapshot.history[i];
    if (!e || e.causation.actor.actorId !== record.owner) continue;
    if (
      e.type === 'EntityCreated' &&
      e.payload.kind === 'character' &&
      e.causation.commandType === 'CreateCharacter'
    ) {
      const sheetEvent = snapshot.history[i + 1];
      const sheet =
        sheetEvent?.type === 'CharacterSheetSet' &&
        sheetEvent.payload.entityId === e.payload.entityId &&
        sheetEvent.causation.commandId === e.causation.commandId
          ? sheetEvent.payload.sheet
          : null;
      return {
        rolls,
        heroName: e.payload.name,
        finishIndex: i,
        finalStats: sheet ? { scores: sheet.abilities, hp: sheet.hitPoints.max } : null,
      };
    }
    if (e.type === 'CharacterAbilityRolled')
      rolls.push({ id: e.eventId, index: e.payload.index, faces: e.payload.faces });
  }
  return { rolls, heroName: null, finishIndex: null, finalStats: null };
}

function forScreen(page: CreationPage, totals: number[], language: 'ru' | 'en'): ShownCreationPage {
  const options = characterOptions(language);
  const cls = options.classes.find((c) => c.classId === page.classId);
  const species = options.species.find((s) => s.speciesId === page.speciesId);
  const origin = options.backgrounds.find((b) => b.backgroundId === page.backgroundId);
  const detail = page.details;
  const tools = [...(cls?.tools.pick?.from ?? []), ...(origin?.tools.pick?.from ?? [])];
  const training = [
    ...tools.filter((item) => detail?.tools?.includes(item.catalogId)).map((item) => item.name),
    ...options.weapons
      .filter((item) => detail?.weaponMasteries?.includes(item.weaponId))
      .map((item) => item.name),
    ...options.fightingStyles
      .filter((item) => item.featId === detail?.fightingStyle)
      .map((item) => item.name),
    ...(cls?.invocations
      .filter((item) => detail?.invocations?.includes(item.optionId))
      .map((item) => item.name) ?? []),
  ];
  const gear = [
    cls?.equipment.find((e) => e.label === page.equipment.classOption),
    origin?.equipment.find((e) => e.label === page.equipment.backgroundOption),
  ];
  const scores: ShownCreationPage['scores'] = {};
  for (const [i, ability] of ABILITIES.entries()) {
    if (page.method === 'rolled') {
      const slot = page.slots?.[i];
      const value = typeof slot === 'number' ? totals[slot] : undefined;
      if (value !== undefined) scores[ability] = value;
    } else if (page.base) scores[ability] = page.base[ability];
  }
  const equipment = gear.flatMap((bundle) =>
    bundle
      ? [
          ...bundle.items.map((item) =>
            item.quantity > 1 ? `${item.quantity} × ${item.name}` : item.name,
          ),
          ...bundle.picks.flatMap((pick) =>
            pick.from.filter((i) => page.equipment.picks.includes(i.catalogId)).map((i) => i.name),
          ),
          ...(bundle.gp ? [`${bundle.gp} ${language === 'ru' ? 'зм' : 'gp'}`] : []),
        ]
      : [],
  );
  return {
    step: page.step,
    name: page.name,
    className: cls?.name ?? null,
    species: species?.name ?? null,
    background: origin?.name ?? null,
    method: page.method,
    scores,
    totals,
    skills: page.skills,
    languages: options.languages
      .filter((item) => detail?.languages?.includes(item.languageId))
      .map((item) => item.name),
    lineage: species?.options.find((item) => item.value === detail?.speciesOption)?.label ?? null,
    originFeat:
      options.originFeats.find((item) => item.featId === detail?.originFeat)?.name ?? null,
    expertise: detail?.expertise ?? [],
    training: [...new Set(training)],
    order: detail?.order ?? null,
    equipment,
    spells: options.spells.filter((s) => page.spells.includes(s.spellId)).map((s) => s.name),
  };
}

type ReadResult = Pick<CastResponse, 'cast' | 'publishingCreation' | 'creationShow'>;
export async function readCreationCast(
  displays: DisplayStore,
  stored: StoredCast | null,
  snapshot: Snapshot,
  actor: Actor,
  now: number,
): Promise<ReadResult | null> {
  const record = readRecord(stored);
  if (!record || !stored || record.scene.kind !== 'scene' || !record.scene.creation) return null;
  const { creation, ...base } = record.scene;
  const campaignId = snapshot.state.campaign?.campaignId;
  if (!campaignId) return { cast: base };
  const replace = (value: unknown) =>
    displays.updateCastFrame(campaignId, stored.revision, record.version, value);
  if (
    snapshot.state.roster.get(creation.seatId) !== record.owner ||
    seatReleased(record, snapshot, creation.seatId) ||
    (record.finishedAt !== null && now - record.finishedAt >= FINISH_WINDOW_MS)
  ) {
    const restore = record.restore ?? base;
    await replace(restore);
    return { cast: restore };
  }
  const role = campaignRole(snapshot.state, actor);
  if (role === 'DISPLAY') {
    const party = resolvePerspective(snapshot.state, actor, { kind: 'PARTY' });
    if (!party.ok || !knownEntityIds(snapshot.state, party.perspective).has(creation.seatId))
      return { cast: base };
  }
  if (role !== 'DM' && role !== 'DISPLAY' && actor.actorId !== record.owner) return { cast: base };
  const { rolls, heroName, finishIndex, finalStats } = eventsFor(record, snapshot);
  const done = heroName !== null || (creation.mode === 'rolls' && rolls.some((r) => r.index === 5));
  if (done && record.finishedAt === null)
    await replace({ ...record, finishedAt: now, version: record.version + 1 });
  if (role === 'PLAYER')
    return done ? { cast: base } : { cast: base, publishingCreation: creation.mode };
  const draft =
    creation.mode === 'whole' &&
    record.frame?.page &&
    (done || now - record.frame.at < PAGE_LEASE_MS)
      ? record.frame.page
      : null;
  const totals =
    draft?.method === 'rolled'
      ? currentAbilityRolls(
          finishIndex === null
            ? snapshot
            : { ...snapshot, history: snapshot.history.slice(0, finishIndex) },
          record.owner,
        ).rolls.map((d) => countAbilityDice(d).total)
      : [];
  const page = draft
    ? forScreen(draft, totals, snapshot.state.campaign.language === 'ru' ? 'ru' : 'en')
    : null;
  const show: CreationShow = {
    seatName: snapshot.state.entities.get(creation.seatId)?.name ?? '',
    mode: creation.mode,
    rolls,
    page,
    done,
    heroName: creation.mode === 'whole' ? heroName : null,
    finalStats: creation.mode === 'whole' ? finalStats : null,
  };
  return { cast: role === 'DM' ? record.scene : base, creationShow: show };
}

export async function writeCreationPage(
  displays: DisplayStore,
  campaignId: string,
  snapshot: Snapshot,
  actor: Actor,
  body: z.infer<typeof creationPageRequestSchema>,
  now: number,
) {
  const stored = await displays.readCast(campaignId);
  const record = readRecord(stored);
  if (
    !record ||
    stored?.revision !== body.revision ||
    record.scene.kind !== 'scene' ||
    record.scene.creation?.mode !== 'whole' ||
    record.owner !== actor.actorId ||
    snapshot.state.roster.get(record.scene.creation.seatId) !== actor.actorId ||
    record.finishedAt !== null ||
    seatReleased(record, snapshot, record.scene.creation.seatId) ||
    eventsFor(record, snapshot).heroName !== null
  )
    return false;
  const frame = record.frame;
  if (frame?.writer === body.writer && frame.serial >= body.serial) return true;
  if (
    frame &&
    frame.writer !== body.writer &&
    (body.page === null || (frame.page && now - frame.at < PAGE_LEASE_MS))
  )
    return false;
  return displays.updateCastFrame(campaignId, stored.revision, record.version, {
    ...record,
    version: record.version + 1,
    frame: { writer: body.writer, serial: body.serial, page: body.page, at: now },
  });
}
