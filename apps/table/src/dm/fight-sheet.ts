import type { Campaign, Encounter } from '../data.ts';
import { attackRangeFt, distanceFt, reachable, speedNow, type Cell } from '../fight/rules.ts';
import { h, icon, raw, type Html } from '../html.ts';
import type { FightState, Fighter } from '../link.ts';
import { fightBoard, type BoardMarks } from '../tv/views.ts';
import { damageType, signed } from '../words.ts';
import { castButton, dmText } from './cards.ts';
import { areaSlip } from './fight-area.ts';
import { attackOf } from './fight-attacks.ts';
import { movesList } from './fight-gauge.ts';
import { isDown, isOut } from './fight-state.ts';
import type { Local } from './fight-store.ts';
import { canUndo, forTv } from './fight-store.ts';
import {
  conditionsSlip,
  endSlip,
  figureSlip,
  foeOf,
  joinSlip,
  keypadSlip,
  logSlip,
  resultSlip,
  targetSlip,
} from './fight-slip.ts';
import { downNote } from './fight-gentle.ts';
import { fate, summary } from './fight-summary.ts';
import type { Ui } from './fight-ui.ts';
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

function marksOf(campaign: Campaign, encounter: Encounter, state: FightState, ui: Ui): BoardMarks {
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
  const foe = picked.kind === 'hero' ? null : foeOf(campaign, encounter, picked);
  const hero = campaign.heroes.find((x) => x.key === (picked.source ?? picked.id));
  const speed = speedNow(
    foe?.statBlock.speedFt ?? hero?.sheet.speedFt ?? 30,
    picked.conditions ?? [],
  );
  const others = state.fighters.filter((f) => f.id !== picked.id && !isOut(f));
  const move = reachable(
    picked,
    Math.max(0, speed * (picked.dash ? 2 : 1) - (picked.walked ?? 0)),
    {
      width: w,
      height: hgt,
      difficult: encounter.battlefield.difficult ?? [],
      blocked: others.filter((f) => f.side !== picked.side && !isDown(f)),
      taken: others,
    },
  );
  return { move, picked: picked.id };
}

function slipOf(campaign: Campaign, encounter: Encounter, state: FightState, ui: Ui): Html {
  const mode = ui.mode;
  switch (mode.kind) {
    case 'target':
      return targetSlip(campaign, encounter, state, mode, ui.notice);
    case 'result':
      return resultSlip(campaign, encounter, state, mode.attempt, mode.asked);
    case 'keypad':
      return keypadSlip(state, mode.target, mode.purpose, mode.value);
    case 'conditions':
      return conditionsSlip(state, mode.target, mode.rounds);
    case 'area':
      return areaSlip(state, mode, canHand());
    case 'join':
      return joinSlip(campaign, state);
    case 'log':
      return logSlip(state);
    case 'notes':
      return notesSlip(campaign, encounter);
    case 'end':
      return endSlip();
    case 'idle': {
      const f = pickedOf(state, ui);
      return f ? figureSlip(campaign, encounter, state, f, ui.notice) : raw('');
    }
  }
}

function faces(state: FightState, picked: string | undefined): Html {
  return h`<ol class="faces" aria-label="Очерёдность">${state.fighters.map((f, index) => {
    const share = f.hp !== null && f.maxHp ? Math.max(0, Math.min(1, f.hp / f.maxHp)) : null;
    const cls = [
      `side-${f.side}`,
      index === state.turn ? 'is-turn' : '',
      isOut(f) || isDown(f) ? 'is-down' : '',
      picked === f.id ? 'is-picked' : '',
    ].join(' ');
    return h`<li class="${cls}"><button type="button" class="face" data-act="fight-pick" data-id="${f.id}" aria-label="${f.name}, инициатива ${f.init}${index === state.turn ? ', ходит' : ''}">
      ${f.img ? h`<img src="${f.img}" alt="" />` : h`<span class="face-letter">${f.name.slice(0, 1)}</span>`}
      ${index === state.turn ? h`<span class="face-flag">Ходит</span>` : ''}
      <span class="face-init">${f.init}</span>
      ${share !== null ? h`<i class="face-bar" style="--hp:${share.toFixed(3)}"></i>` : ''}
      ${(f.conditions ?? []).length ? h`<i class="face-cond">${(f.conditions ?? []).length}</i>` : ''}
    </button><span class="face-name">${f.name}</span></li>`;
  })}</ol>`;
}

function summarySheet(campaign: Campaign, encounter: Encounter, state: FightState): Html {
  const s = summary(state);
  const fell = s.lines.filter((l) => l.fell).map((l) => l.name);
  const heroes = new Set(state.fighters.filter((f) => f.kind === 'hero').map((f) => f.id));
  return h`<div class="fsheet is-summary" data-encounter="${encounter.key}">
    <header class="fsheet-head"><div class="fsheet-title"><span class="eyebrow">Бой окончен · ${campaign.places[encounter.location]?.name ?? ''}</span><h2>${encounter.title}</h2></div></header>
    <div class="summary">
      <p class="summary-lead">Раундов: <b>${s.rounds}</b>${fell.length ? h` · Падали в бою: <b>${fell.join(', ')}</b>` : s.fallen.length ? '' : ' · Никто не пал'}${s.fallen.length ? h` · К концу боя без сознания или повержены: <b>${s.fallen.join(', ')}</b>` : fell.length ? ' · К концу все на ногах' : ''}</p>
      ${downNote(campaign, state)}
      <table class="summary-table"><thead><tr><th>Участник</th><th>Нанёс урона</th><th>Получил</th><th></th></tr></thead>
      <tbody>${s.lines.map((l) => h`<tr class="side-${l.side}"><td>${l.name}</td><td>${l.dealt}</td><td>${l.taken}${l.declared ? h` <small class="summary-said">объявлено ${l.declared}</small>` : ''}</td><td>${fate(l, heroes.has(l.id))}</td></tr>`)}</tbody></table>
      ${state.log?.some((l) => l.hurtId && l.accepted === undefined) ? h`<p class="muted small" role="status">Ожидается ответ игрока об уроне. Итог обновится, когда карточка подтвердит число.</p>` : ''}
      ${s.lines.some((l) => l.declared) ? h`<p class="muted small">«Объявлено» — урон, который мастер назвал герою с телефоном; «получил» — то, что игрок снял у себя.</p>` : ''}
      <p class="muted small">В книгах нет показателя опасности существ, поэтому опыт не считается: уровень героев мастер поднимает на странице «Начало».</p>
      <div class="slip-row"><button type="button" class="paper-btn" data-act="go-level">Уровень стола</button></div>
      <div class="slip-row"><button type="button" class="paper-btn is-primary" data-act="fight-close">Закрыть итог</button>
      <button type="button" class="paper-btn" data-act="fight-resume">Вернуться в бой</button></div>
      ${(state.log ?? []).length ? h`<section class="summary-log"><h4 class="slip-sub">Журнал боя</h4><ol class="fight-log">${[...(state.log ?? [])].reverse().map((l) => h`<li class="${l.public ? '' : 'is-private'}"><small>р. ${l.round}</small> ${l.text}</li>`)}</ol></section>` : ''}
    </div>
  </div>`;
}

export function fightSheet(campaign: Campaign, encounter: Encounter, found: Local, ui: Ui): Html {
  const { state } = found;
  if (found.ended) return summarySheet(campaign, encounter, state);
  const picked = pickedOf(state, ui);
  const marks = marksOf(campaign, encounter, state, ui);
  const targeting = ui.mode.kind === 'target';
  return h`<div class="fsheet ${targeting ? 'is-targeting' : ''}" data-encounter="${encounter.key}">
    <header class="fsheet-head">
      <div class="fsheet-title"><span class="eyebrow">Бой · ${campaign.places[encounter.location]?.name ?? ''}</span><h2>${encounter.title}</h2></div>
      <span class="round-label" aria-label="Раунд ${state.round}"><small>Раунд</small><b>${state.round}</b></span>
      ${faces(state, picked?.id)}
      <nav class="fsheet-tools" aria-label="Бой">
        <button type="button" class="tool-tag" data-act="fight-notes" title="Как вести бой">${icon('book')}<span>Как вести</span></button>
        <button type="button" class="tool-tag" data-act="fight-join-open" title="Добавить в бой">${icon('plus')}<span>Добавить</span></button>
        <button type="button" class="tool-tag" data-act="fight-area" title="Урон сразу по нескольким фигурам">${icon('dice')}<span>По области</span></button>
        <button type="button" class="tool-tag" data-act="fight-log" title="Журнал боя">${icon('scroll')}<span>Журнал</span></button>
        ${castButton({ kind: 'fight', fight: forTv(state) }, 'На ТВ', 'tool-tag')}
      </nav>
    </header>
    <div class="fsheet-body">
      <div class="fsheet-board">${fightBoard(campaign, state, true, marks)}</div>
      <aside class="slip" aria-label="Карточка">${slipOf(campaign, encounter, state, ui)}</aside>
    </div>
    <footer class="fsheet-foot">
      <span class="foot-tags"><button type="button" class="end-tag" data-act="fight-end-ask" aria-label="Закончить бой">${icon('flag')}<span>Закончить бой</span></button>
      <button type="button" class="end-tag undo-tag" data-act="fight-undo" aria-label="Отменить последнее действие" ${canUndo(campaign, encounter.key) ? '' : 'disabled'}>${icon('undo')}<span>Отменить</span></button></span>
      <p class="fsheet-event" aria-live="polite">${state.event ?? 'Фигуры двигаются пальцем; нажмите на фигуру, чтобы открыть её карточку.'}</p>
      <button type="button" class="primary next-turn" data-act="fight-next">${icon('next')}<span>Следующий ход</span></button>
    </footer>
  </div>`;
}
