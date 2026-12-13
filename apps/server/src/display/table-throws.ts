import { countAbilityDice, type RollEntry } from '@ltw/contracts';
import { encounterView } from '@ltw/combat';
import { knownEntities } from '@ltw/domain';
import type { PerspectiveContext } from '../http/request-context.ts';
import { entryOf } from '../dice/roll-access.ts';
import { WORLD_ROLL_SCAN, type WorldRoll } from '../dice/world-rolls.ts';
import { spotlightActions } from './spotlight-actions.ts';

/** Only dice from a public action. A new hero has no public name until creation is complete. */
export function tableThrows(
  context: PerspectiveContext,
  rolled: readonly WorldRoll[],
): RollEntry[] {
  const { state, history, perspective } = context;
  if (perspective.kind !== 'PARTY' || !state.campaign) return [];
  const recent = history.slice(-WORLD_ROLL_SCAN);
  const visible: RollEntry[] = [];
  for (const event of recent) {
    if (event.type !== 'CharacterAbilityRolled' || !event.payload.publicRoll) continue;
    const { faces, index } = event.payload;
    const { dropped, total } = countAbilityDice(faces);
    visible.push({
      rollId: 'world:' + String(event.sequence),
      at: event.recordedAt,
      roller: null,
      hidden: false,
      subject: { kind: 'creation-ability', number: index + 1 },
      groups: [
        {
          purpose: 'dice',
          modifier: 0,
          total,
          dice: faces.map((value, i) => ({
            sides: 6,
            value,
            ...(i === dropped && { dropped: true }),
          })),
        },
      ],
    });
  }
  const named = new Map(knownEntities(state, perspective).map((e) => [e.entityId, e.name]));
  const fight = encounterView(state, perspective);
  const fighters = new Map(fight?.combatants.map((c) => [c.entity.entityId, c.entity.name]));
  const since = recent.findLastIndex((e) => e.type === 'CombatStarted' || e.type === 'CombatEnded');
  const events = recent.slice(since + 1);
  const heroesByOwner = new Map<string, Set<string>>();
  for (const [id, owner] of state.roster) {
    if (!named.has(id)) continue;
    const heroes = heroesByOwner.get(owner) ?? new Set<string>();
    heroes.add(id);
    heroesByOwner.set(owner, heroes);
  }
  // The master can take a known hero’s turn for an absent player. The same target, fog and private-roll filters apply.
  heroesByOwner.set(state.campaign.dmActorId, new Set(named.keys()));
  const allowed = new Set<string>();
  for (const [owner, heroes] of heroesByOwner) {
    const { dice } = spotlightActions(events, owner, heroes, named, fighters, null);
    for (const id of dice) allowed.add(id);
  }
  for (const r of rolled) {
    if (r.dmOnly || !r.rollerId || !allowed.has(r.rollId)) continue;
    const name = named.get(r.rollerId);
    if (name) visible.push(entryOf(r, { entityId: r.rollerId, name }));
  }
  return visible;
}
