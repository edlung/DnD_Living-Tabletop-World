import { h, esc, raw, type Html } from '../../html.ts';
import type { Campaign } from '../../data.ts';
import { happened, selection } from '../../dm/outcome.ts';
import { playedOf } from '../../dm/played.ts';
import { art } from '../look.ts';
import { face, picture, sign } from '../kit.ts';
import { lettersHere } from '../ready.ts';
import { cx } from '../view.ts';
import { chapterAt, leafAt, spreadOf, type Desk } from './desk.ts';
import { here, passed, playing, tableAt } from './table-at.ts';
import { letters } from './letters.ts';
import { itemsOf, layOut, partOf, type Item, type Part } from './script.ts';

/**
 * The left page: the evening as the campaign wrote it, step by step. What is said aloud is large,
 * what only the master does is small; a step that has been played gets a mark of ink.
 */
/** Difficulties and dice stand out in a passage; they are thrown on the right page. */
export function marked(text: string): Html {
  return raw(
    esc(text)
      .replace(/(^|[^а-яёА-ЯЁ\w])(Сл|СЛ|КД)\s?(\d{1,2})(?!\d)/gu, '$1<b class="dc">$2&nbsp;$3</b>')
      .replace(/(^|[^\w.])(\d{0,2}к(?:4|6|8|10|12|20|100))(?![\wа-я])/gu, '$1<b class="dc">$2</b>'),
  );
}

/** Which turns of an evening's end the master marked. */
function cameOut(campaign: Campaign, n: number): (item: Item) => boolean {
  const chapter = campaign.chapters.find((c) => c.number === n);
  if (!chapter) return () => false;
  const { current } = selection(campaign, chapter);
  return ({ at }) => current.includes(happened(chapter.consequences?.[at ?? -1]?.if ?? ''));
}

/** The first words read aloud begin with a painted letter. */
function initial(text: string, seed: number): Html {
  // Words that open with a quote keep it, small beside the letter («Чайник» скрипит…).
  const at = text.search(/[А-ЯЁA-Z]/);
  if (at !== 0 && !/^[«„"][А-ЯЁA-Z]/.test(text)) return marked(text);
  return h`<span class="drop${at ? ' quoted' : ''}" aria-hidden="true"><img decoding="sync" src="${art(`n-${(seed % 6) + 1}`)}" alt="" draggable="false" /><b>${at ? h`<i>${text.slice(0, at)}</i>` : ''}${text[at] ?? ''}</b></span><span class="sr">${text.slice(0, at + 1)}</span>${marked(text.slice(at + 1))}`;
}

function mark(desk: Desk, item: Item): Html {
  if (item.person) return face(desk.look.face(item.person));
  const ink = item.n === null ? null : desk.look.ink(item.page, item.n);
  if (ink) return picture(ink, 'inkpic');
  if (item.kind === 'roll') return sign('die', 'mark1');
  if (item.step?.handout) return sign('letter', 'mark1');
  if (item.kind === 'end') return sign('steps', 'mark1');
  return raw('');
}

/** A row's own name among its page's: the step and where its part begins. */
const rowKey = (desk: Desk, part: Part): string =>
  `s-${String(desk.ui.index)}-${String(part.i)}-${String(part.a)}`;

export function stepRow(
  desk: Desk,
  items: readonly Item[],
  part: Part,
  o: {
    readonly played: readonly number[];
    /** The open step: its card lies on the right. */
    readonly on: number;
    /** The step the game is at: its number is ringed. */
    readonly at?: number | null;
    readonly passed?: (i: number) => boolean;
    /** Whether a turn of the evening's end is the one that came. */
    readonly so?: (item: Item) => boolean;
  },
): Html {
  const item = items[part.i];
  if (!item) return raw('');
  const { n } = item;
  const begins = part.a === 0;
  // Words an evening opens with are read, not marked: they were said once the game is past them.
  const opens = n === null && item.kind === 'aloud' && items.some((x) => x.n !== null);
  const told =
    item.kind === 'turn'
      ? o.so?.(item) === true
      : opens
        ? o.passed?.(part.i) === true
        : n !== null && o.played.includes(n);
  const drawn = begins ? mark(desk, item) : raw('');
  const chosen = o.on === part.i;
  const number = part.i + 1;
  const said = partOf(item, part);
  // «Рада» and then «Рада уже у очага»: the name is said once.
  const twice = begins && item.label !== '' && said[0]?.text.startsWith(`${item.label} `);
  const body = said.map((p, i) => {
    if (i === 0 && twice) return h`<em>${marked(p.text.slice(item.label.length + 1))}</em> `;
    if (p.as === 'when') return h`<em>${marked(p.text)}</em> `;
    if (p.as === 'aloud')
      return h`<span class="aloud">${begins && i === 0 && part.i === 0 ? initial(p.text, desk.ui.index) : marked(p.text)}</span>`;
    return h`<span class="${p.as}">${marked(p.text)}</span> `;
  });
  return h`<li class="${cx('st', `k-${item.kind}`, item.optional && 'maybe', told && 'told', chosen && 'on', o.at === part.i && 'here', drawn.text !== '' && 'has')}" data-k="${rowKey(desk, part)}">
    ${
      begins && n !== null
        ? h`<button type="button" class="tick" data-act="g-tick" data-page="${item.page}" data-n="${n}" aria-pressed="${String(told)}" aria-label="${told ? 'Снять отметку: сыграно' : 'Отметить: сыграно'}">${told ? '✓' : String(number)}</button>`
        : begins && item.kind === 'turn' && told
          ? h`<span class="tick" role="img" aria-label="Так и вышло">✓</span>`
          : (!begins && n !== null) || opens
            ? h`<span class="num" ${begins ? '' : raw('title="Продолжение шага"')}>${told ? '✓' : number}</span>`
            : ''
    }
    <button type="button" class="open" data-act="g-item" data-i="${part.i}" aria-pressed="${String(chosen)}">${drawn}<span class="txt">${begins && item.label ? h`<b class="who">${item.label}</b> ` : ''}${body}</span></button></li>`;
}

/** The step whose card lies on the right. */
export function openItem(desk: Desk): number {
  const items = itemsOf(desk.campaign, leafAt(desk));
  const page = spreadOf(desk, desk.ui.index)[desk.ui.sub] ?? [];
  const { item } = desk.ui;
  if (item !== null && page.some((part) => part.i === item)) return item;
  const at = playing(desk) ? tableAt(desk) : null;
  if (at?.index === desk.ui.index && page.some((part) => part.i === at.i)) return at.i;
  const played = playedOf(desk.campaign, items[0]?.page ?? '');
  const waits = (i: number): boolean => {
    const step = items[i];
    return step !== undefined && !step.optional && (step.n === null || !played.includes(step.n));
  };
  // The first step that begins on this page and was not played, else whatever begins on it.
  const begin = page.filter((part) => part.a === 0).map((part) => part.i);
  return begin.find(waits) ?? page.find((part) => waits(part.i))?.i ?? begin[0] ?? page[0]?.i ?? 0;
}

export function storyLeaf(desk: Desk): Html {
  const items = itemsOf(desk.campaign, leafAt(desk));
  const page = spreadOf(desk, desk.ui.index)[desk.ui.sub] ?? [];
  const played = playedOf(desk.campaign, items[0]?.page ?? '');
  const on = openItem(desk);
  const table = tableAt(desk);
  const at = table && here(desk, table) ? table.i : null;
  const leaf = leafAt(desk);
  const so = leaf.kind === 'ending' ? cameOut(desk.campaign, leaf.chapter) : () => false;
  if (!items.length)
    return h`<p class="soft">Последние слова этого вечера не написаны: закончите его своими.</p>`;
  return h`<ol class="steps">${page.map((part) => stepRow(desk, items, part, { played, on, at, so, passed: (i) => passed(desk, i, table) }))}</ol>`;
}

/** The scene's name stands over its first page only. */
export function sceneHead(desk: Desk, always = false): Html {
  const leaf = leafAt(desk);
  if (desk.ui.sub > 0 && !always) return raw('');
  const chapter = desk.campaign.chapters.find((c) => c.number === chapterAt(desk));
  const name =
    leaf.kind === 'scene'
      ? chapter?.pages[leaf.page]?.title
      : leaf.kind === 'ending'
        ? 'Конец вечера'
        : chapter?.title;
  return h`<h2 class="scenehead" data-k="head">${name ?? ''}</h2>`;
}

/** Measures the open spread's steps and lays them out; true when its pages changed. */
export function measure(desk: Desk, story: HTMLElement): boolean {
  if (!story.clientHeight || !story.clientWidth) return false;
  // A letter that comes later (the first italic, the first bold) changes the measure of the words.
  const size = `${String(story.clientWidth)}x${String(story.clientHeight)}:${String(lettersHere())}:${String(letters())}`;
  const key = `${String(desk.ui.index)}:${size}`;
  if (story.dataset['liveSize'] === key) return false;
  story.dataset['liveSize'] = key;
  const items = itemsOf(desk.campaign, leafAt(desk));
  const holder = document.createElement('div');
  holder.className = 'story measure';
  holder.style.width = `${String(story.clientWidth)}px`;
  story.parentElement?.append(holder);
  // The scene's name takes its room on the first page.
  holder.innerHTML = sceneHead(desk, true).text;
  const head = holder.offsetHeight;
  const room = story.clientHeight - 4;
  const pages = layOut(items, room, room - head, (part) => {
    holder.innerHTML =
      h`<ol class="steps">${stepRow(desk, items, part, { played: [], on: -1 })}</ol>`.text;
    return (holder.firstElementChild as HTMLElement).offsetHeight + 4;
  });
  holder.remove();
  const was = JSON.stringify(desk.pages.get(desk.ui.index));
  desk.pages.set(desk.ui.index, pages);
  return was !== JSON.stringify(pages);
}
