import type { AbilityDice, CharacterAbilityRolls } from '@ltw/contracts';
import { poolDice } from '../combat/port.ts';
import {
  accept,
  reject,
  type Decision,
  type DecisionContext,
  type ResolvedCommandOf,
} from '../kernel/decision.ts';
import type { KernelEventOf, RecordedEvent } from '../kernel/events.ts';
import { facts } from '../kernel/fact-keys.ts';
import type { WorldState } from '../kernel/state.ts';

export function abilityRollFootprint({
  set,
  seatedActor,
}: KernelEventOf<'CharacterAbilityRolled'>['payload']) {
  return {
    reads: [
      facts.clock(),
      facts.campaign(),
      ...(set ? [facts.entity(set)] : []),
      ...(seatedActor ? [facts.rosterPlayer(seatedActor)] : []),
    ],
    writes: [],
  };
}

/** A successful creation closes the set, even a partial one. The character ID stays stable
 * when replay omits unrelated, undone commands. Undoing creation restores its previous set. */
export function currentAbilityRolls(
  { history, state }: { readonly history: readonly RecordedEvent[]; readonly state: WorldState },
  actorId: string,
): CharacterAbilityRolls {
  let set: string | null = null;
  const rolls: AbilityDice[] = [];
  for (let i = history.length - 1; i >= 0; i--) {
    const event = history[i];
    if (!event || event.causation.actor.actorId !== actorId) continue;
    if (
      event.type === 'EntityCreated' &&
      event.payload.kind === 'character' &&
      event.causation.commandType === 'CreateCharacter' &&
      !state.commands.get(event.causation.commandId)?.undoneBy
    ) {
      set = event.payload.entityId;
      break;
    }
    if (event.type === 'CharacterAbilityRolled')
      rolls[event.payload.index] = [...event.payload.faces];
  }
  return { set, rolls };
}

export function decideRollCharacterAbility(
  context: DecisionContext,
  command: ResolvedCommandOf<'RollCharacterAbility'>,
): Decision {
  const active = currentAbilityRolls(context, context.actor.actorId);
  if (command.set !== active.set || command.index !== active.rolls.length)
    return reject('INVALID_CHARACTER', 'This ability throw no longer matches the open set');
  const dice = poolDice(command.resolution.entropy);
  return accept({
    type: 'CharacterAbilityRolled',
    payload: {
      set: command.set,
      index: command.index,
      ...(command.publicRoll && { publicRoll: true }),
      seatedActor: context.authority === 'controller' ? context.actor.actorId : null,
      faces: [dice.roll(6), dice.roll(6), dice.roll(6), dice.roll(6)],
    },
  });
}
