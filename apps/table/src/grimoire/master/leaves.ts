import { figureName } from '../../short-names.ts';
import { qr, heroLink } from '../../dm/atlas.ts';
import { castButton } from '../../dm/cards.ts';
import { closeSection } from '../../dm/evening-close.ts';
import { levelUp } from '../../dm/evening-extras.ts';
import { endingPaths } from '../../dm/growth-scene.ts';
import { broughtAlong, copyLine, whoLine } from '../../dm/hero-copies.ts';
import { armourOf, healthOf, hitPointsCell } from '../../dm/hero-health.ts';
import {
  eveningOn,
  evenings,
  journalOf,
  lastEvening,
  spoken,
  summarize,
  type JournalLine,
} from '../../dm/journal.ts';
import { pathNow, type PathRow } from '../../dm/path.ts';
import { placeOf } from '../../dm/place.ts';
import { rehearsing } from '../../dm/rehearsal.ts';
import { lawOf, type Said } from '../../dm/rules-words.ts';
import { scenePlayed } from '../../dm/script.ts';
import { riseRows, risersLine } from '../../dm/hero-rise.ts';
import { seatLine, seatOf } from '../../dm/phones.ts';
import { toldLast, toldTonight } from '../../dm/told.ts';
import type { Campaign, Hero } from '../../data.ts';
import type { OwnBook } from '../../story/types.ts';
import { goodsList } from '../../goods.ts';
import { MAX_LEVEL } from '../../levels.ts';
import { baseLevel, canToggle, chosenLevel, partySizes, tableSizes } from '../../party.ts';
import { CONDITION_IDS, CONDITIONS } from '../../fight/conditions.ts';
import { AMBIENCE_WORD, AMBIENCES, isAmbience } from '../../ambience/kinds.ts';
import { h, paragraphs, raw, store, type Html } from '../../html.ts';
import { current, tvAnswers, type TvView } from '../../link.ts';
import { classLine } from '../../player/subclass.ts';
import { relayAvailable } from '../../remote/relay.ts';
import { tableRoom, withRoom } from '../../remote/room.ts';
import { abilityMod, initiative, passivePerception } from '../../sheet.ts';
import { soundOn } from '../../sound.ts';
import { CLASSES, ABILITIES, ABILITY, evening, plural, signed } from '../../words.ts';
import {
  arched,
  face,
  hush,
  ink,
  ornament,
  pageHead,
  picture,
  pressing,
  seal,
  sign,
  word,
} from '../kit.ts';
import { bindingCard } from '../pen/binding.ts';
import { ownContents, ownPeople, ownWorld } from '../pen/pages.ts';
import { storyOf, writing } from '../pen/state.ts';
import { same } from './plate.ts';
import { cx } from '../view.ts';
import { about } from './about.ts';
import { chapterAt, type Desk, type Tab, leafAt } from './desk.ts';
import { finds } from './finds.ts';
import { foundLine } from './lists.ts';
import { guest, ownWays } from './guest.ts';
import { readingWays } from './letters-ui.ts';
import { madeLines } from './made-lines.ts';
import { made, madeWay } from './made.ts';
import { past, pastHere } from './past.ts';
import { pathLink, paths } from './paths.ts';
import { bagCard } from '../../dm/hero-bag.ts';
import { paceAt } from '../../dm/journal-ui.ts';
import { paceWords } from '../../dm/pace.ts';
import { castInk, castSeal } from './casting.ts';
import { justClosed } from './gather.ts';
import { seenOf } from './glance.ts';
import { school } from './school.ts';
import { truth } from './truth.ts';
import { hasNote, notesList, personNote } from './notes.ts';
import { besides } from './turns.ts';
import { world } from './world.ts';

/** The spreads behind the bookmarks: chapters, faces, heroes, the chronicle, the table, the rules. */
export const TABS: readonly (readonly [Tab, string])[] = [
  ['gather', 'Сбор'],
  ['story', 'Сцена'],
  ['contents', 'Главы'],
  ['world', 'Мир'],
  ['people', 'Лица'],
  ['heroes', 'Герои'],
  ['journal', 'Летопись'],
  ['table', 'Стол'],
  ['rules', 'Правила'],
];
export interface Spread {
  readonly left: Html;
  readonly right: Html;
}
const line = (label: string, text: string | undefined): Html =>
  text ? h`<p><b>${label}</b> ${text}</p>` : raw('');
const cast = (view: unknown): { act: string; data: Record<string, string> } => ({
  act: 'cast',
  data: { view: JSON.stringify(view) },
});

function contents(desk: Desk): Spread {
  const { campaign, leaves, look, ui } = desk;
  const open = ui.evening ?? chapterAt(desk);
  const chapter = campaign.chapters.find((c) => c.number === open);
  const at = (kind: 'chapter' | 'ending', page?: number) =>
    leaves.findIndex((l) =>
      page === undefined
        ? l.kind === kind && l.chapter === open
        : l.kind === 'scene' && l.chapter === open && l.page === page,
    );
  const stands = placeOf(campaign, leaves, 'ribbon');
  const ribbon = leaves[stands ?? -1];
  const rows = pathNow(campaign, ribbon && 'chapter' in ribbon ? ribbon.chapter : null);
  const all = campaign.chapters.length;
  // The map is folded into the page of a book whose evenings leave it room.
  const short = campaign.chapters.length <= 8;
  const map = campaign.worldMap
    ? h`<figure class="fold-map"><button type="button" data-act="g-tab" data-tab="world">${picture(campaign.worldMap.src)}<span>Карта и места</span></button></figure>`
    : ornament('thorn', 'tail1');
  const row = (to: number, src: string | null, name: string, under: string, mark: string) =>
    h`<li data-k="to-${to}"><button type="button" data-act="g-go" data-to="${to}" class="${ui.index === to ? 'on' : ''}">${picture(src)}<span><b>${name}</b>${under}${mark ? h`<em>${mark}</em>` : ''}</span></button></li>`;
  return {
    left: h`<div class="card" data-k="toc">${pageHead(campaign.title, [campaign.world.worldName, all > 1 ? `Сыграно ${String(rows.filter((r) => r.played).length)} из ${String(all)} вечеров` : ''].filter(Boolean).join('. '))}<ol class="toc">${rows.map(
      (r) => {
        const c = campaign.chapters.find((x) => x.number === r.chapter);
        return h`<li data-k="ev-${r.chapter}" class="${cx(r.chapter === open && 'on', r.played && 'told', r.status === 'here' && 'here')}"><button type="button" data-act="g-evening" data-n="${r.chapter}" aria-pressed="${String(r.chapter === open)}"><b>${r.chapter}</b><span>${c?.title ?? ''}</span>${standsAt(r)}</button></li>`;
      },
    )}</ol>${notesList(desk)}${short ? map : ''}</div>`,
    right: h`<div class="card" data-k="toc-${open}">${pageHead(chapter?.title ?? '', '', evening(open))}<ul class="tocs">${row(
      at('chapter'),
      chapter ? look.place(chapter.place) : null,
      'Начало вечера',
      '',
      '',
    )}${(chapter?.pages ?? []).map((page, i) => {
      const place = look.placeOfPage(page);
      const plate = look.plate(look.plateOf(page.key, 'read') ?? undefined);
      const done = scenePlayed(campaign, page.key, page.steps ?? [], page.readAloud);
      return row(
        at('chapter', i),
        plate ?? look.place(place),
        page.title,
        `${campaign.places[place]?.name ?? ''}${page.minutes ? `, ${String(page.minutes)} минут` : ''}${page.encounters?.length ? '. Здесь может начаться бой' : ''}`,
        [
          done && 'сыграна',
          stands === at('chapter', i) && 'стол здесь',
          hasNote(desk, leaves[at('chapter', i)]) && 'есть заметка',
        ]
          .filter(Boolean)
          .join(', '),
      );
    })}${row(
      at('ending'),
      look.plate(look.plateOf(`${chapter?.key ?? ''}:ending`, 'read') ?? undefined) ??
        (chapter ? look.place(chapter.place) : null),
      'Конец вечера',
      '',
      '',
    )}</ul></div>`,
  };
}

/** Where an evening stands on the way through the book, and what the table brought from it. */
function standsAt({ played, status, days, clues }: PathRow): Html {
  const day = days.at(-1);
  const said = [
    played
      ? `сыгран${day ? ` ${new Date(day).toLocaleDateString('ru-RU', { day: 'numeric', month: 'long' })}` : ''}`
      : status === 'here'
        ? 'стол здесь'
        : status === 'next'
          ? 'дальше по книге'
          : '',
    clues.found ? `найдено ${String(clues.found)} из ${String(clues.of)}` : '',
  ].filter(Boolean);
  return said.length ? h`<em>${said.join(', ')}</em>` : raw('');
}

/** The scenes a person takes part in, each a way there: «во второй сцене сам» named no evening. */
function meets(desk: Desk, key: string): Html {
  const { campaign, leaves } = desk;
  const at = leaves.flatMap((leaf, to) => {
    if (leaf.kind !== 'scene') return [];
    const chapter = campaign.chapters.find((c) => c.number === leaf.chapter);
    const page = chapter?.pages[leaf.page];
    return page?.steps?.some((step) => step.person === key)
      ? [{ to, title: page.title, n: leaf.chapter }]
      : [];
  });
  if (!at.length) return raw('');
  return h`<details data-k="meets"><summary>Где бывает: ${at.length} ${plural(at.length, 'сцена', 'сцены', 'сцен')}</summary><p class="words">${at.map((x) => ink({ act: 'g-go', data: { to: x.to } }, `Вечер ${String(x.n)}: ${x.title}`, { key: `meet-${String(x.to)}` }))}</p></details>`;
}

function people(desk: Desk): Spread {
  const { campaign, look, ui } = desk;
  const tonight = campaign.chapters.find((c) => c.number === chapterAt(desk))?.people ?? [];
  const all = [...campaign.people].sort(
    (a, b) => Number(tonight.includes(b.key)) - Number(tonight.includes(a.key)),
  );
  const passers = campaign.pocket?.people ?? [];
  const passer = ui.passer === null ? undefined : passers[ui.passer];
  const open = passer ? undefined : (all.find((x) => x.key === ui.person) ?? all[0]);
  return {
    left: h`<div class="card" data-k="faces">${pageHead('Лица')}<ul class="facesl">${all.map(
      (x) =>
        h`<li data-k="${x.key}"><button type="button" data-act="g-person" data-key="${x.key}" class="${x === open ? 'on' : ''}" aria-pressed="${String(x === open)}">${face(look.face(x.key))}<span><b>${x.name}</b>${x.public ?? x.look ?? ''}</span></button></li>`,
    )}</ul>${
      passers.length
        ? h`<h3 class="passers-head">Люди без сцены</h3><p class="soft">Стол заговорил с первым встречным? Вот он.</p><p class="words">${passers.map((x, n) => word({ act: 'g-passer', data: { n } }, x.name, x === passer))}</p>`
        : ''
    }</div>`,
    right: passer
      ? h`<div class="card" data-k="passer-${ui.passer ?? 0}">${pageHead(passer.name, passer.look ?? '', 'Встречный')}<div class="how">${passer.line ? h`<p class="say">${passer.line}</p>` : ''}${line('Знает.', passer.knows?.replace(/^Знает,?\s+/, ''))}<p class="words">${ink({ act: 'g-near', data: { what: 'rumours' } }, 'Что говорят люди', { mark: 'party' })}</p></div></div>`
      : open
        ? h`<div class="card" data-k="face-${open.key}"><div class="shrine">${arched(look, look.portrait(open.key))}<div><h2>${open.name}</h2>${open.look ? h`<p class="look">${open.look}</p>` : ''}${castSeal(desk, { kind: 'portrait', person: open.key }, 'Показать столу', 'eye', 'show')}</div></div>
        <div class="how">${line('Голос.', open.voice)}${line('Чего хочет.', open.want)}${line('Знает.', open.knows?.join(' '))}${line('Чего не сделает.', open.boundary)}${open.description && !open.want ? paragraphs(open.description) : ''}${open.secret || open.reveal ? hush(h`${line('Скрывает.', open.secret)}${line('Когда откроется.', open.reveal)}`) : ''}${meets(desk, open.key)}${personNote(desk, open.key)}</div></div>`
        : raw(''),
  };
}

const trade = (hero: Hero): string => CLASSES[hero.sheet.classes[0]?.classId ?? ''] ?? '';

/** How many sit at the table: the book's fights follow the number. */
export function seatCount({ campaign }: Desk): Html {
  const at = campaign.heroes.length;
  // In a book for one (ADR 0115) two at the table are one player and the master's companion.
  const sizes = tableSizes(campaign).filter((n) => !campaign.solo || n !== 2);
  return h`<span class="seat-count" role="group" aria-label="Сколько игроков">${sizes.map((n) => word({ act: 'party', data: { size: n } }, String(n), n === at || (campaign.solo === true && n === 1 && at === 2)))}</span>`;
}
/** Whether somebody walks beside a player who plays alone. */
function companion(campaign: Campaign): Html {
  const at = campaign.heroes.length;
  if (!campaign.solo || at > 2 || !partySizes(campaign).includes(2)) return raw('');
  return h`<p class="words"><b>Спутник:</b> ${word({ act: 'party', data: { size: 2 } }, 'идёт рядом, его ведёт мастер', at === 2)}${word({ act: 'party', data: { size: 1 } }, 'герой один', at === 1, 'alone')}</p>`;
}
/** Who they are. */
export function seatFaces(desk: Desk): Html {
  const { campaign, look } = desk;
  const roster = campaign.roster ?? campaign.heroes;
  const playing = new Set(campaign.heroes.map((hero) => hero.key));
  return h`<ul class="who-list" style="--n:${roster.length > 8 ? Math.ceil(roster.length / 2) : Math.max(6, roster.length)}">${roster.map(
    (hero) => {
      const on = playing.has(hero.key);
      return h`<li data-k="${hero.key}"><button type="button" data-act="party" data-key="${hero.key}" aria-pressed="${String(on)}" aria-label="${hero.name}, ${trade(hero)}" title="${hero.name}, ${trade(hero)}" ${canToggle(campaign, hero.key) ? '' : 'disabled'}>${face(look.face(hero.key))}<b>${figureName(hero.name)}</b><small>${trade(hero)}</small></button></li>`;
    },
  )}</ul>${companion(campaign)}<p class="soft">Замена: коснитесь того, кто садится, потом того, кто встаёт. Силу врагов книга подгонит сама.</p>${ownWays(desk, pastHere(campaign.id), madeWay(desk))}`;
}

/** «По книге 4-й уровень после вечера 6»: when the heroes grow next. */
function nextRise(campaign: Campaign, now: number): string {
  const at = campaign.chapters.find((chapter) => (chapter.level ?? 0) > now);
  if (!at?.level) return '';
  return at.number > 1
    ? `По книге ${String(at.level)}-й уровень приходит после вечера ${String(at.number - 1)}. Листы на телефонах поднимутся сами.`
    : `Книга начинает с ${String(at.level)}-го уровня.`;
}

/** The level of the whole party: raised between evenings, or lowered back to the book's own. */
function levelRow(campaign: Campaign): Html {
  const now = chosenLevel(campaign);
  const step = (delta: number, words: string, off: boolean) =>
    h`<button type="button" class="step" data-k="level${delta}" data-act="level" data-delta="${delta}" aria-label="${words}" ${off ? 'disabled' : ''}>${delta < 0 ? '−' : '+'}</button>`;
  return h`<div class="level-row" role="group" aria-label="Уровень героев"><b>Уровень героев</b>${step(-1, 'Уровень ниже', now <= baseLevel(campaign))}<strong>${now}</strong>${step(1, 'Уровень выше', now >= MAX_LEVEL)}<small>${nextRise(campaign, now) || 'Листы на телефонах поднимутся сами.'}</small></div>`;
}

/** A hero whose player holds no phone: the master writes the wounds and the healing here. */
function mendRow(campaign: Campaign, hero: Hero): Html {
  const { hp, max } = healthOf(campaign, hero);
  if (seatOf(campaign.id, hero.key))
    return h`<p class="soft" data-k="mend-${hero.key}">Хиты ${hp} из ${max} ведёт телефон игрока.</p>`;
  return h`<div class="mend-row" data-k="mend-${hero.key}" data-hero="${hero.key}"><b>Хиты ${hp} из ${max}.</b><label><span class="sr">На сколько изменились хиты: ${hero.name}</span><input name="by" type="number" inputmode="numeric" min="1" max="999" placeholder="0" /></label>${ink({ act: 'g-mend', data: { hero: hero.key, by: -1 } }, 'Урон', { key: 'hurt' })}${ink({ act: 'g-mend', data: { hero: hero.key, by: 1 } }, 'Лечение', { key: 'heal' })}</div>`;
}

function heroes(desk: Desk): Spread {
  const { campaign, look, ui } = desk;
  const open =
    (campaign.roster ?? campaign.heroes).find(
      (x) => x.key === ui.hero && (x.own ?? campaign.heroes.includes(x)),
    ) ?? campaign.heroes[0];
  if (!open) return { left: raw(''), right: raw('') };
  const s = open.sheet;
  const link = heroLink(campaign, open);
  const fragment = `player-${campaign.id}-${open.key}`;
  return {
    left: h`<div class="card" data-k="heroes">${pageHead('Герои')}<ul class="facesl">${campaign.heroes.map(
      (hero) =>
        h`<li data-k="${hero.key}"><button type="button" data-act="g-hero" data-key="${hero.key}" class="${hero === open ? 'on' : ''}" aria-pressed="${String(hero === open)}">${face(look.face(hero.key))}<span><b>${hero.name}</b>${classLine(hero.sheet)}. КД\u00a0${armourOf(campaign, hero)}, замечает\u00a0${passivePerception(hero.sheet)}</span><strong>${hitPointsCell(campaign, hero)}</strong></button></li>`,
    )}</ul>${levelRow(campaign)}${risersLine(campaign)}${ownWays(desk, pastHere(campaign.id), madeWay(desk))}<p class="words">${ink({ act: 'g-tab', data: { tab: 'gather' } }, 'Кто за столом и чьи телефоны здесь', { mark: 'party' })}<a class="ink" href="#print-${campaign.id}">${sign('quill')}<span>Напечатать листы</span></a></p></div>`,
    right: h`<div class="card hero-page" data-k="hero-${open.key}"><div class="shrine">${arched(look, look.portrait(open.key))}<div><h2>${open.name}</h2><p>${classLine(s)}</p>
      <p class="words">${castInk(desk, { kind: 'portrait', person: open.key }, 'Представить столу', { key: 'show' })}${open.own ? ink({ act: 'g-guest', data: { key: open.key } }, 'Изменить героя', { mark: 'quill', key: 'guest-edit' }) : h`${ink({ act: 'hero-rename', data: { hero: open.key } }, 'Дать имя', { mark: 'quill' })}${ink({ act: 'hero-class', data: { hero: open.key } }, 'Сменить класс', { mark: 'swords' })}`}${pathLink(campaign, open)}</p>
      <p class="stats6">${ABILITIES.map((a) => h`<span><b>${signed(abilityMod(s, a))}</b>${ABILITY[a].short}</span>`)}</p>
      <p>КД\u00a0<b>${armourOf(campaign, open)}</b>, скорость\u00a0<b>${s.speedFt}</b>\u00a0футов, инициатива\u00a0<b>${signed(initiative(s))}</b></p>${seatLine(campaign.id, open.key)}</div></div>
      ${mendRow(campaign, open)}${bagCard(campaign, open, seatOf(campaign.id, open.key) > 0, (act, data, words) => ink({ act, data }, words, { key: `${act}${String(data['by'] ?? data['id'] ?? '')}` }))}${riseRows(campaign, open)}
      <div class="how"><div class="handover"><button type="button" class="qr-open" data-act="qr-big" data-hero="${open.key}" data-name="${open.name}" aria-label="Показать код героя ${open.name} крупно">${qr(link, `QR-код героя ${open.name}`)}</button><div><p><b>Отдать игроку.</b> Игрок наводит камеру телефона на код, и герой открывается у него в руках.</p><p class="words">${ink({ act: 'hero-hand', data: { hero: open.key } }, 'Передать вещь, монеты или записку', { mark: 'letter' })}<a class="ink" href="#${relayAvailable() ? withRoom(fragment, tableRoom(campaign.id)) : fragment}" target="_blank" rel="noopener"><span>Открыть лист здесь</span></a></p></div></div>
      ${whoLine(campaign, open)}${madeLines(open)}${broughtAlong(campaign, open)}${copyLine(campaign, open)}</div></div>`,
  };
}

const clock = (at: number): string =>
  new Date(at).toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' });
const day = (at: number): string =>
  new Date(at).toLocaleDateString('ru-RU', { day: 'numeric', month: 'long' });

/** What was laid on the table again and again is a line once: the last time it lay there. */
function onceEach(lines: readonly JournalLine[]): JournalLine[] {
  return lines.filter(
    (line, i) => line.kind !== 'tv' || !lines.slice(i + 1, i + 6).some((x) => x.text === line.text),
  );
}

function journal(desk: Desk): Spread {
  const { campaign } = desk;
  const lines = journalOf(campaign);
  const all = evenings(lines);
  const on = eveningOn(lines);
  const last = all[all.length - 1] ?? [];
  const before = lastEvening(lines);
  const told = before ? all.find((x) => x[0]?.at === before.start) : undefined;
  const again = told ? toldLast(campaign, told) : null;
  const tonight = on ? toldTonight(campaign, last) : null;
  const plan = on ? paceAt(campaign, leafAt(desk)) : null;
  const kept = (on ? all.slice(0, -1) : all).slice(-5).reverse();
  return {
    left: h`<div class="card" data-k="annals">${pageHead('Летопись', last[0] ? `${day(last[0].at)}. Книга пишет её сама.` : 'Книга пишет её сама.')}${
      last.length
        ? h`<ol class="annals">${onceEach(last)
            .reverse()
            .map(
              (l) =>
                h`<li data-k="${l.at}-${l.kind}" class="is-${l.kind}"><small>${clock(l.at)}</small><span>${l.text.replace(/^На ТВ: /, 'На столе: ')}</span></li>`,
            )}</ol>`
        : h`<p class="soft">Пока чисто. Каждая сцена, бросок, бой и находка станут строкой, как только начнётся вечер.</p>${picture(desk.look.margin('g-monk'), 'margin1 is-big')}`
    }</div>`,
    right: h`<div class="card" data-k="annals-r">${pageHead(on ? 'Вечер идёт' : justClosed(campaign) ? 'Вечер закончен' : 'Вечер не начат', on ? '' : 'Книгу можно читать заранее: в летопись это не попадёт.')}
      <div class="how"><div class="do1">${on ? seal({ act: 'evening-end' }, 'Закончить вечер', 'candle', { big: true }) : seal({ act: 'evening-start' }, 'Начать вечер', 'candle', { big: true })}</div>
      ${plan?.off ? h`<p class="soft">По плану книги вы ${paceWords(plan)}.</p><p class="words">${ink({ act: 'pace-reset' }, 'Считать план от открытой сцены', { mark: 'steps', key: 'pace' })}</p>` : ''}
      <p class="words">${again?.lines.length ? castButton(again, '«В прошлый раз» на стол', 'ink') : ''}${tonight?.lines.length ? castButton(tonight, 'Итог вечера на стол', 'ink') : ''}${on || justClosed(campaign) ? ink({ act: 'g-drop' }, 'Это была проба: стереть вечер', { key: 'drop' }) : ''}</p>
      <form class="pen" data-send="g-own"><label for="own">Дописать своё</label><input id="own" name="own" maxlength="200" autocomplete="off" />${ink({ act: 'g-own' }, 'Вписать', { mark: 'quill' })}</form>
      ${
        kept.length
          ? h`<p><b>Прошлые вечера.</b></p><ol class="nights">${kept.map((x) => {
              const s = summarize(x);
              return h`<li data-k="${s.start}"><b>${day(s.start)}</b><span>${s.stopped?.text ?? s.scenes.at(-1) ?? ''}</span><small>${spoken(s.minutes)}</small></li>`;
            })}</ol>`
          : ''
      }${notesList(desk)}<p class="words">${campaign.clues.length ? ink({ act: 'g-tab', data: { tab: 'finds' } }, `Находки: ${foundLine(campaign)}`, { mark: 'key', key: 'finds' }) : ''}${ink({ act: 'journal' }, 'Все вечера этой книги', { mark: 'camp' })}${all.length ? h`${ink({ act: 'g-print', data: { part: 'chronicle' } }, 'Напечатать хронику', { mark: 'quill', key: 'print' })}` : ''}</p></div></div>`,
  };
}

/** Every picture that can be laid on the table tonight, as small plates. */
function plates(desk: Desk): Html {
  const { campaign, look } = desk;
  const chapter = campaign.chapters.find((c) => c.number === chapterAt(desk));
  const view = current(campaign.id)?.view;
  const tile = (name: string, src: string | null, to: TvView, extra = '') =>
    src
      ? h`<li data-k="${JSON.stringify(to)}"><button type="button" class="${cx(extra, view && same(view, to) && 'on')}" ${pressing(cast(to))}>${picture(src)}<span>${name}</span></button></li>`
      : raw('');
  const places = [
    ...new Set([chapter?.place, ...(chapter?.pages ?? []).map((page) => look.placeOfPage(page))]),
  ].filter((key): key is string => Boolean(key));
  const camp = look.camp();
  const [here] = places;
  return h`<ul class="plates">${tile('Обложка', look.cover(), { kind: 'cover' })}${tile(
    'Карта мира',
    campaign.worldMap?.src ?? null,
    { kind: 'map', here: chapter?.place ?? null },
  )}${places.map((key) => tile(campaign.places[key]?.name ?? '', look.place(key), { kind: 'scene', place: key }))}${
    camp && here
      ? tile('Ночлег', look.plate(camp), { kind: 'scene', place: here, plate: camp })
      : ''
  }${(chapter?.people ?? []).map((key) => tile(campaign.people.find((x) => x.key === key)?.name ?? '', look.portrait(key), { kind: 'portrait', person: key }, 'is-face'))}</ul>`;
}

function table(desk: Desk): Spread {
  const { campaign } = desk;
  const answers = tvAnswers(campaign.id);
  const kept = store.get<unknown>(`ambience:${campaign.id}`, null);
  const heard = isAmbience(kept) ? kept : null;
  return {
    left: h`<div class="card" data-k="mirror">${pageHead('Стол', answers ? 'То, что сейчас видят все.' : 'То, что увидят все, когда экран откроется.')}<div class="mirror" data-own data-k="mirror-in"></div>
      <div class="how"><div class="do1">${seal({ act: 'g-tv' }, answers ? 'Открыть ещё один экран' : 'Открыть на телевизоре', 'eye', { big: true })}</div>
      <p class="soft">Откроется второе окно. Перетащите его на телевизор и нажмите «На весь экран».</p>
      <p class="words">${relayAvailable() ? ink({ act: 'g-far' }, 'Телевизор на другом устройстве', { mark: 'eye' }) : ''}${ink({ act: 'g-here' }, 'Показать на этом экране', { mark: 'table' })}${eveningOn(journalOf(campaign)) ? '' : ink({ act: 'g-practice' }, rehearsing(campaign.id) ? 'Закончить репетицию' : 'Репетиция без записи', { mark: 'candle', key: 'practice' })}</p></div></div>`,
    right: h`<div class="card" data-k="table-r">${pageHead('Положить на стол')}<p class="words">${castInk(desk, { kind: 'black' }, 'Погасить свечи', { mark: 'candle', key: 'black' })}${desk.ui.before ? ink({ act: 'g-back-view' }, `Вернуть, как было: ${seenOf(desk, desk.ui.before).name}`, { mark: 'turn', key: 'before' }) : ''}</p>${plates(desk)}<div class="how"><p><b>Что слышно за столом.</b></p><p class="words">${([null, ...AMBIENCES] as const).map((x) => word({ act: 'ambience', data: { arg: x ?? '' } }, x ? AMBIENCE_WORD[x].toLowerCase() : 'тишина', heard === x, `amb-${x ?? 'none'}`))}</p><p class="words">${ink({ act: 'g-sound' }, soundOn() ? 'Выключить звук' : 'Включить звук', { mark: 'die', key: 'sound' })}</p>
      ${readingWays()}</div></div>`,
  };
}

function rules(desk: Desk): Spread {
  const rows = (list: Said) =>
    list.map(([name, text]) => h`<div><dt>${name}</dt><dd>${text}</dd></div>`);
  return {
    left: h`<div class="card" data-k="law">${pageHead('Правила')}<dl class="law">${rows(lawOf(desk.campaign.noDeathSaves === true))}</dl>${goodsList()}<p class="words">${ink({ act: 'g-tab', data: { tab: 'school' } }, 'Ведёте впервые? Слова игры простыми словами', { mark: 'quill' })}</p></div>`,
    right: h`<div class="card" data-k="states">${pageHead('Состояния')}<dl class="law two">${rows(CONDITION_IDS.map((id) => [CONDITIONS[id].name, CONDITIONS[id].line] as const))}</dl></div>`,
  };
}

/** The end of an evening: what followed, how high the heroes rose, and one press to close it. */
export function endingCard(desk: Desk, n: number): Html {
  const { campaign, leaves } = desk;
  const chapter = campaign.chapters.find((c) => c.number === n);
  if (!chapter) return raw('');
  return h`<div class="how close-page" data-k="close-${n}">${besides(campaign, chapter)}<section class="growth-here" data-growth-part="ending:${n}">${endingPaths(campaign, n)}</section>${levelUp(campaign, chapter)}${risersLine(campaign)}${closeSection(campaign, n, leaves)}</div>`;
}

type Page = (desk: Desk) => Spread;
/** A story of the master's own has some pages of its own (ADR 0124); `penned`: only under the pen. */
const orOwn =
  (printed: Page, own: (desk: Desk, book: OwnBook) => Spread, penned = false): Page =>
  (desk) => {
    const book = penned ? writing(desk) : desk.campaign.mine ? storyOf(desk) : null;
    return book ? own(desk, book) : printed(desk);
  };
export const SPREADS: Readonly<Record<Exclude<Tab, 'story' | 'gather' | 'help'>, Page>> = {
  about: orOwn(about, bindingCard),
  truth,
  contents: orOwn(contents, ownContents, true),
  world: orOwn(world, ownWorld),
  people: orOwn(people, (desk, book) => ownPeople(desk, book, people(desk))),
  heroes,
  path: paths,
  guest,
  made,
  past,
  journal,
  finds,
  table,
  rules,
  school,
};
