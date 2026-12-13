import type { SpotlightAction, SpotlightActionKind } from '@ltw/contracts';
import type { RecordedEvent } from '@ltw/domain';

interface Action {
  heroId: string;
  kind: SpotlightActionKind;
  target?: string | null;
  battle?: boolean;
  dice?: boolean;
}

/** Only the public gesture. Topics, findings, check DCs, inventory and combat records stay off screen. */
function gesture(e: RecordedEvent, previousTurn: string | null): Action | null {
  switch (e.type) {
    case 'EvidenceExamined':
      return e.payload.scope === 'PARTY'
        ? { heroId: e.payload.characterId, kind: 'inspect', target: e.payload.entityId, dice: true }
        : null;
    case 'InformationShared':
    case 'EvidenceShown':
    case 'InsightChecked':
      return e.payload.scope === 'PARTY'
        ? {
            heroId: e.payload.characterId,
            kind: e.type === 'EvidenceShown' ? 'evidence' : 'talk',
            target: e.payload.npcId,
            dice: e.type === 'InsightChecked',
          }
        : null;
    case 'EntityPlaced':
      return e.causation.commandType === 'EnterLocation'
        ? { heroId: e.payload.entityId, kind: 'travel', target: e.payload.locationId }
        : null;
    case 'ItemTransferred': {
      const { from, to, itemId } = e.payload;
      if (!from && to) return { heroId: to, kind: 'take', target: itemId };
      return from ? { heroId: from, kind: to ? 'give' : 'drop', target: itemId } : null;
    }
    case 'ItemUsed':
    case 'ItemEquipped':
    case 'ItemUnequipped':
      return {
        heroId: e.payload.holderId,
        target: e.payload.itemId,
        kind: e.type === 'ItemUsed' ? 'use' : e.type === 'ItemEquipped' ? 'equip' : 'unequip',
      };
    case 'CombatantUpdated':
      return e.causation.commandType === 'MoveCombatant'
        ? { heroId: e.payload.combatant.entityId, kind: 'move', battle: true }
        : null;
    case 'TurnStarted':
      return e.causation.commandType === 'EndTurn' && previousTurn
        ? { heroId: previousTurn, kind: 'turn-end', battle: true }
        : null;
    case 'AttackPerformed':
      return {
        heroId: e.payload.attackerId,
        kind: 'attack',
        target: e.payload.targetId,
        battle: true,
        dice: true,
      };
    case 'ActionTaken':
      return {
        heroId: e.payload.combatantId,
        kind: e.payload.action,
        target: e.payload.targetId ?? null,
        battle: true,
        dice: true,
      };
    case 'SavingThrowRolled':
      return { heroId: e.payload.creatureId, kind: 'save', battle: true, dice: true };
    case 'DeathSaveRolled':
      return { heroId: e.payload.characterId, kind: 'death-save', battle: true, dice: true };
    case 'SpellCast':
      return { heroId: e.payload.casterId, kind: 'spell', target: e.payload.targetId, dice: true };
    case 'FeatureUsed':
      return { heroId: e.payload.characterId, kind: 'feature', target: e.payload.targetId ?? null };
    default:
      return null;
  }
}

export function spotlightActions(
  history: readonly RecordedEvent[],
  owner: string,
  heroes: ReadonlySet<string>,
  names: ReadonlyMap<string, string>,
  combatants: ReadonlyMap<string, string | null>,
  previousTurn: string | null,
) {
  const dice = new Set<string>();
  let latest: { heroId: string; at: string; sequence: number; action: SpotlightAction } | null =
    null;
  for (const event of history) {
    const act = event.causation.actor.actorId === owner ? gesture(event, previousTurn) : null;
    if (event.type === 'TurnStarted') previousTurn = event.payload.combatantId;
    if (!act || !heroes.has(act.heroId)) continue;
    const publicBattle = combatants.has(act.heroId);
    if (act.battle && !publicBattle) continue;
    const targets =
      publicBattle && (act.battle || event.type === 'SpellCast' || event.type === 'FeatureUsed')
        ? combatants
        : names;
    if (act.target && !targets.has(act.target)) continue;
    if (
      event.type === 'SpellCast' &&
      (event.payload.targetIds?.some((id) => !targets.has(id)) ||
        (event.payload.point && !event.payload.targetId))
    ) {
      // An area may include someone under fog. Its collateral damage is never a public dice source.
      if (act.dice) act.dice = false;
    }
    latest = {
      heroId: act.heroId,
      at: event.recordedAt,
      sequence: event.sequence,
      action: {
        kind: act.kind,
        target: act.target ? (targets.get(act.target) ?? null) : null,
      },
    };
    if (act.dice) dice.add('world:' + String(event.sequence));
  }
  return { latest, dice };
}
