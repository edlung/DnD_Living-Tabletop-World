import type { Campaign, Chapter, Page, Step } from '../../data.ts';
import type { Leaf } from '../../dm/leaves.ts';
import { goingOn } from './names.ts';

/**
 * A spread of the story as the grimoire lays it out: every step of the book's own script in its
 * order, each a few passages of a kind (what the master does, reads aloud, says for someone), cut
 * only between sentences. `n` is the number the table keeps a played step by (`dm/played.ts`).
 */
export type Passage = 'when' | 'aloud' | 'say' | 'text' | 'asks' | 'goal';
export interface Item {
  readonly kind: Step['kind'] | 'aloud' | 'goal' | 'turn';
  /** The played mark's address; null for words that are not a step. */
  readonly page: string;
  readonly n: number | null;
  readonly step?: Step;
  readonly label: string;
  readonly person: string | null;
  readonly optional: boolean;
  /** Which of the evening's turns it is. */
  readonly at?: number;
  readonly passages: readonly { readonly as: Passage; readonly text: string }[];
}

// No lookbehind: Safari before 16.4 refuses a script that has one (ADR 0100).
const END = /([.!?…]»?)\s+(?=[«А-ЯЁA-Z—])/gu;
const BREAK = '\u0000';
export const sentences = (text: string): string[] =>
  text.replace(END, `$1${BREAK}`).split(BREAK).filter(Boolean);

const LABEL: Readonly<Record<Item['kind'], string>> = {
  aloud: '',
  goal: 'Цель вечера',
  do: '',
  enter: '',
  talk: '',
  clue: 'Находка',
  roll: 'Проверка',
  end: 'Сцена кончается',
  turn: '',
};

const passage = (as: Passage, text: string | undefined) => (text ? [{ as, text }] : []);

/**
 * What the players will ask, in one line. Some of it is a statement («Нас прислала Нора.»): its full
 * stop goes as a question's mark does, since the line has a stop of its own; «!» and «…» stay.
 */
export function asksLine(campaign: Campaign, asks: readonly string[]): string {
  const line = asks
    .map((ask) => goingOn(campaign, ask.replace(/\?$|(^|[^.])\.$/, '$1')))
    .join('; ');
  return line && `Спросят: ${line}${/[.!…]$/.test(line) ? '' : '.'}`;
}

function passagesOf(campaign: Campaign, step: Step): Item['passages'] {
  const when = passage('when', step.when);
  switch (step.kind) {
    case 'enter':
      return [
        ...when,
        ...passage('aloud', step.look),
        ...passage('say', step.line),
        ...passage('text', step.text),
      ];
    case 'talk':
      return [
        ...when,
        ...passage('say', step.line),
        ...passage('text', step.text),
        ...passage(
          'asks',
          asksLine(
            campaign,
            (step.topics ?? []).map((t) => t.ask),
          ),
        ),
      ];
    case 'end':
      return [...when, ...passage('say', step.bridge), ...passage('text', step.text)];
    case 'clue': {
      // What the heroes see is read aloud: a master who only leafs through must not miss it.
      const look = campaign.clues.find((c) => c.key === step.clue)?.appearance;
      return [
        ...when,
        ...(look && !step.text?.includes(look) ? passage('aloud', look) : []),
        ...passage('text', step.text),
      ];
    }
    default:
      return [...when, ...passage('text', step.text)];
  }
}

function stepItem(campaign: Campaign, page: string, step: Step, n: number): Item {
  const person = campaign.people.find((x) => x.key === step.person);
  const clue = step.kind === 'clue' ? campaign.clues.find((c) => c.key === step.clue) : undefined;
  const handout = campaign.handouts.find((x) => x.key === step.handout);
  const name = step.name ?? person?.name ?? '';
  const label =
    step.kind === 'talk' || step.kind === 'enter'
      ? name
      : step.kind === 'clue'
        ? (clue?.name ?? handout?.title ?? LABEL.clue)
        : LABEL[step.kind];
  return {
    kind: step.kind,
    page,
    n,
    step,
    label,
    person: person?.key ?? null,
    optional: step.optional === true,
    passages: passagesOf(campaign, step),
  };
}
const words = (kind: Item['kind'], page: string, n: number | null, text: string): Item => ({
  kind,
  page,
  n,
  label: LABEL[kind],
  person: null,
  optional: false,
  passages: [{ as: kind === 'goal' ? 'goal' : 'aloud', text }],
});

export const chapterOf = (campaign: Campaign, n: number): Chapter | undefined =>
  campaign.chapters.find((c) => c.number === n);
export const pageOf = (campaign: Campaign, leaf: Leaf): Page | undefined =>
  leaf.kind === 'scene' ? chapterOf(campaign, leaf.chapter)?.pages[leaf.page] : undefined;

/** The steps of a story's spread: an evening's opening, a scene or an evening's ending. */
export function itemsOf(campaign: Campaign, leaf: Leaf): Item[] {
  if (leaf.kind === 'chapter') {
    const chapter = chapterOf(campaign, leaf.chapter);
    if (!chapter) return [];
    const page = `${chapter.key}:opening`;
    // The story begins with the first look at its world: the evening's own words go on from there.
    const first = chapter === campaign.chapters[0] ? campaign.world.opening : undefined;
    return [
      ...(first ? [words('aloud', page, null, first)] : []),
      ...(chapter.readAloud ? [words('aloud', page, null, chapter.readAloud)] : []),
      ...(chapter.steps ?? []).map((step, i) => stepItem(campaign, page, step, i)),
    ];
  }
  if (leaf.kind === 'scene') {
    const page = pageOf(campaign, leaf);
    if (!page) return [];
    const first = page.readAloud ? 1 : 0;
    return [
      ...(page.readAloud ? [words('aloud', page.key, 0, page.readAloud)] : []),
      ...(page.steps?.length
        ? page.steps.map((step, i) => stepItem(campaign, page.key, step, i + first))
        : [stepItem(campaign, page.key, { kind: 'do', text: page.text }, first)]),
    ];
  }
  if (leaf.kind === 'ending') {
    const chapter = chapterOf(campaign, leaf.chapter);
    if (!chapter) return [];
    const page = `${chapter.key}:ending`;
    return [
      ...(chapter.ending ? [words('aloud', page, null, chapter.ending)] : []),
      // What the evening's turns lead to: read by the master, told when it happened.
      ...(chapter.consequences ?? []).map((turn, at): Item => ({
        kind: 'turn',
        at,
        page,
        n: null,
        label: '',
        person: null,
        optional: true,
        passages: [
          { as: 'when', text: turn.if },
          { as: 'text', text: turn.then },
        ],
      })),
    ];
  }
  return [];
}

/**
 * The step the evening goes on from: the first one not played after the last that was; the last one when
 * nothing is left. A step the table went past stays unmarked behind it and does not call the book back. A
 * step that waits for the table to come to it («если с ним заговорят») is never the next one, nor does it
 * say how far the evening has come.
 */
export function nextItem(items: readonly Item[], played: readonly number[]): number {
  const done = (item: Item) => item.n !== null && played.includes(item.n);
  let after = 0;
  items.forEach((item, i) => {
    if (done(item) && !item.optional) after = i + 1;
  });
  const at = items.findIndex(
    (item, i) => i >= after && item.n !== null && !item.optional && !done(item),
  );
  return at >= 0 ? at : Math.max(0, items.length - 1);
}

// ---- Pages ----
/** A part of a step on a page: its sentences from `a` up to `b`. */
export interface Part {
  readonly i: number;
  readonly a: number;
  readonly b: number;
}
/** A sentence of a step. */
export type Words = Pick<Part, 'i' | 'a'>;
/** The page that holds a sentence, or -1. */
export const pageHolding = (pages: readonly (readonly Part[])[], { i, a }: Words): number =>
  pages.findIndex((page) => page.some((part) => part.i === i && part.a <= a && a < part.b));
export const lengthOf = (item: Item): number =>
  item.passages.reduce((sum, p) => sum + sentences(p.text).length, 0);

/** The passages of a part, each with its own sentences only. */
export function partOf(item: Item, part: Part): Item['passages'] {
  let at = 0;
  return item.passages.flatMap((p) => {
    const all = sentences(p.text);
    const from = Math.max(0, part.a - at);
    const to = Math.min(all.length, part.b - at);
    at += all.length;
    return to > from ? [{ as: p.as, text: all.slice(from, to).join(' ') }] : [];
  });
}

/**
 * Lays the steps out page by page, as a printer would: a line is never cut, a long step goes on
 * overleaf from the next sentence, and a page is not begun with a lone last sentence when the step
 * fits whole on the next one. `tall` measures a part at the page's width.
 */
export function layOut(
  items: readonly Item[],
  room: number,
  /** The room of the first page, where the scene's name stands. */
  firstRoom: number,
  tall: (part: Part) => number,
): Part[][] {
  const pages: Part[][] = [[]];
  let left = firstRoom;
  const put = (part: Part, height: number) => {
    pages[pages.length - 1]?.push(part);
    left -= height;
  };
  const over = () => {
    pages.push([]);
    left = room;
  };
  items.forEach((item, i) => {
    const count = Math.max(1, lengthOf(item));
    const whole = { i, a: 0, b: count };
    const height = tall(whole);
    if (height <= left) {
      put(whole, height);
      return;
    }
    if (height <= room && left < room * 0.4) {
      over();
      put(whole, height);
      return;
    }
    for (let a = 0; a < count;) {
      let b = count;
      while (b > a + 1 && tall({ i, a, b }) > left) b -= 1;
      const part = { i, a, b };
      const high = tall(part);
      if (high > left && (left < firstRoom || pages.length > 1) && left < room) {
        over();
        continue;
      }
      put(part, high);
      a = b;
      if (a < count) over();
    }
  });
  return pages;
}
