import { figureName } from '../short-names.ts';
import type { Campaign, Encounter, Hero } from '../data.ts';
import { CONDITION_IDS, CONDITIONS, type ConditionId } from '../fight/conditions.ts';
import { DOWN_WORD } from './fight-gentle.ts';
import {
  speedNow,
  attackRangeFt,
  damageFormula,
  deathState,
  distanceFt,
  isRanged,
  type AttackShape,
} from '../fight/rules.ts';
import { h, icon, raw, type Html } from '../html.ts';
import type { FightState, Fighter } from '../link.ts';
import { ABILITIES, ABILITY, damageType, hits as hitPoints, roundsOf, signed } from '../words.ts';
import { attackOf, attacksOf, burstsOf, foeOf, heroOf, sneakOf } from './fight-attacks.ts';
import { movesList } from './fight-gauge.ts';
import { bookFoes } from './own-fight.ts';
import { dyingBlock } from './fight-vigil.ts';
import { owedAsk } from './fight-owed.ts';
import { healthChoice } from './health-choice.ts';
import { attackBlocked, isOut, keptHere, phoneSilent } from './fight-state.ts';
import type { Attempt, Keypad, Mode } from './fight-ui.ts';

/**
 * The slips of the fight's sheet (ADR 0078 §1–§6): the chosen figure's card with its attacks, hit
 * points and conditions, and the steps the DM goes through — a target, an attack's outcome, a
 * number typed, a condition, a creature joining, the log, how to run the fight, the end.
 */

/** A figure's block in the book: its own fight's foe, or the same creature from another fight. */
export { foeOf };

const SIDE: Readonly<Record<Fighter['side'], string>> = {
  party: 'герой',
  hostile: 'противник',
  neutral: 'нейтральный',
};

export const back = h`<button type="button" class="slip-back" data-act="fight-idle">${icon('left')}<span>Назад</span></button>`;

function face(f: Fighter, big = false): Html {
  return f.img
    ? h`<img class="slip-face ${big ? 'is-big' : ''}" src="${f.img}" alt="" />`
    : h`<span class="slip-face is-letter ${big ? 'is-big' : ''}">${f.name.slice(0, 1)}</span>`;
}

function ago(at: number | undefined): string {
  if (!at) return '';
  const minutes = Math.floor((Date.now() - at) / 60_000);
  return minutes < 1 ? 'только что' : `${String(minutes)} мин назад`;
}

function hpBlock(f: Fighter, gentle: boolean): Html {
  if (f.kind === 'hero' && !f.byDm) {
    if (f.hp === null)
      return h`<div class="slip-hp is-phone"><span>Хиты</span><b>у игрока</b><small>Телефон игрока пришлёт их, когда будет связь</small></div>`;
    const saves = f.saves;
    const dying = f.hp === 0 && saves;
    return h`<div class="slip-hp is-phone"><span>Хиты</span><b>${f.hp}<small>/${f.maxHp ?? ''}</small></b><small>с телефона · ${ago(f.heard)}</small>
      ${dying && !gentle ? h`<span class="slip-death" data-state="${deathState(saves)}">Спасброски: ${saves.ok} успех · ${saves.fail} провал</span>` : ''}</div>`;
  }
  if (f.hp === null)
    return h`<div class="slip-hp"><span>Хиты</span><b>—</b><small>не ведутся</small></div>`;
  const share = f.maxHp ? Math.max(0, Math.min(1, f.hp / f.maxHp)) : 1;
  return h`<div class="slip-hp"><span>Хиты</span><b>${f.hp}<small>/${f.maxHp ?? ''}</small></b>${f.temp ? h`<small>врем. ${f.temp}</small>` : ''}${f.byDm ? h`<small>ведёт мастер</small>` : ''}
    <i class="slip-bar" style="--hp:${share.toFixed(3)}"></i></div>`;
}

function conditionChips(f: Fighter): Html {
  const list = f.conditions ?? [];
  return h`<div class="slip-conditions">${list.map(
    (c) =>
      h`<span class="cond-chip" title="${CONDITIONS[c.id].line}">${CONDITIONS[c.id].name}${c.rounds === null ? '' : h`<small>${roundsOf(c.rounds)}</small>`}<button type="button" data-act="fight-uncondition" data-id="${f.id}" data-condition="${c.id}" aria-label="Снять: ${CONDITIONS[c.id].name}">${icon('close')}</button></span>`,
  )}
    <button type="button" class="cond-add" data-act="fight-conditions" data-id="${f.id}">${icon('plus')}<span>Состояние</span></button>
    <button type="button" class="cond-add ${f.concentrating ? 'is-on' : ''}" data-act="fight-concentrate" data-id="${f.id}" aria-pressed="${String(f.concentrating ?? false)}">Концентрация</button>
  </div>
  ${list.length ? h`<ul class="cond-lines">${list.map((c) => h`<li><b>${CONDITIONS[c.id].name}.</b> ${CONDITIONS[c.id].line}</li>`)}</ul>` : ''}`;
}

const rangeWords = (a: AttackShape): string => {
  const [near, far] = [a.normalRangeFt ?? attackRangeFt(a), attackRangeFt(a)];
  return near === far ? `${String(near)} фт` : `${String(near)}/${String(far)} фт`;
};

/** The spells its targets save against, for a hero the DM plays for: a press throws the damage. */
function burstList(hero: Hero, f: Fighter): Html {
  const bursts = burstsOf(hero);
  if (!bursts.length) return raw('');
  return h`<section class="slip-attacks"><h4>Заклинания со спасброском</h4>${bursts.map(
    (b, i) =>
      h`<button type="button" class="attack-btn" data-act="fight-cast" data-id="${f.id}" data-burst="${i}" ${attackBlocked(f) ? 'disabled' : ''}><b>${b.name}</b><span>${ABILITY[b.save].name}, Сл ${b.dc} · ${b.formula} · ${b.line}</span></button>`,
  )}</section>`;
}

export function figureSlip(
  campaign: Campaign,
  encounter: Encounter,
  state: FightState,
  f: Fighter,
  notice: string | null,
): Html {
  const active = state.fighters[state.turn]?.id === f.id;
  const foe = f.kind === 'hero' ? null : foeOf(campaign, encounter, f);
  const hero = heroOf(campaign, f);
  const baseSpeed = foe?.statBlock.speedFt ?? hero?.sheet.speedFt ?? 30;
  const speed = f.hp === 0 ? 0 : speedNow(baseSpeed, f.conditions ?? []);
  const attacks = attacksOf(campaign, encounter, f);
  const perAction = foe?.statBlock.attacksPerAction ?? hero?.sheet.attacksPerAction ?? 1;
  const kept = keptHere(f);
  // Whoever has no phone says the number aloud: its keys stand before the book's own throws.
  const first = kept || phoneSilent(f);
  const told =
    f.kind === 'hero'
      ? h`<section class="slip-attacks told-dice" data-k="told"><h4>${attacks.length ? 'Игрок бросает сам' : 'Атака героя'}</h4>
          <div class="slip-row"><button type="button" class="paper-btn" data-act="fight-keypad" data-id="${f.id}" data-purpose="attack" ${attackBlocked(f) ? 'disabled' : ''}>Атака: ввести число</button>
          <button type="button" class="paper-btn is-hurt" data-act="fight-hero-damage" data-id="${f.id}" ${attackBlocked(f) ? 'disabled' : ''}>Урон: ввести число</button></div>${first ? '' : h`<p class="muted small">Бросок с телефона придёт сюда сам.</p>`}</section>`
      : null;
  return h`<header class="slip-head">${face(f, true)}<div>
      <span class="eyebrow">${SIDE[f.side]}${active ? h` · <b class="flag">Ходит</b>` : ''}</span>
      <h3>${f.name}</h3></div></header>
    ${notice ? h`<p class="slip-notice" role="status">${notice}</p>` : ''}
    ${healthChoice(campaign.id, f)}${dyingBlock(f, campaign.noDeathSaves === true)}<div class="slip-stats">
      <div><span>КД</span><b>${f.ac ?? '—'}</b></div>
      ${hpBlock(f, campaign.noDeathSaves === true)}
      <div><span>Скорость</span><b>${speed}<small> фт</small></b></div>
      <div><span>Иниц.</span><button type="button" class="init-edit" data-act="fight-keypad" data-id="${f.id}" data-purpose="init" aria-label="Инициатива ${f.init}: изменить" title="Ввести инициативу, брошенную настоящим кубиком"><b>${f.init}</b>${icon('pen')}</button></div>
    </div>
    ${
      speed !== baseSpeed
        ? h`<p class="muted small">Базовая скорость — ${baseSpeed} фт. Сейчас — ${speed} фт.</p>`
        : ''
    }
    ${
      active && (f.walked ?? 0) > speed * (f.dash ? 2 : 1)
        ? h`<div class="slip-row">
     ${!f.dash && speed ? h`<button type="button" class="paper-btn" data-act="fight-dash" data-id="${f.id}">Рывок</button>` : ''}
     ${f.lastMove ? h`<button type="button" class="paper-btn" data-act="fight-forced" data-id="${f.id}">Вынужденное перемещение</button>` : ''}
     </div>`
        : ''
    }
    ${campaign.noDeathSaves && f.kind === 'hero' && f.hp === 0 ? h`<p class="slip-down" role="status">${DOWN_WORD}</p>` : ''}
    ${
      kept
        ? h`<div class="slip-row"><button type="button" class="paper-btn is-hurt" data-act="fight-keypad" data-id="${f.id}" data-purpose="damage">Урон</button>
      <button type="button" class="paper-btn" data-act="fight-keypad" data-id="${f.id}" data-purpose="heal">Лечение</button>
      <button type="button" class="paper-btn" data-act="fight-keypad" data-id="${f.id}" data-purpose="temp">Врем. хиты</button></div>`
        : f.kind === 'hero' && f.hp !== null
          ? h`<div class="slip-row"><button type="button" class="paper-btn is-hurt" data-act="fight-keypad" data-id="${f.id}" data-purpose="damage" title="Число уйдёт на телефон игрока: он принимает урон там">Урон — на телефон игрока</button></div>`
          : ''
    }
    ${
      phoneSilent(f)
        ? h`<div class="slip-takeover"><button type="button" class="paper-btn" data-act="fight-hero-keep" data-id="${f.id}">Вести хиты здесь</button>
      <p class="muted small">Телефона нет или он молчит — книга поведёт хиты героя сама. При расхождении с телефоном вы выберете, какие числа оставить.</p></div>`
        : ''
    }
    ${conditionChips(f)}
    ${told && first ? told : ''}
    ${
      attacks.length
        ? h`<section class="slip-attacks"><h4>Атаки${perAction > 1 ? h` <small>${perAction} за действие</small>` : ''}</h4>${hero ? h`<p class="muted small">${attackBlocked(f) ? 'Сейчас герой не может атаковать.' : 'Книга бросит за героя.'}</p>` : ''}${attacks.map(
            (a, index) =>
              h`<button type="button" class="attack-btn" data-act="fight-attack" data-id="${f.id}" data-attack="${index}" ${attackBlocked(f) ? 'disabled' : ''}>
                <b>${a.name}</b><span>${signed(a.bonus)} к попаданию · ${damageFormula(a.damage).replace('-', '−')} ${damageType(a.damage.type)} · ${isRanged(a) ? rangeWords(a) : `${String(a.reachFt ?? 5)} фт${a.thrown ? `, бросить на ${rangeWords(a)}` : ''}`}</span></button>`,
          )}</section>`
        : ''
    }
    ${hero && f.byDm ? burstList(hero, f) : ''}
    ${foe ? movesList(foe.statBlock, f.name) : ''}
    ${told && !first ? told : ''}
    ${
      foe?.statBlock.savingThrows
        ? h`<section class="slip-saves"><h4>Спасбросок</h4><div class="save-row">${ABILITIES.map(
            (a) => {
              const bonus = foe.statBlock.savingThrows?.[a] ?? 0;
              return h`<button type="button" class="save-btn" data-act="roll" data-formula="1к20${signed(bonus).replace('−', '-')}" data-label="${f.name}: спасбросок ${ABILITY[a].name}"><span>${ABILITY[a].short}</span><b>${signed(bonus)}</b></button>`;
            },
          )}</div></section>`
        : ''
    }
    <div class="slip-row is-quiet">
      ${active ? h`<button type="button" class="paper-btn is-quiet" data-act="fight-delay">Отложить ход</button>` : ''}
      <button type="button" class="paper-btn is-quiet" data-act="fight-leave" data-id="${f.id}">Убрать из боя</button>
    </div>`;
}

/** Who can be the target: everyone else, nearest first, with the distance and whether it reaches. */
export function targetSlip(
  campaign: Campaign,
  encounter: Encounter,
  state: FightState,
  mode: Extract<Mode, { kind: 'target' }>,
  notice: string | null = null,
): Html {
  const attacker = state.fighters.find((f) => f.id === mode.attacker);
  if (!attacker) return raw('');
  const attack = attackOf(campaign, encounter, attacker, mode.attack);
  const reach = attack ? attackRangeFt(attack) : Infinity;
  const far = state.fighters.find((f) => f.id === mode.far);
  const others = state.fighters
    .filter((f) => f.id !== attacker.id && !isOut(f))
    .map((f) => ({ f, d: distanceFt(attacker, f) }))
    .sort((a, b) => a.d - b.d);
  // Opponents first; the attacker's own side under «Свои» (finding 19).
  const row = ({ f, d }: (typeof others)[number]) =>
    h`<li><button type="button" class="target-btn ${d > reach ? 'is-far' : ''} side-${f.side}" data-act="fight-target" data-id="${f.id}">${face(f)}<span class="target-name">${f.name}</span><small>${d} фт${d > reach ? ' · не достаёт' : ''}${f.ac !== null ? ` · КД ${String(f.ac)}` : ''}</small></button></li>`;
  const foes = others.filter((o) => o.f.side !== attacker.side);
  const own = others.filter((o) => o.f.side === attacker.side);
  // A number typed for a hero may be another hero's: one press moves it (finding 12).
  const mates =
    mode.damage !== undefined && attacker.kind === 'hero'
      ? state.fighters.filter((f) => f.kind === 'hero' && !isOut(f))
      : [];
  const what =
    mode.damage !== undefined
      ? `Урон ${String(mode.damage)}: по кому?`
      : mode.heard
        ? `${attack?.name ?? 'Атака'} ${String(mode.heard.total)}: по кому?`
        : `${attack?.name ?? 'Атака'}: по кому?`;
  return h`${back}<header class="slip-head">${face(attacker)}<div><span class="eyebrow">${attacker.name}</span><h3>${what}</h3></div></header>
    ${mode.damage !== undefined ? damageChoices(mode.damage, mode.extra) : ''}
    ${owedAsk(state, mode)}
    ${notice ? h`<p class="slip-notice" role="status">${notice}</p>` : ''}
    ${
      far && distanceFt(attacker, far) > reach
        ? h`<div class="slip-warn" role="alert"><b>${far.name} не в досягаемости</b>
          <span>До цели ${distanceFt(attacker, far)} фт, атака достаёт на ${reach} фт. Передвиньте фигуру ближе или выберите другую цель.</span>
          <button type="button" class="paper-btn" data-act="fight-target-anyway" data-id="${far.id}">${mode.heard ? 'Всё равно засчитать бросок' : 'Всё равно бросить'}</button></div>`
        : h`<p class="muted small">Нажмите на фигуру на карте или в списке.</p>`
    }
    ${
      mates.length > 1
        ? h`<div class="by-row" role="group" aria-label="Чей урон"><span>Чей урон:</span>${mates.map((f) => h`<button type="button" class="by-chip" data-act="fight-by" data-id="${f.id}" aria-pressed="${f.id === attacker.id ? 'true' : 'false'}">${figureName(f.name)}</button>`)}</div>`
        : ''
    }
    <ul class="target-list">${foes.map(row)}</ul>
    ${own.length ? h`<h4 class="slip-sub target-own">Свои</h4><ul class="target-list is-own">${own.map(row)}</ul>` : ''}`;
}

const OUTCOME: Readonly<Record<Attempt['outcome'], string>> = {
  critical: 'Критическое попадание',
  hit: 'Попадание',
  miss: 'Промах',
};

const verdict = (a: Attempt): Html =>
  h`<div class="verdict is-${a.outcome}" role="status"><b>${OUTCOME[a.outcome]}</b>
      <span>${a.total} против КД ${a.ac}${a.cover ? ` (укрытие +${String(a.cover)})` : ''}${a.natural === 'twenty' ? ' · натуральная 20' : a.natural === 'one' ? ' · натуральная 1' : ''}${a.champion ? ` · ${String(a.champion)} на к20, Чемпион` : ''}</span></div>`;

export function resultSlip(
  campaign: Campaign,
  encounter: Encounter,
  state: FightState,
  a: Attempt,
  asked = false,
  notice: string | null = null,
): Html {
  const attacker = state.fighters.find((f) => f.id === a.attacker);
  const target = state.fighters.find((f) => f.id === a.target);
  if (!attacker || !target) return raw('');
  const block = attackOf(campaign, encounter, attacker, a.attack);
  const formula = block ? damageFormula(block.damage, a.outcome === 'critical') : null;
  // A hero whose hit points a phone keeps: the player marks the hit there.
  const isHero = target.kind === 'hero' && !target.byDm;
  // A Rogue without a phone: the extra dice are the book's to throw, once a turn, when it is fair.
  const sneak = attacker.byDm
    ? sneakOf(heroOf(campaign, attacker), block?.name, a.outcome === 'critical')
    : null;
  const hits = a.outcome !== 'miss';
  // Whoever throws on a phone throws the damage there too.
  const phone = attacker.kind === 'hero' && !attacker.byDm && !phoneSilent(attacker);
  return h`${back}<header class="slip-head">${face(attacker)}<div><span class="eyebrow">${attacker.name} → ${target.name}</span><h3>${a.label}</h3></div></header>
    ${notice ? h`<p class="slip-notice" role="status">${notice}</p>` : ''}
    ${verdict(a)}
    ${a.reasons.length ? h`<ul class="reasons">${a.mode ? h`<li><b>${a.mode === 'advantage' ? 'С преимуществом' : 'С помехой'}</b></li>` : ''}${a.reasons.map((r) => h`<li>${r}</li>`)}</ul>` : ''}
    ${
      hits
        ? a.damage === null
          ? h`${phone ? h`<p class="muted small">Урон бросает игрок на телефоне: число придёт сюда само.</p>` : ''}<div class="slip-row">${formula ? h`<button type="button" class="paper-btn ${phone ? '' : 'is-primary'}" data-act="fight-damage-roll">Бросить урон${phone ? ' здесь' : ''} ${formula.replace('-', '−')}</button>` : ''}
            <button type="button" class="paper-btn" data-act="fight-keypad" data-id="${target.id}" data-purpose="hit">Ввести урон</button></div>`
          : h`${owedAsk(state, { kind: 'result', attempt: a, asked })}<div class="slip-row"><button type="button" class="paper-btn is-primary is-hurt" data-act="fight-apply" >${isHero ? `${target.name}: −${hitPoints(a.damage)}` : `Снять ${hitPoints(a.damage)}`}</button>
              <button type="button" class="paper-btn" data-act="fight-keypad" data-id="${target.id}" data-purpose="hit">Другое число</button></div>
              <div class="damage-line"><span>Урон</span><b>${a.damage}</b></div>${sneak && !a.extra && !a.sneaked ? h`<div class="slip-row"><button type="button" class="paper-btn" data-act="fight-sneak">Скрытая атака: ещё ${sneak}</button></div>` : ''}${damageChoices(a.damage, a.extra)}`
        : h`<div class="slip-row"><button type="button" class="paper-btn" data-act="fight-idle">К бойцу</button><button type="button" class="paper-btn" data-act="fight-hit-anyway">Всё равно попал</button></div>`
    }`;
}

const KEYPAD_TITLE: Readonly<Record<Keypad, string>> = {
  damage: 'Урон',
  heal: 'Лечение',
  temp: 'Временные хиты',
  attack: 'Результат атаки',
  hit: 'Урон по цели',
  init: 'Инициатива',
};

export function keypadSlip(
  state: FightState,
  target: string,
  purpose: Keypad,
  value: string,
  o: { readonly attempt?: Attempt | undefined; readonly last?: string | undefined } = {},
): Html {
  const f = state.fighters.find((x) => x.id === target);
  if (!f) return raw('');
  // Whose hit points go is said by name: the blow's target, or the one this hero struck last.
  const at = state.fighters.find((x) => x.id === (o.attempt?.target ?? o.last));
  return h`${back}<header class="slip-head">${face(f)}<div><span class="eyebrow">${f.name}</span><h3>${purpose === 'hit' && at ? `Урон: ${at.name}` : KEYPAD_TITLE[purpose]}</h3></div></header>
    ${o.attempt ? verdict(o.attempt) : ''}
    <output class="keypad-value" aria-live="polite">${value || '0'}</output>
    <div class="keypad">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => h`<button type="button" data-act="fight-key" data-key="${n}">${n}</button>`)}
      <button type="button" data-act="fight-key" data-key="back" aria-label="Стереть">⌫</button>
      <button type="button" data-act="fight-key" data-key="0">0</button>
      <button type="button" class="is-ok" data-act="fight-key" data-key="ok" ${value ? '' : 'disabled'}>${purpose === 'attack' ? 'Дальше' : purpose === 'damage' || (purpose === 'hit' && at) ? 'Снять' : 'Готово'}</button></div>`;
}

const ROUNDS: readonly (number | null)[] = [null, 1, 2, 3, 10];
/** What a table marks again and again stands first, the rest as in the rules. */
const OFTEN: readonly ConditionId[] = [
  'prone',
  'grappled',
  'restrained',
  'poisoned',
  'frightened',
  'stunned',
];

export function conditionsSlip(state: FightState, target: string, rounds: number | null): Html {
  const f = state.fighters.find((x) => x.id === target);
  if (!f) return raw('');
  const has = new Set((f.conditions ?? []).map((c) => c.id));
  return h`${back}<header class="slip-head">${face(f)}<div><span class="eyebrow">${f.name}</span><h3>Состояние</h3></div></header>
    <p class="muted small">Сколько длится. Раунд кончается вместе с ходом этого существа.</p>
    <div class="rounds-row">${ROUNDS.map(
      (r) =>
        h`<button type="button" class="round-chip" data-act="fight-rounds" data-rounds="${r === null ? 'none' : r}" aria-pressed="${String(r === rounds)}">${r === null ? 'пока не снимут' : r === 10 ? 'минута' : roundsOf(r)}</button>`,
    )}</div>
    <div class="cond-grid">${[...OFTEN, ...CONDITION_IDS.filter((id) => !OFTEN.includes(id))].map(
      (id) =>
        h`<button type="button" class="cond-pick ${has.has(id) ? 'is-on' : ''}" data-act="fight-condition" data-condition="${id}" title="${CONDITIONS[id].line}"><b>${CONDITIONS[id].name}</b><small>${id === 'stunned' ? 'Оглушён. ' : ''}${CONDITIONS[id].line}</small></button>`,
    )}</div>`;
}

export function joinSlip(campaign: Campaign, state: FightState): Html {
  const foes = bookFoes(campaign);
  // Heroes taken out of the fight (by mistake, or back from elsewhere) can join again.
  const away = campaign.heroes.filter(
    (hero) => !state.fighters.some((f) => (f.source ?? f.id) === hero.key),
  );
  return h`${back}<header class="slip-head"><div><span class="eyebrow">В бой вступает</span><h3>Добавить в бой</h3></div></header>
    <p class="muted small">Инициатива бросится сама (её можно поправить на карточке); фигура встанет у середины карты — перетащите её.</p>
    ${
      away.length
        ? h`<h4 class="slip-sub">Герои не в бою</h4>
    <ul class="join-list">${away.map(
      (hero) =>
        h`<li><button type="button" class="target-btn" data-act="fight-join" data-kind="hero" data-key="${hero.key}">${(hero.mini?.src ?? hero.img?.thumb) ? h`<img class="slip-face" src="${hero.mini?.src ?? hero.img?.thumb ?? ''}" alt="" />` : h`<span class="slip-face is-letter">${hero.name.slice(0, 1)}</span>`}<span>${hero.name}</span><small>КД ${hero.sheet.armorClass}</small></button></li>`,
    )}</ul>`
        : ''
    }
    <p class="words"><button type="button" class="ink" data-act="g-guest"><span>Пришёл новый игрок? Сделать ему героя</span></button></p>
    <h4 class="slip-sub">Существа книги</h4>
    <ul class="join-list">${foes.map(
      (foe) =>
        h`<li><button type="button" class="target-btn" data-act="fight-join" data-kind="foe" data-key="${foe.key}">${foe.token ? h`<img class="slip-face" src="${foe.token.src}" alt="" />` : h`<span class="slip-face is-letter">${foe.name.slice(0, 1)}</span>`}<span>${foe.name}</span><small>КД ${foe.statBlock.armorClass} · хиты ${foe.statBlock.hitPoints.max}</small></button></li>`,
    )}</ul>
    <h4 class="slip-sub">Люди книги</h4>
    <ul class="join-list">${campaign.people.map(
      (p) =>
        h`<li><button type="button" class="target-btn" data-act="fight-join" data-kind="person" data-key="${p.key}">${(p.img?.thumb ?? p.mini?.src) ? h`<img class="slip-face" src="${p.img?.thumb ?? p.mini?.src ?? ''}" alt="" />` : h`<span class="slip-face is-letter">${p.name.slice(0, 1)}</span>`}<span>${p.name}</span><small>без чисел</small></button></li>`,
    )}</ul>`;
}

export function logSlip(state: FightState): Html {
  const lines = [...(state.log ?? [])].reverse();
  return h`${back}<header class="slip-head"><div><span class="eyebrow">Раунд ${state.round}</span><h3>Ход боя</h3></div></header>
    ${lines.length ? h`<ol class="fight-log">${lines.map((l) => h`<li class="${l.public ? '' : 'is-private'}"><small>${l.round}</small> ${l.text}</li>`)}</ol>` : h`<p class="muted">Пока ничего не случилось.</p>`}`;
}

export function endSlip(): Html {
  return h`${back}<header class="slip-head"><div><span class="eyebrow">Бой</span><h3>Закончить бой?</h3></div></header>
    <p>Книга покажет итог: раунды, кто пал, кто сколько нанёс и получил. Телевизор вернётся к месту.</p>
    <div class="slip-row"><button type="button" class="paper-btn is-primary" data-act="fight-end">Закончить и подвести итог</button></div>`;
}

function damageChoices(amount: number, extra?: number): Html {
  return h`<div class="slip-row">${extra ? h`<button type="button" class="paper-btn" data-act="fight-combine">Скрытая атака · добавить ${extra} (всего ${amount + extra})</button>` : ''}
 <button type="button" class="paper-btn" data-act="fight-area">Применить ${amount} по области</button></div>`;
}
