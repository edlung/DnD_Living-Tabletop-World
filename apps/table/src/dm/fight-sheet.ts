import { stepsOf } from './fight-moved.ts';
import type { Campaign, Encounter } from '../data.ts';
import { attackRangeFt, distanceFt, type Cell } from '../fight/rules.ts';
import { h, icon, raw, type Html } from '../html.ts';
import type { FightState, Fighter } from '../link.ts';
import type { BoardMarks } from '../tv/views.ts';
import { damageType, signed } from '../words.ts';
import { dmText } from './cards.ts';
import { areaSlip } from './fight-area.ts';
import { attackOf } from './fight-attacks.ts';
import { movesList } from './fight-gauge.ts';
import { isDown } from './fight-state.ts';
import {
  back,
  conditionsSlip,
  endSlip,
  figureSlip,
  joinSlip,
  keypadSlip,
  logSlip,
  resultSlip,
  targetSlip,
} from './fight-slip.ts';
import { orderSlip } from './fight-order.ts';
import type { Ui } from './fight-ui.ts';
import { holdBlock } from './fight-vigil.ts';
import { canHand } from './hand-ui.ts';

/**
 * The started fight as one sheet across the book (ADR 0078 §1): its head with the round, the faces
 * in the order of turns and the tools; the battle map with what the chosen figure can do drawn on
 * it; the slip beside or under the map; the foot with the last line, «Закончить бой» and «Следующий
 * ход». Ended, the sheet is the fight's summary.
 */

export function foeBlocks(encounter: Encounter): Html {
  return h`${Object.values(encounter.foes).map((foe) => {
    const s = foe.statBlock;
    return h`<article class="statblock">
      <header>${foe.token ? h`<img src="${foe.token.src}" alt="" />` : ''}<div><h4>${foe.name}</h4>
      <p class="statline"><span>КД <b>${s.armorClass}</b></span><span>Хиты <b>${s.hitPoints.max}</b></span><span>Скорость <b>${s.speedFt}</b> фт</span><span>Иниц. <b>${signed(s.initiativeBonus)}</b></span></p></div></header>
      <p class="muted">${foe.description}</p>
      <ul class="attacks">${s.attacks.map((a) => {
        const dmg = `${String(a.damage.count)}к${String(a.damage.sides)}${a.damage.bonus ? signed(a.damage.bonus).replace('−', '-') : ''}`;
        return h`<li><b>${a.name}</b> ${signed(a.bonus)} к попаданию, ${dmg.replace('-', '−')} ${damageType(a.damage.type)}
          <span class="attack-rolls"><button type="button" class="ref roll" data-act="roll" data-formula="1к20${signed(a.bonus).replace('−', '-')}" data-label="${foe.name}: ${a.name}">атака</button>
          <button type="button" class="ref roll" data-act="roll" data-formula="${dmg}" data-label="${foe.name}: урон">урон</button></span></li>`;
      })}${s.attacksPerAction > 1 ? h`<li class="muted">Атак за действие: ${s.attacksPerAction}</li>` : ''}</ul>
      ${movesList(s, foe.name)}
    </article>`;
  })}`;
}

function notesSlip(campaign: Campaign, encounter: Encounter): Html {
  return h`<button type="button" class="slip-back" data-act="fight-idle">${icon('left')}<span>Назад</span></button>
    <header class="slip-head"><div><span class="eyebrow">Бой · ${campaign.places[encounter.location]?.name ?? ''}</span><h3>Как вести бой</h3></div></header>
    <section class="how">${dmText(encounter.trigger)}</section>
    <section><h4 class="slip-sub">Противники</h4>${foeBlocks(encounter)}</section>`;
}

/** The figure whose slip is open: the one picked, or whoever's turn it is. */
export function pickedOf(state: FightState, ui: Ui): Fighter | undefined {
  return state.fighters.find((f) => f.id === ui.picked) ?? state.fighters[state.turn];
}

/** What the board draws over the map for the step the DM is at. */
export function marksOf(
  campaign: Campaign,
  encounter: Encounter,
  state: FightState,
  ui: Ui,
): BoardMarks {
  const picked = pickedOf(state, ui);
  const [w, hgt] = encounter.map?.grid ?? [
    encounter.battlefield.width,
    encounter.battlefield.height,
  ];
  const mode = ui.mode;
  if (mode.kind === 'target') {
    const attacker = state.fighters.find((f) => f.id === mode.attacker);
    const attack =
      attacker && mode.attack !== null
        ? (attackOf(campaign, encounter, attacker, mode.attack) ?? undefined)
        : undefined;
    const range = attack ? attackRangeFt(attack) : Infinity;
    const reach: Cell[] = [];
    if (attacker && range <= 30)
      for (let y = 0; y < hgt; y += 1)
        for (let x = 0; x < w; x += 1) {
          const d = distanceFt(attacker, { x, y });
          if (d > 0 && d <= range) reach.push({ x, y });
        }
    return {
      reach,
      targets: state.fighters
        .filter((f) => f.id !== mode.attacker && distanceFt(attacker ?? f, f) <= range)
        .map((f) => f.id),
      picked: mode.attacker,
    };
  }
  if (!picked) return {};
  const active = state.fighters[state.turn]?.id === picked.id;
  if (mode.kind !== 'idle' || !active || isDown(picked)) return { picked: picked.id };
  return { move: stepsOf(campaign, encounter, state, picked), picked: picked.id };
}

/** The slip of the step the DM is at: a figure's, a target's, an outcome's. */
export function slipOf(campaign: Campaign, encounter: Encounter, state: FightState, ui: Ui): Html {
  return h`${ui.mode.kind === 'keypad' || ui.mode.kind === 'area' ? '' : holdBlock(ui, state)}${stepOf(campaign, encounter, state, ui)}`;
}

function stepOf(campaign: Campaign, encounter: Encounter, state: FightState, ui: Ui): Html {
  const mode = ui.mode;
  switch (mode.kind) {
    case 'target':
      return targetSlip(campaign, encounter, state, mode, ui.notice);
    case 'result':
      return resultSlip(campaign, encounter, state, mode.attempt, mode.asked, ui.notice);
    case 'keypad':
      return keypadSlip(state, mode.target, mode.purpose, mode.value, {
        attempt: mode.attempt,
        last: mode.purpose === 'hit' ? ui.lastTarget.get(mode.target) : undefined,
      });
    case 'conditions':
      return conditionsSlip(state, mode.target, mode.rounds);
    case 'area':
      return areaSlip(state, mode, canHand());
    case 'join':
      return joinSlip(campaign, state);
    case 'order':
      return orderSlip(state, back);
    case 'log':
      return logSlip(state);
    case 'notes':
      return notesSlip(campaign, encounter);
    case 'end':
      return endSlip();
    case 'idle': {
      const f = pickedOf(state, ui);
      // Its notice has a place of its own over the slip, where it moves no key (`fight-leaf.ts`).
      return f ? figureSlip(campaign, encounter, state, f, null) : raw('');
    }
  }
}
