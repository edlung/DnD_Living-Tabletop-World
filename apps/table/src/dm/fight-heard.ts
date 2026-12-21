import type { Campaign } from '../data.ts';
import { rollOnTable, type PublicRoll } from '../link.ts';
import { differsFromPhone, attackBlocked, type HeroStatus } from './fight-state.ts';
import { activeFight, encounterOf, lastHeard, local, takeStatus } from './fight-store.ts';
import { heroAttacks, heroOf } from './fight-attacks.ts';
import { ui } from './fight-ui.ts';
import { keptD20 } from '../player/subclass.ts';

/**
 * A player's roll heard over the relay while a fight is on the sheet (ADR 0078 §2): a hero's attack
 * waits for its target, a hero's damage goes to the target of the outcome or the last one.
 * Returns whether the sheet changed.
 */
function cannotAttack(campaign: Campaign, heard: PublicRoll): boolean {
  const [name, kind] = heard.who?.split(' · ') ?? [];
  if (!heard.combat && kind !== 'атака' && kind !== 'урон') return false;
  const hero = campaign.heroes.find((h) => (heard.hero ? h.key === heard.hero : h.name === name));
  if (!hero) return false;
  const figure = activeFight(campaign, ui.encounter)?.fighters.find(
    (f) => f.kind === 'hero' && (f.source ?? f.id) === hero.key,
  );
  if (figure && attackBlocked(figure)) return true;
  return (!figure || figure.hp === null) && lastHeard(campaign.id, hero.key)?.hp === 0;
}

/** Both the public throw and the DM's target choice use the same health check. */
export function acceptRoll(
  campaign: Campaign,
  heard: PublicRoll,
  notice: (words: string) => void,
): boolean {
  if (cannotAttack(campaign, heard)) {
    notice('Герой без сознания или недееспособен. Атака не принята.');
    return false;
  }
  rollOnTable(heard);
  return true;
}

export function fightHeard(campaign: Campaign, heardRoll: PublicRoll): boolean {
  const encounter = encounterOf(campaign, ui.encounter);
  if (!encounter || !heardRoll.who) return false;
  const found = local(campaign, encounter);
  if (!found.started || found.ended) return false;
  const [name, kind] = heardRoll.who.split(' · ');
  // By the hero's key: a name the table gave since the fight started still finds its figure.
  const key = heardRoll.hero ?? campaign.heroes.find((x) => x.name === name)?.key;
  const hero = found.state.fighters.find(
    (f) => f.kind === 'hero' && (key ? (f.source ?? f.id) === key : f.name === name),
  );
  if (!hero || attackBlocked(hero)) return false;
  const { total, natural } = heardRoll.result;
  if (kind === 'атака') {
    const sheet = heroOf(campaign, hero);
    const weapon = sheet ? heroAttacks(sheet).findIndex((a) => a.name === heardRoll.title) : -1;
    ui.picked = hero.id;
    ui.mode = {
      kind: 'target',
      attacker: hero.id,
      attack: weapon < 0 ? null : weapon,
      heard: { total, natural, face: keptD20(heardRoll.result) },
    };
    return true;
  }
  if (heardRoll.combat && heardRoll.title === 'Скрытая атака') {
    const mode = ui.mode,
      extra = Math.max(0, total);
    if (
      mode.kind === 'result' &&
      mode.attempt.attacker === hero.id &&
      !mode.attempt.applied &&
      mode.attempt.damage !== null
    ) {
      ui.mode = { ...mode, attempt: { ...mode.attempt, extra } };
      return true;
    }
    if (mode.kind === 'target' && mode.attacker === hero.id && mode.damage !== undefined) {
      ui.mode = { ...mode, extra };
      return true;
    }
  }
  if (kind === 'урон' || (heardRoll.combat && kind?.startsWith('ячейкой '))) {
    const mode = ui.mode;
    if (
      mode.kind === 'result' &&
      mode.attempt.attacker === hero.id &&
      mode.attempt.damage === null
    ) {
      ui.mode = { kind: 'result', attempt: { ...mode.attempt, damage: Math.max(0, total) } };
      return true;
    }
    ui.picked = hero.id;
    ui.mode = { kind: 'target', attacker: hero.id, attack: null, damage: Math.max(0, total) };
    return true;
  }
  return false;
}

/** A hero's status from a phone; true when the open fight changed. */
export function fightStatus(
  campaign: Campaign,
  status: HeroStatus,
  notice?: (text: string) => void,
): boolean {
  const changed = takeStatus(campaign, status, notice);
  const enc = encounterOf(campaign, ui.encounter);
  const current = enc && local(campaign, enc);
  const figure = current?.state.fighters.find((f) => (f.source ?? f.id) === status.hero);
  if (figure && differsFromPhone(figure, status)) {
    if (ui.mode.kind === 'idle')
      ui.notice = `${figure.name}: хиты расходятся. Откройте карточку героя.`;
    return true;
  }
  if (changed && status.hp === 0) {
    const mode = ui.mode;
    const actor =
      mode.kind === 'target'
        ? mode.attacker
        : mode.kind === 'result'
          ? mode.attempt.attacker
          : null;
    if (
      actor === status.hero ||
      (mode.kind === 'keypad' &&
        (mode.purpose === 'attack' || mode.purpose === 'hit') &&
        (mode.attempt?.attacker ?? mode.target) === status.hero)
    ) {
      ui.mode = { kind: 'idle' };
      ui.notice = 'Герой без сознания и не атакует.';
    }
  }
  return changed;
}
