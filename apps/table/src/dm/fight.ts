import { attempt, spec, fighter } from './fight-attempt.ts';
import type { Campaign } from '../data.ts';
import { isCondition } from '../fight/conditions.ts';
import { attackRangeFt, damageFormula, distanceFt, freeCellNear } from '../fight/rules.ts';
import { show, type FightState } from '../link.ts';
import { roll, type RollResult, type RollSpec } from '../roll.ts';
import { saveBonus } from '../sheet.ts';
import { initiativeRoll } from '../fight/initiative.ts';
import {
  attackBlocked,
  addCondition,
  delay,
  gridOf,
  join,
  keepHeroHp,
  leave,
  removeCondition,
  setConcentration,
  write as writeLine,
} from './fight-state.ts';
import { areaPress, saveForThem, toggled } from './fight-area.ts';
import { attackOf, burstsOf, foeOf, heroOf, sneakOf } from './fight-attacks.ts';
import { turnPress } from './fight-owed.ts';
import { hurt, strike, typed } from './fight-keys.ts';
import { orderTyped } from './fight-order.ts';
import { chooseHealth } from './health-choice.ts';
import { allowMove } from './fight-moved.ts';
import { heroJoins } from './fight-mend.ts';
import {
  encounterOf,
  lastHeard,
  local,
  remember,
  reset,
  save,
  start,
  undo,
  viewBefore,
  type Local,
} from './fight-store.ts';
import { focus, ui, type Keypad, type Mode } from './fight-ui.ts';
import { riseAfter } from './fight-gentle.ts';
import { summary } from './fight-summary.ts';
import { write as writeJournal } from './journal.ts';
import { fightName } from './own-fight.ts';
import { vigilPress } from './fight-vigil.ts';

/**
 * A fight in the DM's book (offline Stages 1250, 1340; ADR 0078). Before it starts: a spread — how
 * to run it and the foes on the left, the battle map and «Начать бой» on the right. Started: one
 * sheet across the book (`fight-sheet.ts`) where the book suggests and the DM decides — an attack
 * against armour class, damage in one press, conditions, creatures joining; ended: its summary.
 * Started, it goes to the TV: the map, the figures, whose turn, the last public line — never a
 * foe's hit points.
 */

/** The DM's own dice (the tray's, thrown for him only); a test or the spread before the book uses plain rolls. */
let roller: (spec: RollSpec) => RollResult = (spec) => roll(spec);
export function useRoller(fn: (spec: RollSpec) => RollResult): void {
  roller = fn;
}

export function startFight(campaign: Campaign, key: string): void {
  const encounter = encounterOf(campaign, key);
  if (!encounter) return;
  if (!local(campaign, encounter).started) ui.encounter = null;
  focus(key);
  start(campaign, encounter);
}

/**
 * The fight's own presses. Returns `redraw` when the sheet changed, `page` when the leaf must be
 * drawn again (the fight ended or closed), false when the press was not the fight's.
 */
export function fightAction(campaign: Campaign, target: HTMLElement): 'redraw' | 'page' | false {
  const act = target.dataset['act'] ?? '';
  const sheet = target.closest<HTMLElement>('.fsheet');
  const encounter = encounterOf(campaign, sheet?.dataset['encounter']);
  if (!encounter) return false;
  const found = local(campaign, encounter);
  if (!found.started) return false;
  focus(encounter.key);
  const id = target.dataset['id'] ?? '';
  let state = found.state;
  const mode = ui.mode;
  const attackerId =
    mode.kind === 'result'
      ? mode.attempt.attacker
      : mode.kind === 'target'
        ? mode.attacker
        : mode.kind === 'keypad' && (mode.purpose === 'hit' || mode.purpose === 'attack')
          ? (mode.attempt?.attacker ?? mode.target)
          : null;
  if (
    (act === 'fight-attack' ||
      act === 'fight-hero-damage' ||
      (act === 'fight-keypad' && target.dataset['purpose'] === 'attack')) &&
    attackBlocked(fighter(state, id))
  )
    return false;
  if (
    attackerId &&
    attackBlocked(fighter(state, attackerId)) &&
    act !== 'fight-idle' &&
    act !== 'fight-undo'
  ) {
    ui.notice = 'Атака недоступна. Проверьте состояние героя.';
    ui.mode = { kind: 'idle' };
    return 'redraw';
  }
  // Each step of the DM's can be taken back («Отменить», offline Stage 1460).
  const commit = (next: FightState) => {
    remember(campaign, found);
    save(campaign, { ...found, state: next }, false);
  };
  // Damage to several at once (offline Stage 1580): its slip's presses, and the burst itself.
  const area = areaPress(act, target, state, ui);
  if (area === 'ui') return 'redraw';
  if (area) {
    commit(area);
    return 'redraw';
  }
  // The saves nobody else makes: against death, and for a held spell.
  const vigil = vigilPress(act, target, state, { campaign, encounter, ui, roll: roller });
  if (vigil) {
    if (vigil !== state) commit(vigil);
    return 'redraw';
  }
  // The turn passes — unless damage waits to be applied (playtest 2026-12-09, finding 2).
  const passed = turnPress(act, state, ui);
  if (passed === 'ui') return 'redraw';
  if (passed) {
    commit(passed);
    return 'redraw';
  }
  switch (act) {
    case 'fight-close':
      reset(campaign, encounter);
      return 'page';
    case 'fight-end': {
      const risen = riseAfter(campaign, found.state);
      save(campaign, { ...found, state: risen, ended: true }, false);
      const after = summary(risen);
      const fallen = after.fallen.length ? `, пали: ${after.fallen.join(', ')}` : '';
      // A hero who was at 0 and is up again: a moment for «Итог вечера» (finding 13).
      const heroes = new Set(risen.fighters.filter((f) => f.kind === 'hero').map((f) => f.id));
      const stood = after.lines.filter((l) => heroes.has(l.id) && l.fell && !l.down);
      writeJournal(
        campaign,
        'fight',
        `${fightName(encounter)} окончен: раундов ${String(after.rounds)}${fallen}`,
        stood.length
          ? { bright: `${stood.map((l) => l.name).join(', ')} — с 0 хитов снова на ногах` }
          : {},
      );
      show(campaign.id, viewBefore(campaign.id) ?? { kind: 'scene', place: encounter.location });
      ui.mode = { kind: 'idle' };
      return 'page';
    }
    case 'fight-resume':
      // An ending pressed too early: the fight goes on as it was, on the TV too.
      save(campaign, { ...found, ended: false }, true);
      return 'page';
    case 'fight-undo': {
      const blow = ui.struck?.state === state ? ui.struck.attempt : null;
      const what = undo(campaign, encounter);
      if (what === null) return false;
      // The hit stands, its damage waits again: another number, or one more step back.
      ui.struck = null;
      ui.mode = blow ? { kind: 'result', attempt: blow } : { kind: 'idle' };
      ui.picked = null;
      ui.notice = `Отменено: ${what}`;
      return 'redraw';
    }
    case 'fight-end-ask':
      ui.mode = { kind: 'end' };
      return 'redraw';
    case 'fight-idle':
      ui.mode = (mode.kind === 'join' ? ui.waits : null) ?? { kind: 'idle' };
      ui.waits = null;
      ui.notice = null;
      return 'redraw';
    case 'fight-order':
      ui.mode = { kind: 'order' };
      return 'redraw';
    case 'fight-order-set': {
      const typedIn = orderTyped(state, target.closest('.slip'));
      if (typedIn !== state) commit(typedIn);
      ui.mode = { kind: 'idle' };
      ui.picked = null;
      ui.notice = null;
      return 'redraw';
    }
    case 'fight-notes':
      ui.mode = { kind: 'notes' };
      return 'redraw';
    case 'fight-log':
      ui.mode = { kind: 'log' };
      return 'redraw';
    case 'fight-join-open':
      if (mode.kind === 'area' || mode.kind === 'target' || mode.kind === 'result') ui.waits = mode;
      ui.mode = { kind: 'join' };
      return 'redraw';
    case 'fight-pick':
      return pick(campaign, found, id) ? 'redraw' : false;
    case 'fight-target':
    case 'fight-target-anyway':
      return pick(campaign, found, id, act === 'fight-target-anyway') ? 'redraw' : false;
    case 'fight-by':
      // The typed damage is another hero's (finding 12).
      if (mode.kind !== 'target' || mode.damage === undefined || !fighter(state, id)) return false;
      ui.mode = { ...mode, attacker: id };
      ui.picked = id;
      return 'redraw';
    case 'fight-combine':
      if (mode.kind === 'target' && mode.damage !== undefined && mode.extra)
        ui.mode = { ...mode, damage: mode.damage + mode.extra, extra: 0 };
      else if (
        mode.kind === 'result' &&
        mode.attempt.damage !== null &&
        !mode.attempt.applied &&
        mode.attempt.extra
      )
        ui.mode = {
          ...mode,
          attempt: { ...mode.attempt, damage: mode.attempt.damage + mode.attempt.extra, extra: 0 },
        };
      return 'redraw';
    case 'fight-dash':
    case 'fight-forced':
      commit(allowMove(state, id, act === 'fight-dash'));
      ui.notice = null;
      return 'redraw';
    case 'fight-delay':
      commit(delay(state));
      ui.picked = null;
      return 'redraw';
    case 'fight-leave':
      commit(leave(state, id));
      ui.picked = null;
      ui.mode = { kind: 'idle' };
      return 'redraw';
    case 'fight-attack':
      ui.picked = id;
      ui.mode = { kind: 'target', attacker: id, attack: Number(target.dataset['attack'] ?? 0) };
      return 'redraw';
    case 'fight-hit-anyway': {
      // The master rules that a miss has struck: a cover forgotten, a story that wants it.
      if (mode.kind !== 'result' || mode.attempt.outcome !== 'miss') return false;
      const [by, at] = [mode.attempt.attacker, mode.attempt.target].map((x) => fighter(state, x));
      commit(
        writeLine(state, {
          text: `${by?.name ?? ''} всё-таки попадает по цели: ${at?.name ?? ''}`,
          public: true,
        }),
      );
      ui.mode = { kind: 'result', attempt: { ...mode.attempt, outcome: 'hit' } };
      return 'redraw';
    }
    case 'fight-damage-roll': {
      if (mode.kind !== 'result') return false;
      const a = fighter(state, mode.attempt.attacker);
      const block = attackOf(campaign, encounter, a, mode.attempt.attack);
      if (!block) return false;
      const formula = damageFormula(block.damage, mode.attempt.outcome === 'critical');
      const result = roller(spec(formula, `${a?.name ?? ''}: урон`));
      ui.mode = { kind: 'result', attempt: { ...mode.attempt, damage: Math.max(0, result.total) } };
      return 'redraw';
    }
    case 'fight-sneak': {
      if (mode.kind !== 'result' || mode.attempt.damage === null) return false;
      const by = fighter(state, mode.attempt.attacker);
      const arm = attackOf(campaign, encounter, by, mode.attempt.attack)?.name;
      const dice = by && sneakOf(heroOf(campaign, by), arm, mode.attempt.outcome === 'critical');
      if (!dice) return false;
      const extra = roller(spec(dice, `${by.name}: Скрытая атака`)).total;
      const total = mode.attempt.damage + extra;
      ui.mode = { ...mode, attempt: { ...mode.attempt, damage: total, sneaked: true } };
      return 'redraw';
    }
    case 'fight-cast': {
      const by = fighter(state, id);
      const hero = by && heroOf(campaign, by);
      const burst = hero ? burstsOf(hero)[Number(target.dataset['burst'] ?? 0)] : undefined;
      if (!by || !burst || attackBlocked(by)) return false;
      const thrown = roller(spec(burst.formula, `${by.name}: ${burst.name}`)).total;
      ui.mode = {
        kind: 'area',
        step: 'who',
        by: by.id,
        value: String(Math.max(0, thrown)),
        hit: {},
        ask: { ability: burst.save, dc: burst.dc, title: burst.name, negates: burst.negates },
      };
      return 'redraw';
    }
    case 'fight-area-saves': {
      if (mode.kind !== 'area' || !mode.ask) return false;
      const { ability } = mode.ask;
      ui.mode = saveForThem(state, mode, (f) => {
        const hero = heroOf(campaign, f);
        const bonus = hero
          ? saveBonus(hero.sheet, ability)
          : (foeOf(campaign, encounter, f)?.statBlock.savingThrows?.[ability] ?? 0);
        return roll(spec(`1к20${bonus < 0 ? '' : '+'}${String(bonus)}`, f.name)).total;
      });
      return 'redraw';
    }
    case 'fight-apply': {
      if (mode.kind !== 'result' || mode.attempt.damage === null) return false;
      commit(strike(state, mode.attempt, mode.attempt.damage));
      return 'redraw';
    }
    case 'fight-keypad': {
      const purpose = target.dataset['purpose'] as Keypad;
      ui.mode = {
        kind: 'keypad',
        target: id,
        purpose,
        value: '',
        ...(mode.kind === 'result' && purpose === 'hit' ? { attempt: mode.attempt } : {}),
      };
      return 'redraw';
    }
    case 'fight-hero-damage':
      ui.mode = { kind: 'keypad', target: id, purpose: 'hit', value: '' };
      return 'redraw';
    case 'fight-hp-phone':
    case 'fight-hp-offer': {
      const next = chooseHealth(campaign.id, state, id, target, act === 'fight-hp-phone');
      if (next === state) return false;
      save(campaign, { ...found, state: next }, false);
      return 'redraw';
    }
    case 'fight-hero-keep': {
      const key = fighter(state, id)?.source ?? id;
      const sheet = campaign.heroes.find((hero) => hero.key === key)?.sheet;
      if (!sheet) return false;
      commit(keepHeroHp(state, id, sheet.hitPoints.max));
      return 'redraw';
    }
    case 'fight-key': {
      if (mode.kind !== 'keypad') return false;
      const key = target.dataset['key'] ?? '';
      if (key === 'back') ui.mode = { ...mode, value: mode.value.slice(0, -1) };
      else if (/^\d$/.test(key) && mode.value.length < 3)
        ui.mode = { ...mode, value: (mode.value + key).replace(/^0+(?=\d)/, '') };
      else if (key === 'ok' && mode.value) {
        state = typed(state, mode, Number(mode.value));
        commit(state);
      }
      return 'redraw';
    }
    case 'fight-conditions':
      ui.mode = { kind: 'conditions', target: id, rounds: null };
      return 'redraw';
    case 'fight-rounds': {
      if (mode.kind !== 'conditions') return false;
      const r = target.dataset['rounds'];
      ui.mode = { ...mode, rounds: r === 'none' ? null : Number(r) };
      return 'redraw';
    }
    case 'fight-condition': {
      const condition = target.dataset['condition'] ?? '';
      if (mode.kind !== 'conditions' || !isCondition(condition)) return false;
      const has = (fighter(state, mode.target)?.conditions ?? []).some((c) => c.id === condition);
      commit(
        has
          ? removeCondition(state, mode.target, condition)
          : addCondition(state, mode.target, condition, mode.rounds),
      );
      ui.picked = mode.target;
      ui.mode = { kind: 'idle' };
      return 'redraw';
    }
    case 'fight-uncondition': {
      const condition = target.dataset['condition'] ?? '';
      if (!isCondition(condition)) return false;
      commit(removeCondition(state, id, condition));
      return 'redraw';
    }
    case 'fight-concentrate': {
      const f = fighter(state, id);
      if (!f) return false;
      commit(setConcentration(state, id, !(f.concentrating ?? false)));
      return 'redraw';
    }
    case 'fight-join': {
      const kind = target.dataset['kind'];
      const key = target.dataset['key'] ?? '';
      const [w, hgt] = gridOf(encounter);
      const cell = freeCellNear(
        { x: Math.floor(w / 2), y: Math.floor(hgt / 2) },
        w,
        hgt,
        state.fighters,
      );
      const foe = campaign.encounters
        .flatMap((e) => Object.values(e.foes))
        .find((f) => f.key === key);
      const person = campaign.people.find((p) => p.key === key);
      const hero = campaign.heroes.find((x) => x.key === key);
      if (kind === 'hero' && hero) {
        state = heroJoins(state, hero, cell, roll(initiativeRoll(hero.sheet)).total);
        // No phone spoke for the hero: the book keeps the hit points (playtest finding 10).
        if (!lastHeard(campaign.id, hero.key))
          state = keepHeroHp(state, hero.key, hero.sheet.hitPoints.max);
      } else if (kind === 'foe' && foe) {
        const init = roll(initiativeRoll(foe.statBlock.initiativeBonus)).total;
        state = join(state, { kind: 'foe', foe }, cell, init);
      } else if (kind === 'person' && person) {
        state = join(state, { kind: 'person', person }, cell, roll(initiativeRoll(0)).total);
      } else return false;
      commit(state);
      const added = state.fighters.find((f) => f.x === cell.x && f.y === cell.y);
      ui.picked = ui.waits ? null : (added?.id ?? null);
      ui.mode = ui.waits ?? { kind: 'idle' };
      ui.waits = null;
      return 'redraw';
    }
    default:
      return false;
  }
}

/** A figure pressed on the board, in the order or in a list: its slip, or the target asked for. */
export function pick(campaign: Campaign, found: Local, id: string, override = false): boolean {
  const mode = ui.mode;
  const target = fighter(found.state, id);
  if (!target) return false;
  if (mode.kind === 'area') {
    ui.mode = toggled(mode, id);
    return true;
  }
  if (mode.kind === 'target' && id !== mode.attacker) {
    const attacker = fighter(found.state, mode.attacker);
    if (!attacker || attackBlocked(attacker)) {
      ui.mode = { kind: 'idle' };
      ui.notice = 'Герой без сознания и не атакует.';
      return true;
    }
    let state: FightState;
    ui.notice = null;
    if (mode.damage !== undefined) {
      state = hurt(found.state, id, mode.damage, mode.attacker);
      ui.lastTarget.set(mode.attacker, id);
      ui.mode = { kind: 'idle' };
      ui.picked = id;
    } else {
      const encounter = encounterOf(campaign, found.state.encounter);
      const block = attackOf(campaign, encounter, attacker, mode.attack);
      // Out of reach: said first; the DM moves the figure or presses «всё равно».
      if (
        block &&
        !(override && mode.far === id) &&
        distanceFt(attacker, target) > attackRangeFt(block)
      ) {
        ui.mode = { ...mode, far: id };
        return true;
      }
      state = attempt(campaign, found, mode.attacker, id, mode.attack, roller, mode.heard);
      // The player has said the attack and will say the damage: its keys are open at once.
      const { mode: now } = ui as { mode: Mode };
      if (mode.typed && now.kind === 'result' && now.attempt.outcome !== 'miss')
        ui.mode = { kind: 'keypad', target: id, purpose: 'hit', value: '', attempt: now.attempt };
    }
    remember(campaign, found);
    save(campaign, { ...found, state }, false);
    return true;
  }
  ui.picked = id;
  ui.mode = { kind: 'idle' };
  ui.notice = null;
  return true;
}
