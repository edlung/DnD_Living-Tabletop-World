import type { Campaign, Encounter } from '../../data.ts';
import { castButton, dmText } from '../../dm/cards.ts';
import { marksOf, pickedOf, slipOf } from '../../dm/fight-sheet.ts';
import { downNote } from '../../dm/fight-gentle.ts';
import { gridOf, isDown, isOut, nextTurn } from '../../dm/fight-state.ts';
import { canUndo, encounterOf, forTv, local } from '../../dm/fight-store.ts';
import { fate, summary } from '../../dm/fight-summary.ts';
import { focus, ui as fightUi } from '../../dm/fight-ui.ts';
import { CONDITIONS } from '../../fight/conditions.ts';
import type { Cell } from '../../fight/rules.ts';
import { h, raw, type Html } from '../../html.ts';
import { tvAnswers, type FightState, type Fighter } from '../../link.ts';
import { art, type Look } from '../look.ts';
import { ink, pageHead, picture, seal } from '../kit.ts';
import { figureName } from '../../short-names.ts';
import { gazes, turnedOver } from '../facing.ts';
import { fighterArt } from '../tv/board.ts';
import { cx } from '../view.ts';
import { lies } from './casting.ts';
import type { Desk } from './desk.ts';

/**
 * The fight as one spread: on the left whose turn it is and what can be done, on the right the
 * board as it is printed in the book — the same squares as on the table — and the order of turns.
 * The rules, the steps and the presses are the table's own (`dm/fight.ts`).
 */
const faceOf = (campaign: Campaign, look: Look, f: Fighter): string | null => {
  const key = f.source ?? f.id;
  const known =
    campaign.heroes.some((x) => x.key === key) || campaign.people.some((x) => x.key === key);
  return known ? (look.face(key) ?? f.img) : (look.foe(f.id) ?? f.img);
};
const share = (f: Fighter): number =>
  f.hp !== null && f.maxHp ? Math.max(0, Math.min(1, f.hp / f.maxHp)) : 1;

function board(desk: Desk, encounter: Encounter, state: FightState): Html {
  const { campaign, look } = desk;
  const [w, hgt] = gridOf(encounter);
  const marks = marksOf(campaign, encounter, state, fightUi);
  const targets = new Set(marks.targets ?? []);
  const at = (c: Cell) =>
    raw(
      `style="left:${((c.x / w) * 100).toFixed(3)}%;top:${((c.y / hgt) * 100).toFixed(3)}%;width:${(100 / w).toFixed(3)}%;height:${(100 / hgt).toFixed(3)}%"`,
    );
  const cells = (list: readonly Cell[] | undefined, name: string) =>
    (list ?? []).map((c) => h`<i class="cell ${name}" ${at(c)}></i>`);
  const to = gazes(
    state.fighters.filter((f) => !isDown(f) && !isOut(f)),
    w,
  );
  const tokens = state.fighters.map((f, i) => {
    const src = faceOf(campaign, look, f);
    const turned = turnedOver(src, to.get(f.id) ?? 0) ? 'turned' : '';
    const number = /\s(\d+)$/.exec(f.name)?.[1];
    const conditions = (f.conditions ?? []).map((c) => CONDITIONS[c.id].name);
    return h`<button type="button" class="${cx('token', `side-${f.side}`, i === state.turn && 'is-turn', isDown(f) && 'is-down', conditions.length > 0 && 'is-marked', targets.has(f.id) && 'is-target', marks.picked === f.id && 'is-picked')}" data-k="t-${f.id}" data-token="${f.id}" style="left:${(((f.x + 0.5) / w) * 100).toFixed(2)}%;top:${(((f.y + 0.5) / hgt) * 100).toFixed(2)}%;--cells:${w};--k:${share(f).toFixed(3)}" aria-label="${f.name}${f.hp === null ? '' : `, хиты ${String(f.hp)} из ${String(f.maxHp ?? '')}`}${conditions.length ? `, ${conditions.join(', ')}` : ''}. Стрелки двигают фигуру">${src ? picture(src, turned) : h`<span>${f.name.slice(0, 1)}</span>`}${number ? h`<b>${number}</b>` : ''}${conditions.length ? h`<em>${conditions.join(', ')}</em>` : ''}</button>`;
  });
  return h`<div class="board" data-k="board" style="aspect-ratio:${w}/${hgt};--shape:${(w / hgt).toFixed(3)}">${encounter.map ? picture(encounter.map.src, 'ground') : ''}<div class="lines" style="background-size:${(100 / w).toFixed(4)}% ${(100 / hgt).toFixed(4)}%"></div>${cells(encounter.battlefield.difficult, 'rough')}${cells(encounter.battlefield.cover, 'cover')}${cells(marks.move, 'move')}${cells(marks.reach, 'reach')}${tokens}</div>`;
}

/** Everyone stands in view: up to eight in one row, more in two. */
const rowOf = (count: number): number => (count <= 8 ? Math.max(6, count) : Math.ceil(count / 2));

function order(desk: Desk, state: FightState): Html {
  const picked = pickedOf(state, fightUi);
  return h`<ol class="tents" data-k="tents" style="--n:${rowOf(state.fighters.length)}" aria-label="Кто за кем ходит">${state.fighters.map(
    (f, i) => {
      const src = faceOf(desk.campaign, desk.look, f);
      return h`<li data-k="${f.id}" class="${cx(`side-${f.side}`, i === state.turn && 'now', (isOut(f) || isDown(f)) && 'down', picked?.id === f.id && 'picked')}"><button type="button" data-act="fight-pick" data-id="${f.id}" aria-label="${f.name}, инициатива ${f.init}${i === state.turn ? ', ходит' : ''}" title="Инициатива ${f.init}">${src ? picture(src) : h`<span class="veil">${f.name.slice(0, 1)}</span>`}<b>${figureName(f.name)}</b><small>${f.hp === null ? 'у игрока' : `${String(f.hp)} из ${String(f.maxHp ?? f.hp)}`}</small><i class="blood" style="--k:${share(f).toFixed(3)}"></i></button></li>`;
    },
  )}</ol>`;
}

export function fightSpread(desk: Desk, key: string): { left: Html; right: Html } {
  const encounter = encounterOf(desk.campaign, key);
  if (!encounter) return { left: raw(''), right: raw('') };
  focus(key);
  const found = local(desk.campaign, encounter);
  const { state } = found;
  if (found.ended) return ended(desk, encounter, state);
  const now = state.fighters[state.turn];
  // Whose numbers stand on the page: another figure can be opened in anyone's turn.
  const shown = pickedOf(state, fightUi) ?? now;
  // The slips show the figures as this book has them painted.
  const dressed: FightState = {
    ...state,
    fighters: state.fighters.map((f) => ({ ...f, img: faceOf(desk.campaign, desk.look, f) })),
  };
  return {
    left: h`<div class="card war" data-k="war-l">${pageHead(shown && shown !== now ? figureName(shown.name) : now ? `Ходит ${figureName(now.name)}` : encounter.title, shown && shown !== now && now ? `Ход сейчас у другого: ${figureName(now.name)}.` : '', `Раунд ${String(state.round)}. ${encounter.title}`)}
      <div class="slip" data-k="slip">${slipOf(desk.campaign, encounter, dressed, fightUi)}</div></div>`,
    right: h`<div class="card war" data-k="war-r">${board(desk, encounter, state)}${order(desk, state)}
      <p class="event" aria-live="polite">${state.event ?? 'Фигурки можно вести рукой, на столе они пойдут следом.'}</p></div>`,
  };
}

/** What the slip is about: another figure, another step or another turn opens it at its head. */
export function slipAbout(desk: Desk): string | null {
  const encounter = desk.ui.fight ? encounterOf(desk.campaign, desk.ui.fight) : undefined;
  if (!encounter) return null;
  const { state, ended: over } = local(desk.campaign, encounter);
  const shown = pickedOf(state, fightUi) ?? state.fighters[state.turn];
  return [
    encounter.key,
    over ? 'over' : fightUi.mode.kind,
    shown?.id,
    state.turn,
    state.round,
  ].join(':');
}

/** Whether a burst is being told who was caught by it. */
export const burstWaits = (): boolean => fightUi.mode.kind === 'area';

/** Whoever the left page tells of stands at its foot, as in an old bestiary. */
export function fightFigure(desk: Desk, key: string): Html {
  const encounter = encounterOf(desk.campaign, key);
  const found = encounter ? local(desk.campaign, encounter) : null;
  if (!found || found.ended) return raw('');
  const shown = pickedOf(found.state, fightUi) ?? found.state.fighters[found.state.turn];
  const src = shown ? fighterArt(desk.campaign, desk.look, shown) : null;
  // From the left page it looks across at the board.
  return shown ? picture(src, cx('acting', turnedOver(src, 1) && 'turned')) : raw('');
}

/** Whether the figure lies over a word of its page; its picture's own margins are clear. */
function overWords(figure: HTMLElement, page: Element): boolean {
  const at = figure.getBoundingClientRect();
  const [left, top] = [at.left + at.width * 0.12, at.top + at.height * 0.04];
  const words = document.createTreeWalker(page, NodeFilter.SHOW_TEXT);
  const range = document.createRange();
  while (words.nextNode()) {
    if (!words.currentNode.nodeValue?.trim()) continue;
    range.selectNodeContents(words.currentNode);
    if ([...range.getClientRects()].some((r) => r.right > left && r.bottom > top)) return true;
  }
  return false;
}
/** The figure is an ornament: where its page needs the room it stands smaller, then steps aside. */
export function standAside(book: HTMLElement): void {
  const figure = book.querySelector<HTMLElement>('.spread > .leaf.l .acting');
  const page = figure?.closest('.leaf')?.querySelector('.body');
  if (!figure || !page) return;
  figure.dataset['liveStand'] = 'tall';
  if (overWords(figure, page)) figure.dataset['liveStand'] = 'small';
  if (figure.dataset['liveStand'] === 'small' && overWords(figure, page))
    figure.dataset['liveStand'] = 'aside';
}

/** What the master does with the whole fight, at the foot of its board. */
export function fightSeals(desk: Desk, key: string, extra = ''): Html {
  const encounter = encounterOf(desk.campaign, key);
  const found = encounter ? local(desk.campaign, encounter) : null;
  if (!found || found.ended) return raw('');
  const after = nextTurn(found.state);
  const next = after.fighters[after.turn];
  return h`<div class="seals ${extra}"><button type="button" class="seal big turn-on" data-k="turn-on" data-act="fight-next">${picture(art('seal-candle'))}<span>Следующий ход${next ? h`<small>дальше ${figureName(next.name)}</small>` : ''}</span></button>${seal({ act: 'fight-area' }, 'Удар по области', 'skull')}${seal({ act: 'fight-join-open' }, 'Добавить бойца', 'eye')}${seal({ act: 'g-tool', data: { tool: 'dice' } }, 'Кости', 'wheel', { on: desk.ui.tool === 'dice' })}${seal({ act: 'fight-end-ask' }, 'Закончить бой', 'swords')}</div>`;
}
/** The smaller things, at its head. */
export function fightHead(desk: Desk, key: string): Html {
  const encounter = encounterOf(desk.campaign, key);
  if (!encounter) return raw('');
  const found = local(desk.campaign, encounter);
  if (found.ended) return raw('');
  // Laid already, it is not offered again: the same press would take it away. Without a screen the
  // next thing is a screen.
  const lying = lies(desk);
  const onTable =
    lying.kind !== 'fight' || lying.fight.encounter !== key
      ? castButton({ kind: 'fight', fight: forTv(found.state) }, 'Поле на стол', 'ink')
      : tvAnswers(desk.campaign.id)
        ? raw('')
        : ink({ act: 'g-tv' }, 'Открыть на телевизоре', { mark: 'eye', key: 'tv' });
  return h`${ink({ act: 'fight-undo' }, 'Шаг назад', { mark: 'turn', off: !canUndo(desk.campaign, key) })}${ink({ act: 'fight-notes' }, 'Как вести')}${ink({ act: 'fight-log' }, 'Ход боя')}${onTable}`;
}

function ended(desk: Desk, encounter: Encounter, state: FightState): { left: Html; right: Html } {
  const { campaign } = desk;
  const s = summary(state);
  const heroes = new Set(state.fighters.filter((f) => f.kind === 'hero').map((f) => f.id));
  const fell = s.lines.filter((l) => l.fell || l.down).map((l) => figureName(l.name));
  const waits = state.log?.some((l) => l.hurtId && l.accepted === undefined) === true;
  const log = [...(state.log ?? [])].reverse();
  // What a hero walks away with; of a foe nobody asks any more.
  const left = (id: string): Html => {
    const f = heroes.has(id) ? state.fighters.find((x) => x.id === id) : undefined;
    return f && f.hp !== null ? h`${f.hp}<small> / ${f.maxHp ?? f.hp}</small>` : raw('');
  };
  return {
    left: h`<div class="card war" data-k="over-l">${pageHead(state.fighters.some((f) => f.side === 'hostile' && !isOut(f) && !isDown(f)) ? 'Бой окончен' : 'Поле чистое', `Раундов: ${String(s.rounds)}. ${fell.length ? `Падали: ${fell.join(', ')}.` : 'Никто не пал.'}`, encounter.title)}
      <div class="how">${downNote(campaign, state)}<table class="sum-table"><thead><tr><th>Кто</th><th>Нанёс</th><th>Получил</th><th>Хиты</th><th></th></tr></thead><tbody>${s.lines.map(
        (l) =>
          h`<tr class="side-${l.side}"><td>${l.name}</td><td>${l.dealt}</td><td>${l.taken}${l.declared ? h` <small>объявлено ${l.declared}</small>` : ''}</td><td>${left(l.id)}</td><td>${fate(l, heroes.has(l.id))}</td></tr>`,
      )}</tbody></table>
      <p class="soft">Раны остаются с героями: их видно на закладке «Герои» и в следующем бою. Вернёт хиты привал.</p>
      ${waits ? h`<p class="soft" role="status">Ожидается ответ игрока об уроне. Число сменится, когда телефон его подтвердит.</p>` : ''}${s.lines.some((l) => l.declared) ? h`<p class="soft">«Объявлено» назвали вы, «получил» снял у себя игрок.</p>` : ''}
      <div class="do1">${seal({ act: 'fight-close' }, 'Убрать поле', 'swords', { big: true })}</div>
      ${ink({ act: 'fight-resume' }, 'Вернуться в бой', { mark: 'turn' })}</div></div>`,
    right: h`<div class="card war" data-k="over-r">${pageHead('Как это было')}<ol class="annals">${log.filter((l) => !/: хиты ведёт мастер \(/.test(l.text)).map((l) => h`<li class="${l.public ? '' : 'soft'}"><small>${l.round}</small><span>${l.text}</span></li>`)}</ol>
      <details data-k="trigger"><summary>Как вести этот бой</summary>${dmText(encounter.trigger)}</details></div>`,
  };
}
