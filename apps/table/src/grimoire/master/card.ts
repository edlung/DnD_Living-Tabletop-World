import type { Campaign, Person } from '../../data.ts';
import { dmText } from '../../dm/cards.ts';
import { fightOf } from '../../dm/own-fight.ts';
import { marksOf } from '../../dm/path.ts';
import { refusalFork } from '../../dm/forks.ts';
import { eveningChances, sceneChances } from '../../dm/growth-scene.ts';
import { h, paragraphs, raw, type Html } from '../../html.ts';
import { current, type TvView } from '../../link.ts';
import { evening, plural } from '../../words.ts';
import { hush, ink, ornament } from '../kit.ts';
import { checkCard, stepWays } from './check.ts';
import { castInk } from './casting.ts';
import { cardWords } from './check-words.ts';
import { sceneClues } from '../../dm/scene-clues.ts';
import { cluesHere } from './finds.ts';
import { leafAt, placeAt, type Desk, spreadOf } from './desk.ts';
import { postcards } from './own-words.ts';
import { chapterOf, itemsOf, pageOf, type Item } from './script.ts';
import { plate, same } from './plate.ts';
import { openItem } from './story.ts';
import { levelHint, riddle, turnMark } from './turns.ts';
import { warCard } from './war-card.ts';
import { playing } from './table-at.ts';
import { rehearsing } from '../../dm/rehearsal.ts';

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
        <p class="words">${castInk(desk, { kind: 'handout', handout: handout.key }, 'Положить на стол', { key: 'lay' })}${ink({ act: 'g-gift', data: { key: handout.key } }, 'Отдать игроку', { mark: 'letter' })}</p>`;
  }
  const find = campaign.clues.find((x) => x.key === step?.clue);
  if (find?.img) return plate(desk, find.img.src, find.name, { kind: 'item', item: find.key }, low);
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

/** The book's own words for the time, inside a sentence: no capital, no full stop. */
const lowered = (words: string): string =>
  (/^[А-ЯЁ][а-яё]/.test(words) ? words.charAt(0).toLowerCase() + words.slice(1) : words).replace(
    /\.$/,
    '',
  );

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

/** It says its own name over its list: one fold in another took two presses to a word. */
const FINDS = 'Что здесь можно найти';

/** What to expect of an evening or a scene, as long as its first words are read: the short of it stands open. */
function expect(desk: Desk): {
  readonly open: Html;
  readonly more: readonly (readonly [string, Html])[];
} {
  const { campaign } = desk;
  const leaf = leafAt(desk);
  const chapter = leaf.kind === 'chapter' ? chapterOf(campaign, leaf.chapter) : undefined;
  if (chapter) {
    const minutes = chapter.pages.reduce((sum, page) => sum + (page.minutes ?? 0), 0);
    const count = chapter.pages.length;
    return {
      open: h`${line('Цель вечера.', chapter.goal)}
      <p class="soft">${count} ${plural(count, 'сцена', 'сцены', 'сцен')}${chapter.duration ? `, ${lowered(chapter.duration)}` : minutes ? `, на них ${aboutTime(minutes)}` : ''}${chapter.level ? `. Герои ${String(chapter.level)} уровня` : ''}.</p>
      ${spotlight(campaign, chapter.spotlight ?? [])}${levelHint(campaign, chapter)}`,
      more: [
        ['Заметка для вас', hush(dmText(chapter.dmNote))],
        ['Загадка вечера', riddle(chapter)],
        [
          'Пути героев',
          chances(`evening:${String(chapter.number)}`, eveningChances(campaign, chapter)),
        ],
      ],
    };
  }
  const page = pageOf(campaign, leaf);
  if (!page) return { open: raw(''), more: [] };
  return {
    // A scene with a «Проверка» step says its check on that step's card (`check-words.ts`).
    open: h`${page.choices?.length ? h`<p><b>Что могут сделать герои.</b></p><ul class="dots">${page.choices.map((x) => h`<li>${x}</li>`)}</ul>` : ''}
    ${page.steps?.some((step) => step.kind === 'roll') ? '' : line('Проверка.', page.check?.line)}
    ${line('Если не вышло.', page.failForward)}`,
    more: [
      [FINDS, cluesHere(campaign, leaf)],
      ['Пути героев', chances(`scene:${page.key}`, sceneChances(campaign, page.key))],
    ],
  };
}
/** The heroes' chances are drawn again in place when the table writes one down (`paths.ts`). */
const chances = (part: string, inside: Html): Html =>
  inside.text.trim()
    ? h`<section class="growth-here" data-growth-part="${part}">${inside}</section>`
    : raw('');

const holds = (html: Html): boolean => html.text.replace(/<[^>]*>|\s/g, '') !== '';
const fold = (key: string, name: string, inside: Html, open = false): Html =>
  holds(inside)
    ? h`<details data-k="${key}" ${open ? raw('open data-live-open') : ''}><summary>${name}</summary>${inside}</details>`
    : raw('');

/** Under the words an evening or a scene opens with: what to expect of it, the longer parts folded. */
function opening(desk: Desk): Html {
  const { open, more } = expect(desk);
  const leaf = leafAt(desk);
  // Read at home, the note is what the evening is prepared by.
  const home = leaf.kind === 'chapter' && !playing(desk);
  return h`${open}${more.map(([name, inside], i) => (name === FINDS ? inside : fold(`more-${String(desk.ui.index)}-${String(i)}${home ? '-home' : ''}`, name, inside, home && i === 0)))}${
    leaf.kind === 'chapter' ? refusalFork(desk.campaign, leaf.chapter) : ''
  }`;
}
/**
 * Under every further step the same lies in one line: it was read when the scene began. Opened once, it
 * stands open under the next steps too (`ui.around`).
 */
function around(desk: Desk): Html {
  const leaf = leafAt(desk);
  if (leaf.kind !== 'scene' && leaf.kind !== 'chapter') return raw('');
  const { open, more } = expect(desk);
  const said = more.filter(([, inside]) => holds(inside));
  if (!holds(open) && !said.length) return raw('');
  const names = [
    leaf.kind === 'chapter'
      ? 'цель'
      : pageOf(desk.campaign, leaf)?.choices?.length
        ? 'что могут герои'
        : '',
    ...said.map(([name]) => name.toLowerCase()),
  ].filter(Boolean);
  return h`<details class="around" data-k="${AROUND}" ${desk.ui.around ? raw('open') : ''}><summary>${leaf.kind === 'scene' ? 'О сцене' : 'О вечере'}${names.length ? `: ${names.join(', ')}` : ''}</summary>${open}${said.map(
    ([name, inside]) =>
      /growth-here|finds-here|riddle/.test(inside.text)
        ? inside
        : h`<p><b>${name}</b></p>${inside}`,
  )}</details>`;
}
export const AROUND = 'around';

/** What comes after a scene's last step, and what of the scene the table went past. */
function after(desk: Desk): Html {
  const { campaign, leaves, ui } = desk;
  const leaf = leafAt(desk);
  const next = leaves[ui.index + 1];
  const page = next ? pageOf(campaign, next) : undefined;
  const place = page ? campaign.places[desk.look.placeOfPage(page)]?.name : undefined;
  const scene = pageOf(campaign, leaf);
  const chapter = leaf.kind === 'scene' ? chapterOf(campaign, leaf.chapter) : undefined;
  const found = marksOf(campaign).found;
  const missed =
    scene && chapter && playing(desk)
      ? sceneClues(campaign, chapter, scene).filter((clue) => !found.includes(clue.key))
      : [];
  return h`${
    page
      ? h`<p><b>Дальше.</b> «${page.title}»${place ? `, ${place}` : ''}${page.minutes ? `, ${String(page.minutes)}\u00a0минут` : ''}.${page.encounters?.length ? ' Там может начаться бой.' : ''}</p>`
      : next?.kind === 'ending'
        ? h`<p><b>Дальше.</b> Конец вечера.</p>`
        : ''
  }${missed.length ? h`<p><b>Не найдено.</b> ${missed.map((clue) => clue.name).join('; ')}. Можно отдать позже или в другом месте.</p>` : ''}`;
}

function body(desk: Desk, item: Item): Html {
  const { campaign } = desk;
  const leaf = leafAt(desk);
  const step = item.step;
  const person = campaign.people.find((x) => x.key === item.person);
  const speech = (text: string | undefined) => (text ? h`<p class="say">${text}</p>` : raw(''));
  // What the left page says already is said here only where the book is held one page at a time.
  const again = (inside: Html): Html =>
    holds(inside) ? h`<div class="again">${inside}</div>` : raw('');
  const words = again(h`${step?.text ? dmText(step.text) : ''}`);
  switch (item.kind) {
    case 'aloud':
      return opening(desk);
    case 'enter':
    case 'talk':
      return h`${again(h`${speech(step?.look)}${item.kind === 'enter' ? speech(step?.line) : ''}`)}
        ${line('Голос.', step?.voice ?? person?.voice)}${step?.keep ? hush(line('Не говорите вслух.', step.keep)) : ''}${words}
        ${step?.topics?.length ? h`<dl class="qa">${step.topics.map((t) => h`<div><dt>${t.ask}</dt><dd>${t.say}</dd></div>`)}</dl>` : ''}
        ${personMore(person)}${around(desk)}`;
    case 'clue': {
      const clue = campaign.clues.find((c) => c.key === step?.clue);
      const found = clue ? marksOf(campaign).found.includes(clue.key) : false;
      return h`${again(speech(clue?.appearance))}${words}
        ${clue?.statement ? hush(line('Что это значит.', clue.statement)) : ''}
        ${clue ? h`<p class="words">${ink({ act: 'g-found', data: { key: clue.key } }, found ? 'Находка записана. Снять' : 'Стол нашёл', { mark: 'quill' })}</p>` : ''}${around(desk)}`;
    }
    case 'end':
      return h`${again(speech(step?.bridge))}${words}${after(desk)}${around(desk)}`;
    case 'turn':
      return leaf.kind === 'ending' ? turnMark(campaign, leaf.chapter, item.at ?? 0) : raw('');
    default: {
      // The step's words stand on the left: here is only what they do not say.
      // A «Проверка» step with no skill to call the table by comes here with its card's words.
      const first = openItem(desk) === 0;
      return h`${item.optional ? h`<p class="soft">Это случится, только если стол сам к этому придёт.</p>` : ''}${cardWords(desk, step)}${first ? opening(desk) : around(desk)}`;
    }
  }
}

/** The fights that can begin in this scene, under every step of it. */
export function fightsHere(desk: Desk): Html {
  const page = pageOf(desk.campaign, leafAt(desk));
  const list = desk.campaign.encounters.filter((e) => page?.encounters?.includes(e.key));
  if (!list.length) return raw('');
  return h`<p class="words fights">${list.map((e) => ink({ act: 'g-war', data: { key: e.key } }, `Бой: ${e.title}`, { mark: 'swords' }))}</p>`;
}

/**
 * Before an evening the book is read page by page: what the other steps of the page keep on the right
 * (the answers, what is not said aloud, what a find means, a letter) stands under the open one, or a
 * master who only leafs never sees it (two testers at home, 2026-12-28).
 */
export function readAlong(desk: Desk): Html {
  if (playing(desk) || rehearsing(desk.campaign.id)) return raw('');
  const { campaign, ui } = desk;
  const items = itemsOf(campaign, leafAt(desk));
  const on = openItem(desk);
  const kept = (item: Item): Html => {
    const { step } = item;
    const clue = step?.kind === 'clue' ? campaign.clues.find((c) => c.key === step.clue) : null;
    const letter = campaign.handouts.find((x) => x.key === step?.handout);
    return h`${line('Голос.', step?.voice)}${
      step?.topics?.length
        ? h`<dl class="qa">${step.topics.map((t) => h`<div><dt>${t.ask}</dt><dd>${t.say}</dd></div>`)}</dl>`
        : ''
    }${step?.keep ? hush(line('Не говорите вслух.', step.keep)) : ''}${
      clue?.statement ? hush(line('Что это значит.', clue.statement)) : ''
    }${letter ? h`<article class="note"><h3>${letter.title}</h3>${paragraphs(letter.text)}</article>` : ''}${
      step?.kind === 'roll' ? cardWords(desk, step) : ''
    }`;
  };
  const others = (spreadOf(desk, ui.index)[ui.sub] ?? []).flatMap(({ i, a }) => {
    const item = items[i];
    const inside = item && i !== on && a === 0 ? kept(item) : raw('');
    return item && holds(inside)
      ? [
          h`<section data-k="along-${String(i)}"><h3><span>${i + 1}</span>${item.label || 'Шаг'}</h3>${inside}</section>`,
        ]
      : [];
  });
  return others.length
    ? h`<div class="along how" data-k="along"><p class="soft">Остальное на этой странице:</p>${others}</div>`
    : raw('');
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
