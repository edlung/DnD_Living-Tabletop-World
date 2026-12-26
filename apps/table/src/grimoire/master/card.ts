import type { Campaign, Person } from '../../data.ts';
import { dmText } from '../../dm/cards.ts';
import type { Leaf } from '../../dm/leaves.ts';
import { fightOf } from '../../dm/own-fight.ts';
import { marksOf } from '../../dm/path.ts';
import { refusalFork } from '../../dm/forks.ts';
import { eveningChances, sceneChances } from '../../dm/growth-scene.ts';
import { h, paragraphs, raw, type Html } from '../../html.ts';
import { current, type TvView } from '../../link.ts';
import { evening, plural } from '../../words.ts';
import { art } from '../look.ts';
import { hush, ink, ornament, picture } from '../kit.ts';
import { cx } from '../view.ts';
import { checkCard, stepWays } from './check.ts';
import { cardWords } from './check-words.ts';
import { cluesHere } from './finds.ts';
import { leafAt, placeAt, type Desk } from './desk.ts';
import { postcards } from './own-words.ts';
import { chapterOf, itemsOf, pageOf, type Item } from './script.ts';
import { openItem } from './story.ts';
import { levelHint, riddle, turnMark } from './turns.ts';
import { warCard } from './war-card.ts';

/** The right page: the plate of this moment and how it is played. */
export const same = (a: TvView | undefined, b: TvView): boolean =>
  JSON.stringify(a) === JSON.stringify(b);

/** A plate glued into the book. Its seal puts the same picture into the altarpiece on the table. */
export function plate(
  desk: Desk,
  src: string | null,
  name: string,
  view: TvView | null,
  low = false,
): Html {
  if (!src) return raw('');
  const now = view !== null && same(current(desk.campaign.id)?.view, view);
  return h`<figure class="${cx('plate', low && 'low', now && 'now', view?.kind === 'portrait' && 'of-person')}" data-k="pl-${src.slice(-60)}">${picture(src, '', '')}<figcaption>${name}</figcaption>${
    view
      ? h`<button type="button" class="toTable" data-act="cast" data-view="${JSON.stringify(view)}" aria-pressed="${String(now)}" aria-label="${now ? `${name}: лежит на столе. Убрать` : `Показать столу: ${name}`}"><img decoding="sync" src="${art('seal-eye')}" alt="" /><span>${now ? h`<small>На столе</small>Убрать` : 'Показать'}</span></button>`
      : ''
  }</figure>`;
}

const line = (label: string, text: string | undefined): Html =>
  text ? h`<p><b>${label}</b> ${text}</p>` : raw('');

/** Everything the book knows of a person that the scene's own step did not say. */
export function personMore(person: Person | undefined): Html {
  if (!person || !(person.want ?? person.boundary ?? person.reveal ?? person.knows?.length))
    return raw('');
  return h`<details data-k="more-${person.key}"><summary>Спросили о другом</summary>${line('Чего хочет.', person.want)}${line('Знает.', person.knows?.join(' '))}${line('Чего не сделает.', person.boundary)}${hush(h`${line('Скрывает.', person.secret)}${line('Когда откроется.', person.reveal)}`)}</details>`;
}

/** Whether a person's figure stands on the table now. */
const figureOut = (desk: Desk, person: string): boolean =>
  same(current(desk.campaign.id)?.view, { kind: 'portrait', person });

/** What the plate of a step shows, and what the table sees when its seal is pressed. */
function plateOf(desk: Desk, item: Item, low: boolean): Html {
  const { campaign, look } = desk;
  const leaf = leafAt(desk);
  const place = placeAt(desk);
  const placeName = place ? (campaign.places[place]?.name ?? '') : campaign.title;
  const painting =
    look.plateOf(item.page, item.n === null || item.kind === 'aloud' ? 'read' : item.n) ?? null;
  const step = item.step;
  if (step?.handout) {
    const handout = campaign.handouts.find((x) => x.key === step.handout);
    if (handout)
      return h`<article class="note" data-k="note-${handout.key}"><h3>${handout.title}</h3>${paragraphs(handout.text)}</article>
        <p class="words">${ink({ act: 'cast', data: { view: JSON.stringify({ kind: 'handout', handout: handout.key }) } }, 'Положить на стол', { mark: 'eye', key: 'lay' })}${ink({ act: 'g-gift', data: { key: handout.key } }, 'Отдать игроку', { mark: 'letter' })}</p>`;
  }
  if (leaf.kind === 'chapter' && item.kind === 'aloud')
    return plate(
      desk,
      look.plate(painting ?? undefined) ?? (place ? look.place(place) : null),
      evening(leaf.chapter),
      { kind: 'title', chapter: leaf.chapter },
      low,
    );
  // Someone comes in: the table sees who; a painting of the moment goes before a portrait.
  if (item.person && !painting)
    return plate(
      desk,
      look.portrait(item.person),
      item.label,
      { kind: 'portrait', person: item.person },
      true,
    );
  if (!place) return raw('');
  const src = look.plate(painting ?? undefined) ?? look.place(place);
  const view: TvView = painting
    ? { kind: 'scene', place, plate: painting }
    : { kind: 'scene', place };
  const shown = plate(desk, src, (painting && item.label) || placeName, view, low);
  return item.person
    ? h`${shown}<p class="words">${ink({ act: 'cast', data: { view: JSON.stringify({ kind: 'portrait', person: item.person }) } }, figureOut(desk, item.person) ? `Убрать фигурку: ${item.label}` : `Выставить фигурку: ${item.label}`, { mark: 'party', key: `fig-${item.person}` })}</p>`
    : shown;
}

/** «около 2 часов», «около 1 ч 45 мин»: an evening is not measured to the minute. */
export function aboutTime(minutes: number): string {
  const near = Math.round(minutes / 15) * 15;
  const [hours, rest] = [Math.floor(near / 60), near % 60];
  if (!hours) return `около ${String(near)} минут`;
  return rest
    ? `около ${String(hours)} ч ${String(rest)} мин`
    : `около ${String(hours)} ${plural(hours, 'часа', 'часов', 'часов')}`;
}

/** Whose evening it is: sentences, or the names of the book's heroes, and then only of those who came. */
function spotlight(campaign: Campaign, lines: readonly string[]): Html {
  const roster = campaign.roster ?? campaign.heroes;
  const named = lines.map((line) => roster.find((hero) => (hero.bookName ?? hero.name) === line));
  const words = named.every((hero) => hero !== undefined)
    ? named
        .filter((hero) => campaign.heroes.includes(hero))
        .map((hero) => hero.name)
        .join(', ')
    : lines.join(' ');
  return words ? h`<p><b>Кому дать сыграть.</b> ${words}</p>` : raw('');
}

/** What to expect of a scene: shown while its first words are read. */
function expect(campaign: Campaign, leaf: Leaf): Html {
  if (leaf.kind === 'chapter') {
    const chapter = chapterOf(campaign, leaf.chapter);
    if (!chapter) return raw('');
    const minutes = chapter.pages.reduce((sum, page) => sum + (page.minutes ?? 0), 0);
    const count = chapter.pages.length;
    return h`${line('Цель вечера.', chapter.goal)}
      <p class="soft">${count} ${plural(count, 'сцена', 'сцены', 'сцен')}${chapter.duration ? `, ${chapter.duration}` : minutes ? `, ${aboutTime(minutes)}` : ''}${chapter.level ? `. Герои ${String(chapter.level)} уровня` : ''}.</p>
      ${spotlight(campaign, chapter.spotlight ?? [])}
      ${levelHint(campaign, chapter)}${hush(dmText(chapter.dmNote))}${riddle(chapter)}${refusalFork(campaign, leaf.chapter)}
      <section class="growth-here" data-growth-part="evening:${leaf.chapter}">${eveningChances(campaign, chapter)}</section>`;
  }
  const page = pageOf(campaign, leaf);
  if (!page) return raw('');
  // A scene with a «Проверка» step says its check on that step's card (`check-words.ts`).
  return h`${page.choices?.length ? h`<p><b>Что могут сделать герои.</b></p><ul class="dots">${page.choices.map((x) => h`<li>${x}</li>`)}</ul>` : ''}
    ${page.steps?.some((step) => step.kind === 'roll') ? '' : line('Проверка.', page.check?.line)}
    ${line('Если не вышло.', page.failForward)}
    <section class="growth-here" data-growth-part="scene:${page.key}">${sceneChances(campaign, page.key)}</section>`;
}

function body(desk: Desk, item: Item): Html {
  const { campaign } = desk;
  const leaf = leafAt(desk);
  const step = item.step;
  const person = campaign.people.find((x) => x.key === item.person);
  const speech = (text: string | undefined) => (text ? h`<p class="say">${text}</p>` : raw(''));
  switch (item.kind) {
    case 'aloud':
      return h`${expect(campaign, leaf)}${cluesHere(campaign, leaf)}`;
    case 'enter':
    case 'talk':
      return h`${speech(step?.look)}${step?.line && item.kind === 'enter' ? speech(step.line) : ''}
        ${line('Голос.', step?.voice ?? person?.voice)}${step?.text ? dmText(step.text) : ''}
        ${step?.topics?.length ? h`<dl class="qa">${step.topics.map((t) => h`<div><dt>${t.ask}</dt><dd>${t.say}</dd></div>`)}</dl>` : ''}
        ${step?.keep ? hush(line('Не говорите вслух.', step.keep)) : ''}${personMore(person)}`;
    case 'clue': {
      const clue = campaign.clues.find((c) => c.key === step?.clue);
      const found = clue ? marksOf(campaign).found.includes(clue.key) : false;
      return h`${speech(clue?.appearance)}${step?.text ? dmText(step.text) : ''}
        ${clue?.statement ? hush(line('Что это значит.', clue.statement)) : ''}
        ${clue ? h`<p class="words">${ink({ act: 'g-found', data: { key: clue.key } }, found ? 'Находка записана. Снять' : 'Стол нашёл', { mark: 'quill' })}</p>` : ''}`;
    }
    case 'end': {
      return h`${speech(step?.bridge)}${step?.text ? dmText(step.text) : ''}`;
    }
    case 'turn':
      return leaf.kind === 'ending' ? turnMark(campaign, leaf.chapter, item.at ?? 0) : raw('');
    default:
      // The step's words stand on the left: here is what the scene holds round them.
      // A «Проверка» step with no skill to call the table by comes here with its card's words.
      return h`${item.optional ? h`<p class="soft">Это случится, только если стол сам к этому придёт.</p>` : ''}${cardWords(desk, step)}${leaf.kind === 'scene' || (leaf.kind === 'chapter' && !chapterOf(campaign, leaf.chapter)?.readAloud) ? h`${expect(campaign, leaf)}${cluesHere(campaign, leaf)}` : ''}`;
  }
}

/** The fights that can begin in this scene, under every step of it. */
export function fightsHere(desk: Desk): Html {
  const page = pageOf(desk.campaign, leafAt(desk));
  const list = desk.campaign.encounters.filter((e) => page?.encounters?.includes(e.key));
  if (!list.length) return raw('');
  return h`<p class="words fights">${list.map((e) => ink({ act: 'g-war', data: { key: e.key } }, `Бой: ${e.title}`, { mark: 'swords' }))}</p>`;
}

export function stepCard(desk: Desk): Html {
  const items = itemsOf(desk.campaign, leafAt(desk));
  const item = items[openItem(desk)];
  if (!item) return raw('');
  const ways = stepWays(desk, item);
  if (item.kind === 'roll' && ways.length)
    return h`${checkCard(desk, { from: `${item.page}#${String(item.n)}`, ways, text: item.step?.text ?? '', ...(item.step ? { step: item.step } : {}) })}`;
  // The step that is the fight itself: its field stands here, not a line under the place (ADR 0124).
  const fight = fightOf(desk.campaign, item.step?.fight);
  if (fight)
    return h`<div class="card" data-k="card-${desk.ui.index}-${items.indexOf(item)}">${warCard(desk, fight, true)}</div>`;
  const long = item.kind === 'enter' || item.kind === 'talk';
  return h`<div class="card" data-k="card-${desk.ui.index}-${items.indexOf(item)}">${plateOf(desk, item, long)}<div class="how">${body(desk, item)}${postcards(desk)}${fightsHere(desk)}</div></div>${
    item.kind === 'do' && !fightsHere(desk).text ? ornament('thorn', 'tail1') : ''
  }`;
}
