import { z } from 'zod';
import {
  DEFAULT_CAST,
  actorIdSchema,
  castSchema,
  entityIdSchema,
  type Cast,
  type CastResponse,
  spotlightGestureSchema,
  type SpotlightGesture,
  type DirectorSelection,
  type RollEntry,
} from '@ltw/contracts';
import { encounterView } from '@ltw/combat';
import {
  campaignRole,
  knownEntities,
  knownEntityIds,
  perceivedEntityIds,
  resolvePerspective,
  type Actor,
  type CampaignSnapshot,
} from '@ltw/domain';
import { entryOf, tableEntry } from '../dice/roll-access.ts';
import type { TableStore } from '../dice/table-store.ts';
import { WORLD_ROLL_SCAN, worldRolls } from '../dice/world-rolls.ts';
import { sharedBeforeCreation, startCreationCast } from './creation-cast.ts';
import type { DisplayStore, StoredCast } from './display-store.ts';
import { spotlightActions } from './spotlight-actions.ts';

const gameRecord = z
  .object({
    shared: castSchema,
    seatId: entityIdSchema,
    owner: actorIdSchema,
    since: z.number().int().nonnegative(),
    rollCursor: z.string().regex(/^\d+$/),
    version: z.number().int().nonnegative(),
    gesture: spotlightGestureSchema
      .omit({ revision: true })
      .extend({
        at: z.iso.datetime(),
        sequence: z.number().int().nonnegative(),
        placeId: entityIdSchema,
      })
      .optional(),
  })
  .strict();
function readRecord(stored: StoredCast | null) {
  if (!stored?.cast || typeof stored.cast !== 'object' || !('shared' in stored.cast)) return null;
  const parsed = gameRecord.safeParse(stored.cast);
  return parsed.success ? parsed.data : null;
}
function sharedCast(stored: StoredCast | null): Cast {
  const restored = readRecord(stored)?.shared ?? sharedBeforeCreation(stored);
  if (restored) return restored;
  const plain = castSchema.safeParse(stored?.cast);
  return plain.success ? plain.data : DEFAULT_CAST;
}

export async function directScreen(
  displays: DisplayStore,
  rolls: TableStore,
  snapshot: CampaignSnapshot,
  campaignId: string,
  selection: DirectorSelection | null,
  revision: number,
  now: string,
) {
  const stored = await displays.readCast(campaignId);
  if ((stored?.revision ?? 0) !== revision) return 'CONFLICT';
  const shared = sharedCast(stored);
  let value: unknown = shared;
  if (selection) {
    const owner = snapshot.state.roster.get(selection.seatId);
    if (!owner) return 'NOT_FOUND';
    if (selection.mode === 'play') {
      value = {
        shared,
        seatId: selection.seatId,
        owner,
        since: snapshot.state.version,
        rollCursor: await rolls.rollCursor(campaignId),
        version: 0,
      } satisfies z.infer<typeof gameRecord>;
    } else {
      const scene: Cast = {
        kind: 'scene',
        locationId: shared.kind === 'scene' ? shared.locationId : null,
        ...((shared.kind === 'scene' || shared.kind === 'battlefield') &&
          shared.playerDice3d && { playerDice3d: true }),
        creation: { seatId: selection.seatId, mode: selection.mode },
      };
      value = startCreationCast(scene, snapshot, shared);
    }
  }
  return (await displays.switchCast(campaignId, revision, value, now))
    ? { cast: shared, revision: revision + 1 }
    : 'CONFLICT';
}

/** Authority and public knowledge are checked again on each read, including after a seat changes hands. */
export async function readPlaySpotlight(
  displays: DisplayStore,
  rolls: TableStore,
  stored: StoredCast | null,
  snapshot: CampaignSnapshot,
  actor: Actor,
): Promise<Pick<CastResponse, 'cast' | 'playSeatId' | 'playShow' | 'publishingPlay'> | null> {
  const record = readRecord(stored);
  if (!record || !stored) return null;
  const { state, history } = snapshot;
  const campaign = state.campaign?.campaignId;
  const shared = { cast: record.shared };
  if (!campaign) return shared;
  if (
    state.roster.get(record.seatId) !== record.owner ||
    history
      .slice(record.since)
      .some((e) => e.type === 'CharacterReleased' && e.payload.characterId === record.seatId)
  ) {
    await displays.updateCastFrame(campaign, stored.revision, record.version, record.shared);
    return shared;
  }
  const role = campaignRole(state, actor);
  if (role === 'DM') return { ...shared, playSeatId: record.seatId };
  if (role !== 'DISPLAY')
    return role === 'PLAYER' && actor.actorId === record.owner
      ? { ...shared, publishingPlay: true }
      : shared;
  const party = resolvePerspective(state, actor, { kind: 'PARTY' });
  if (!party.ok) return shared;
  const known = knownEntities(state, party.perspective);
  const heroes = new Map(
    known
      .filter((ref) => state.roster.get(ref.entityId) === record.owner)
      .map((ref) => [ref.entityId, ref]),
  );
  const seat = heroes.get(record.seatId);
  if (!seat) return shared;
  const fight = encounterView(state, party.perspective);
  const visibleFighters = new Map(fight?.combatants.map((c) => [c.entity.entityId, c.entity.name]));
  const names = new Map(known.map((ref) => [ref.entityId, ref.name]));
  const recent = history.slice(Math.max(record.since, history.length - WORLD_ROLL_SCAN));
  const boundary = recent.findLastIndex(
    (e) => e.type === 'CombatStarted' || e.type === 'CombatEnded',
  );
  const events = recent.slice(boundary + 1);
  const start = history.length - events.length;
  // EndTurn records whose turn starts next. Use the preceding turn to attribute the gesture.
  let previousTurn: string | null = null;
  if (fight)
    for (let i = start - 1; i >= 0; i--) {
      const e = history[i];
      if (e?.type === 'TurnStarted') {
        previousTurn = e.payload.combatantId;
        break;
      }
      if (e?.type === 'CombatStarted' || e?.type === 'CombatEnded') break;
    }
  const { latest: confirmed, dice } = spotlightActions(
    events,
    record.owner,
    new Set(heroes.keys()),
    names,
    visibleFighters,
    previousTurn,
  );
  const frame = record.gesture;
  const name = frame && names.get(frame.targetId);
  const latest =
    frame &&
    name &&
    heroes.has(frame.characterId) &&
    !fight &&
    (!confirmed || frame.sequence >= confirmed.sequence) &&
    frame.sequence >= start &&
    state.entities.get(frame.characterId)?.placement?.locationId === frame.placeId &&
    perceivedEntityIds(state, frame.characterId).has(frame.targetId)
      ? { heroId: frame.characterId, at: frame.at, action: { kind: frame.kind, target: name } }
      : confirmed;
  const table = await rolls.publicPlayerRolls(campaign, record.owner, record.rollCursor, 24);
  const visible: RollEntry[] = [];
  for (const roll of table) {
    const who = roll.rollerId && heroes.get(roll.rollerId);
    if (who) visible.push(tableEntry(roll, { entityId: who.entityId, name: who.name }));
  }
  for (const roll of dice.size ? worldRolls(events, state) : []) {
    const who = roll.rollerId && heroes.get(roll.rollerId);
    if (!roll.dmOnly && who && dice.has(roll.rollId))
      visible.push(entryOf(roll, { entityId: who.entityId, name: who.name }));
  }
  visible.sort((a, b) => a.at.localeCompare(b.at));
  const lastRoll = visible.at(-1);
  const combatChange = boundary >= 0 ? recent[boundary]?.recordedAt : undefined;
  const lastHero =
    lastRoll &&
    (!combatChange || lastRoll.at >= combatChange) &&
    (!latest || lastRoll.at > latest.at)
      ? lastRoll.roller?.entityId
      : latest?.heroId;
  const fighter = fight?.combatants.find((c) => heroes.has(c.entity.entityId));
  const hero =
    heroes.get(lastHero ?? '') ??
    heroes.get(fight?.currentCombatantId ?? '') ??
    (fighter && heroes.get(fighter.entity.entityId)) ??
    seat;
  const place = state.entities.get(hero.entityId)?.placement?.locationId;
  const cast: Cast =
    fight && visibleFighters.has(hero.entityId)
      ? {
          kind: 'battlefield',
          zoom: record.shared.kind === 'battlefield' ? record.shared.zoom : 1,
          focus: hero.entityId,
        }
      : { kind: 'scene', locationId: place && names.has(place) ? place : null };
  return {
    cast,
    playShow: {
      hero,
      characterIds: [...heroes.keys()],
      action: latest?.heroId === hero.entityId ? latest.action : null,
      rolls: visible.slice(-24),
    },
  };
}

/** A selected public object from the scene, with neither dialogue text nor details of a player's sheet. */
export async function noteSceneGesture(
  displays: DisplayStore,
  snapshot: CampaignSnapshot,
  actor: Actor,
  campaignId: string,
  body: SpotlightGesture,
  now: string,
) {
  const stored = await displays.readCast(campaignId);
  const record = readRecord(stored);
  const { state } = snapshot;
  const placeId = state.entities.get(body.characterId)?.placement?.locationId;
  if (
    !record ||
    stored?.revision !== body.revision ||
    record.owner !== actor.actorId ||
    !placeId ||
    state.roster.get(record.seatId) !== record.owner ||
    state.roster.get(body.characterId) !== record.owner ||
    (body.kind === 'talk' && state.entities.get(body.targetId)?.kind !== 'npc')
  )
    return false;
  const party = resolvePerspective(state, actor, { kind: 'PARTY' });
  if (
    !party.ok ||
    !knownEntityIds(state, party.perspective).has(body.targetId) ||
    !perceivedEntityIds(state, body.characterId).has(body.targetId) ||
    encounterView(state, party.perspective)
  )
    return false;
  const { revision, ...gesture } = body;
  return displays.updateCastFrame(campaignId, revision, record.version, {
    ...record,
    version: record.version + 1,
    gesture: { ...gesture, placeId, at: now, sequence: state.version },
  });
}
