import { eveningOn, journalOf, evenings, spoken } from '../../dm/journal.ts';
import { groupWords, type Campaign } from '../../data.ts';
import { paceAt } from '../../dm/journal-ui.ts';
import { paceWords } from '../../dm/pace.ts';
import { seatOf } from '../../dm/phones.ts';
import { relayAvailable } from '../../remote/relay.ts';
import { healthOf } from '../../dm/hero-health.ts';
import { h, raw, type Html } from '../../html.ts';
import { evening } from '../../words.ts';
import { face, ink, ornament, sign } from '../kit.ts';
import { beside, penSeals } from '../pen/beside.ts';
import { manuscript } from '../pen/manuscript.ts';
import { writing } from '../pen/state.ts';
import { cx } from '../view.ts';
import { readAlong, stepCard } from './card.ts';
import { beginSeal, gather, justClosed } from './gather.ts';
import { glance } from './glance.ts';
import { help } from './help.ts';
import { hintLine } from './hints.ts';
import { letters } from './letters.ts';
import { ownNote } from './notes.ts';
import { beginLine, onwardLine } from './onward.ts';
import {
  BEHIND,
  chapterAt,
  isStory,
  leafAt,
  placeAt,
  spreadOf,
  type Desk,
  type Tab,
} from './desk.ts';
import { fightHead, fightFigure, fightSeals, fightSpread } from './fight-leaf.ts';
import { encounterOf } from '../../dm/fight-store.ts';
import { rehearsing } from '../../dm/rehearsal.ts';
import { playedOut } from '../../dm/evening-close.ts';
import { closingCard } from './closing.ts';
import { diceTray } from './dice-tray.ts';
import { endingCard, SPREADS, TABS } from './leaves.ts';
import { looseSheet, sheetClasses, sheetMark } from './sheets.ts';
import { sceneHead, storyLeaf } from './story.ts';
import { here, playing, tableAt } from './table-at.ts';
import { awayLine, folio, whereabouts } from './whereabouts.ts';
import { backToStep, backToStory, mainSeal, sealsRow, toolCard } from './tools.ts';

/** The open book as it lies on the screen: covers, bookmarks, two pages, their feet. */
const side = (to: 'l' | 'r', words: string): Html =>
  h`<button type="button" class="only1" data-act="g-side" data-side="${to}">${words}</button>`;

/** Where the way to the right page leads, when the book is held one page at a time. */
const OVER: Partial<Record<Tab, string>> = {
  gather: 'К началу вечера',
  about: 'Что сказать столу',
  truth: 'К вечерам',
  help: 'Что нажимается',
  story: 'К картине и ответам',
  contents: 'К сценам',
  world: 'К месту',
  people: 'Кто это',
  heroes: 'К листу героя',
  path: 'Только для вас',
  guest: 'Кем будет',
  past: 'Кто пойдёт',
  made: 'К герою',
  journal: 'К концу вечера',
  finds: 'К находке',
  table: 'Что положить',
  rules: 'К состояниям',
  school: 'Слова игры',
};

/** How the evening goes, at the head of the right page. */
function pace(desk: Desk): Html {
  const lines = journalOf(desk.campaign);
  if (rehearsing(desk.campaign.id))
    return h`<span class="rehearsal">Репетиция: ничего не пишется</span>${ink({ act: 'g-practice' }, 'Закончить', { key: 'practice' })}`;
  if (!eveningOn(lines))
    return h`<span class="soft">${justClosed(desk.campaign) ? 'Вечер закончен' : 'Вечер не начат'}</span>${desk.ui.tab === 'gather' ? '' : ink({ act: 'g-tab', data: { tab: 'gather' } }, 'К сбору')}`;
  const all = evenings(lines);
  const began = all[all.length - 1]?.[0]?.at ?? Date.now();
  const plan = desk.ui.tab === 'story' ? paceAt(desk.campaign, leafAt(desk)) : null;
  return h`<span>Вечер идёт ${spoken(Math.max(1, Math.round((Date.now() - began) / 60_000)))}${
    plan
      ? h`<span class="pace" title="По плану эта сцена с ${String(plan.from)}-й по ${String(plan.to)}-ю минуту вечера">, ${paceWords(plan)}</span>`
      : ''
  }</span>${desk.ui.tab === 'story' || desk.ui.tab === 'gather' ? '' : backToStory(desk)}`;
}

/** The party at the foot: a face each, with the hit points the phone or the master told last. */
function party(desk: Desk): Html {
  const { campaign, look } = desk;
  const heard = campaign.heroes.filter((hero) => seatOf(campaign.id, hero.key) > 0);
  return h`<ul class="party" aria-label="Отряд">${campaign.heroes.map((hero) => {
    const { hp, max } = healthOf(campaign, hero);
    return h`<li data-k="${hero.key}"><button type="button" data-act="g-hero" data-key="${hero.key}" class="${cx(hp <= max / 3 && 'low', hp === 0 && 'out')}" aria-label="${hero.name}, хиты ${hp} из ${max}" title="${hero.name}: хиты ${hp} из ${max}${heard.includes(hero) ? ', телефон на связи' : ''}">${face(look.face(hero.key))}${heard.includes(hero) ? h`<span class="lit">${sign('candle')}</span>` : ''}<b>${hp}</b></button></li>`;
  })}</ul>${
    relayAvailable() && heard.length
      ? h`<span class="sr" role="status" aria-label="Телефоны: слышно героев — ${heard.length} из ${campaign.heroes.length}">Телефоны: слышно героев — ${heard.length} из ${campaign.heroes.length}</span>`
      : ''
  }`;
}

const hand = (step: 1 | -1, off: boolean): Html =>
  h`<button type="button" class="turn ${step > 0 ? 'next' : 'back'}" data-act="g-turn" data-step="${step}" aria-label="${step > 0 ? 'Следующая страница' : 'Страница назад'}" ${off ? 'disabled' : ''}>${ornament('hand')}</button>`;

/** What lies round the pages: the tray of dice, the notices. */
export const shell = (campaign: Campaign): Html =>
  // `dm`: the slips the table's own modules lay over the book look for the root by this name.
  h`<div class="dm grimoire"><div class="bk-host"></div>
    <div class="bk-dice" hidden>${diceTray(campaign)}<button type="button" class="ink bk-dice-off" data-act="g-tool" data-tool="dice"><span>Убрать кости</span></button></div>
    <div class="toasts" aria-live="polite"></div></div>`;

/** The pages of a story that can be written on. */
const PENNED: readonly Tab[] = ['story', 'contents', 'world', 'people', 'about'];
/** The pen is taken and laid down at the head of the left page of a story of one's own (ADR 0124). */
const penWord = ({ campaign, ui }: Desk): Html =>
  campaign.mine && !(ui.tab === 'story' && ui.fight) && PENNED.includes(ui.tab)
    ? h`<button type="button" class="${cx('run-pen', ui.pen && 'on')}" data-k="pen" data-act="${ui.pen ? 'pen-down' : 'pen-up'}" aria-pressed="${String(ui.pen !== null)}">${sign(ui.pen ? 'eye' : 'quill')}<span>${ui.pen ? 'Читать' : 'Писать'}</span></button>`
    : raw('');

/** The story's first page. */
const isFirst = ({ leaves, ui }: Desk): boolean => !isStory(leaves[ui.index - 1]) && ui.sub === 0;

export function pages(desk: Desk, draw: () => void = () => undefined): Html {
  const { campaign, leaves, ui } = desk;
  const leaf = leafAt(desk);
  const behind = BEHIND[ui.tab] ?? ui.tab;
  const fight = ui.tab === 'story' ? ui.fight : null;
  const own = fight ? null : writing(desk);
  /** The scene's page under the pen. */
  const pen = own && ui.tab === 'story' ? own : null;
  const story = ui.tab === 'story' && !fight && !pen;
  const table = tableAt(desk);
  // In a book nobody has played the ribbon lies where the game will begin.
  const ribbon = story && (table ? here(desk, table) : isFirst(desk));
  const spread = fight
    ? fightSpread(desk, fight)
    : pen
      ? { left: manuscript(desk, pen), right: beside(desk, pen, draw) }
      : ui.tab === 'story'
        ? { left: storyLeaf(desk), right: rightOf(desk) }
        : ui.tab === 'gather'
          ? gather(desk)
          : ui.tab === 'help'
            ? help(desk)
            : SPREADS[ui.tab](desk);
  // The table is seen at the foot of every page but those that show it large.
  const small = fight || ui.tab === 'gather' || ui.tab === 'table' ? raw('') : glance(desk);
  const place = fight ? (encounterOf(campaign, fight)?.location ?? null) : placeAt(desk);
  const first = isFirst(desk);
  const isLast = !isStory(leaves[ui.index + 1]) && ui.sub >= spreadOf(desk, ui.index).length - 1;
  const next = hand(1, isLast);
  const group = groupWords(campaign);
  const closed = story && leaf.kind === 'ending' && playedOut(campaign, leaf.chapter);
  const act = story ? mainSeal(desk) : raw('');
  const figure = fight ? fightFigure(desk, fight) : raw('');
  return h`<div class="${cx('bk', `at-${ui.tab}`, fight && 'at-war', ui.side === 'r' && 'side-r', sheetClasses(desk))}" data-k="bk" style="--letters:${letters()}">
    ${['tl', 'tr', 'bl', 'br'].map((c) => h`<img decoding="sync" class="corner ${c}" data-k="${c}" src="${desk.look.piece('corner')}" alt="" />`)}
    <nav class="tabs" data-k="tabs" aria-label="Закладки">${TABS.map(([tab, name]) => h`<button type="button" data-k="${tab}" class="${behind === tab ? 'on' : ''}" data-act="g-tab" data-tab="${tab}" ${behind === tab ? raw('aria-current="page"') : ''}><span>${tab === 'story' && ui.fight ? 'Бой' : name}</span></button>`)}</nav>
    ${sheetMark(desk)}
    <div class="${cx('spread', fight && 'fsheet')}" data-k="spread" ${fight ? h`data-encounter="${fight}"` : ''}>
      <section class="${cx('leaf l', figure.text && 'figured')}" data-k="l" aria-label="Левая страница">
        <p class="run"><a href="#start">Закрыть книгу</a><button type="button" class="run-find" data-k="find" data-act="search" title="Найти в книге: имя, место, правило">Найти</button><span>${
          ui.tab === 'story'
            ? story
              ? whereabouts(desk)
              : fight && rehearsing(campaign.id)
                ? h`<i class="rehearsal">Репетиция: ничего не пишется</i>`
                : fight && !playing(desk)
                  ? h`<button type="button" class="runlink" data-k="begin" data-act="evening-start">${sign('candle')}<span>Вечер не начат: начать</span></button>`
                  : [evening(chapterAt(desk)), place ? campaign.places[place]?.name : '']
                      .filter(Boolean)
                      .join('. ')
            : group
        }</span>${penWord(desk)}${side('r', fight ? 'К полю' : pen ? 'О строке' : campaign.mine && ui.tab === 'about' ? 'Переплёт' : (OVER[ui.tab] ?? 'Правая страница'))}</p>
        ${
          story
            ? h`<div class="story" data-k="lb-${ui.index}-${ui.sub}">${sceneHead(desk)}${spread.left}${hintLine(desk)}</div>`
            : h`<div class="body scroll" data-k="lb-${ui.tab}-${fight ?? (pen ? `pen-${String(ui.index)}` : '')}" tabindex="0" role="region" aria-label="Левая страница">${own && !pen ? '' : hintLine(desk)}${spread.left}</div>`
        }
        ${story ? h`<div class="fore" data-k="fore">${beginLine(desk)}<span class="folio">${folio(desk)}</span>${onwardLine(desk)}</div>` : ''}<footer class="lfoot">${pen ? h`${hand(-1, first)}${ornament('tail', 'foot1')}${next}` : story ? h`${hand(-1, first)}${small}${party(desk)}${next}` : figure.text ? figure : h`${small}${ornament('tail', 'foot1')}`}${fight ? fightSeals(desk, fight, 'only1') : ui.tab === 'gather' ? h`<div class="only1 begin">${beginSeal(desk)}</div>` : own ? penSeals(desk, own, 'only1') : sealsRow(desk, 'only1')}</footer>
        ${ribbon ? h`<img decoding="sync" class="ribbon" src="${desk.look.ribbon()}" style="--band:${desk.look.ribbonWidth()}px" alt="" title="Лента: игра сейчас здесь" />` : ''}
      </section>
      <section class="leaf r" data-k="r" aria-label="Правая страница">
        <p class="run">${side('l', fight ? 'К ходу' : ui.tab === 'story' ? 'К тексту' : 'Назад')}${
          fight
            ? fightHead(desk, fight)
            : pen
              ? h`<span class="soft">Всё сохраняется само</span>`
              : story && ui.tool
                ? h`${rehearsing(campaign.id) ? h`<span class="rehearsal">Репетиция: ничего не пишется</span>` : h`<span></span>`}${backToStep()}`
                : ((story ? awayLine(desk) : null) ?? pace(desk))
        }</p>
        <div class="body scroll" tabindex="0" role="region" aria-label="Правая страница" data-k="rb-${ui.tab}-${fight ?? (pen ? `pen-${String(ui.index)}-${ui.pen?.pick?.what ?? ui.pen?.line ?? ''}` : (ui.tool ?? (closed ? 'closed' : 'card')))}">${spread.right}${story && !ui.tool ? ownNote(desk) : ''}</div>
        ${act.text ? h`<div class="act" data-k="act">${act}</div>` : ''}${story ? hintLine(desk, 'r') : ''}<footer class="rfoot">${fight ? fightSeals(desk, fight) : own ? penSeals(desk, own) : sealsRow(desk)}${story || pen ? next : ''}</footer>
        ${looseSheet(desk)}
      </section>
    </div></div>`;
  function rightOf(d: Desk): Html {
    if (d.ui.tool) return toolCard(d, d.ui.tool);
    return leaf.kind === 'ending'
      ? (closingCard(d, leaf.chapter) ??
          h`<div class="ending" data-k="ending">${stepCard(d)}${endingCard(d, leaf.chapter)}</div>`)
      : h`${stepCard(d)}${readAlong(d)}`;
  }
}
