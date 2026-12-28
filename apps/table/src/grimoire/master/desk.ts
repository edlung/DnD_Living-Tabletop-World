import type { Campaign, Check, Page } from '../../data.ts';
import { activeFight } from '../../dm/fight-store.ts';
import { eveningOn, journalOf } from '../../dm/journal.ts';
import { leavesOf, type Leaf } from '../../dm/leaves.ts';
import type { OwnFight } from '../../dm/own-fight.ts';
import { placeOf } from '../../dm/place.ts';
import { endForgotten } from '../../dm/rehearsal.ts';
import type { TvView } from '../../link.ts';
import type { RollResult } from '../../roll.ts';
import { lookOf, type Look } from '../look.ts';
import { penReady, type Pen } from '../pen/state.ts';
import { leafAt, spreadOf } from './open-page.ts';
import type { Part } from './script.ts';

/** What the open grimoire knows of itself: where it is open, and what lies on its right page. */
export type Tab =
  | ('gather' | 'about' | 'help' | 'truth')
  | ('story' | 'contents' | 'world' | 'people')
  | (
      | 'heroes'
      | 'guest'
      | 'past'
      | 'path'
      | 'made'
      | 'journal'
      | 'finds'
      | 'table'
      | 'rules'
      | 'school'
    );
/** The bookmark a page without one of its own lies behind. */
export const BEHIND: Partial<Record<Tab, Tab>> = {
  about: 'gather',
  truth: 'gather',
  help: 'gather',
  path: 'heroes',
  guest: 'heroes',
  past: 'heroes',
  made: 'heroes',
  finds: 'journal',
  school: 'rules',
};
export type Tool = 'check' | 'fight' | 'rest' | 'give';
export type Way = NonNullable<Check['options']>[number];

export interface CheckDraft {
  /** The step the check belongs to, or '' for one the master calls by himself. */
  readonly from: string;
  readonly way: Way['check'];
  readonly dc: number;
  readonly heroes: readonly string[];
}
/** A check the table was called to: who throws, and what came. */
export interface Asked {
  readonly id: string;
  readonly way: Way['check'];
  readonly dc: number;
  readonly from: string;
  readonly heroes: readonly string[];
  readonly got: Readonly<Record<string, RollResult>>;
  /** Heroes whose phones were asked, and the requests they got. */
  readonly phones: readonly string[];
  readonly requests: readonly string[];
}

export interface Ui {
  tab: Tab;
  /** The story's spread and the page of it. */
  index: number;
  sub: number;
  /** Whether that page was chosen; until then it is the one the evening goes on from. */
  placed: boolean;
  /** The step whose card lies on the right; null: the first one not played. */
  item: number | null;
  tool: Tool | null;
  /** The tray of dice lies over the book's foot, whatever is open under it. */
  dice: boolean;
  /** Which page a phone shows. */
  side: 'l' | 'r';
  /** The book's sheet that lies over the page: its number (`dm/master-sheet.ts`). */
  sheet: number | null;
  draft: CheckDraft | null;
  asked: Asked | null;
  person: string | null;
  /** Someone the book keeps for an hour without a scene: a number of `pocket.people`. */
  passer: number | null;
  /** «Мир»: the place that is open, or what lies open under the map. */
  place: string | null;
  near: 'rumours' | 'spare' | null;
  rumour: number | null;
  spare: number;
  find: string | null;
  hero: string | null;
  gift: string | null;
  /** The table's own fight while it is put together. */
  brawl: Omit<OwnFight, 'key'> | null;
  /** «Бой» shows the table's own fight, not the book's. */
  ownWar: boolean;
  /** The fight whose board is open over the story. */
  fight: string | null;
  /** The evening whose scenes the contents show. */
  evening: number | null;
  /** Whether what the book says round a scene stands open under its steps. */
  around: boolean;
  /** What lay on the table before the last picture. */
  before: TvView | null;
  /** The pen over a story of the master's own (ADR 0124); null while the book is read. */
  pen: Pen | null;
}

export interface Desk {
  readonly campaign: Campaign;
  readonly look: Look;
  readonly leaves: readonly Leaf[];
  readonly ui: Ui;
  /** The story's pages by spread, once they were measured. */
  readonly pages: Map<number, readonly (readonly Part[])[]>;
  /** Checks half written, by the step they belong to: who was chosen, for what. */
  readonly drafts: Map<string, CheckDraft>;
}

export { leafAt, spreadOf };
export const isStory = (leaf: Leaf | undefined): boolean =>
  leaf?.kind === 'chapter' || leaf?.kind === 'scene' || leaf?.kind === 'ending';

export function chapterAt(desk: Desk): number {
  const leaf = leafAt(desk);
  return leaf.kind === 'chapter' || leaf.kind === 'scene' || leaf.kind === 'ending'
    ? leaf.chapter
    : 1;
}

/** The place the open spread is played in. */
export function placeAt(desk: Desk): string | null {
  const leaf = leafAt(desk);
  const chapter = desk.campaign.chapters.find((c) => c.number === chapterAt(desk));
  const page: Page | undefined = leaf.kind === 'scene' ? chapter?.pages[leaf.page] : undefined;
  return page ? desk.look.placeOfPage(page) : (chapter?.place ?? null);
}

/** What the search found, by its kind and its key among it (`dm/find.ts`). */
export interface Found {
  readonly kind?: string | undefined;
  readonly key?: string | undefined;
  /** The words round the match, and the match itself. */
  readonly words?: string | undefined;
  readonly match?: string | undefined;
}

/** Opens the page a spread of the book lives on (what the search finds). */
export function openAt({ campaign, ui }: Desk, leaf: Leaf, { kind, key }: Found = {}): void {
  const right = (tab: Tab, more: Partial<Ui> = {}) => {
    Object.assign(ui, { tab, tool: null, side: key === undefined ? 'l' : 'r', ...more });
  };
  const n = Number(key ?? 0);
  switch (leaf.kind) {
    case 'fight':
      right('story', { tool: 'fight', side: 'r' });
      ui.draft = { from: leaf.encounter, way: { kind: 'skill' }, dc: 12, heroes: [] };
      return;
    case 'clues':
      if (kind === 'handout') right('story', { tool: 'give', gift: key ?? null });
      else right('finds', { find: key ?? null });
      return;
    case 'people':
      right('people', { person: key ?? campaign.people[leaf.index]?.key ?? null, passer: null });
      return;
    case 'heroes':
      right('heroes', { hero: key ?? campaign.heroes[leaf.index]?.key ?? null });
      return;
    case 'growth':
      right('path', { hero: leaf.hero });
      return;
    case 'world':
      right('world', { place: key ?? null, near: null });
      return;
    case 'reference':
      if (leaf.rules) right('rules');
      else if (kind === 'passer') right('people', { passer: n });
      else if (kind === 'spot') right('world', { near: 'spare', spare: n, place: null });
      else right('world', { near: 'rumours', rumour: key === undefined ? null : n, place: null });
      return;
    case 'title':
      right('about');
      return;
    default:
      right('contents');
  }
}

/**
 * The page the book lies open at in this window: the one it was left at, else the scene of an
 * evening that goes on, else the gathering before it.
 */
const TAB = (campaign: string): string => `grimoire:tab:${campaign}`;
const KNOWN: readonly Tab[] = [
  ...(['gather', 'about', 'help', 'truth', 'story', 'contents', 'world', 'people'] as const),
  ...(['heroes', 'guest', 'past', 'path', 'made', 'journal'] as const),
  ...(['finds', 'table', 'rules', 'school'] as const),
];
export function keepTab(campaign: string, tab: Tab, hero: string | null = null): void {
  try {
    sessionStorage.setItem(TAB(campaign), tab);
    sessionStorage.setItem(`${TAB(campaign)}:hero`, hero ?? '');
  } catch {
    // A browser without a store opens at the usual page.
  }
}
/** What the next drawing of the book from anew has to say, and whether it stays off the fight's field. */
let later: string | null = null;
let stays = false;
/** How far each page was read, by its key: the same page opens at the same line. */
let read = new Map<string, number>();
export function openAnew(words: string | null, stay = false): void {
  later = words;
  stays = stay;
  read = new Map(
    [...document.querySelectorAll<HTMLElement>('.leaf .body[data-k]')].map((page) => [
      page.dataset['k'] ?? '',
      page.scrollTop,
    ]),
  );
  window.dispatchEvent(new HashChangeEvent('hashchange'));
}
/** Brings the pages back to where they were read, once. */
export function placeLeft(book: HTMLElement): void {
  for (const page of book.querySelectorAll<HTMLElement>('.leaf .body[data-k]'))
    page.scrollTop = read.get(page.dataset['k'] ?? '') ?? page.scrollTop;
  read = new Map();
}
export function wordLeft(): string | null {
  const words = later;
  later = null;
  return words;
}

function openTab(campaign: Campaign): Tab {
  const stay = stays;
  stays = false;
  if (activeFight(campaign, null) && !stay) return 'story';
  try {
    const kept = sessionStorage.getItem(TAB(campaign.id));
    const found = KNOWN.find((tab) => tab === kept);
    if (found) return found;
  } catch {
    // As above.
  }
  return eveningOn(journalOf(campaign)) ? 'story' : 'gather';
}

/** The hero whose page was open: given a name or a class, the book draws itself anew there. */
function openHero(campaign: Campaign): string | null {
  try {
    return sessionStorage.getItem(`${TAB(campaign.id)}:hero`) ?? null;
  } catch {
    return null;
  }
}

/** The book as it is opened: at the page it was left at, with the fight that goes on. */
export function deskOf(campaign: Campaign): Desk {
  endForgotten(campaign.id);
  const leaves = leavesOf(campaign);
  const first = leaves.findIndex(isStory);
  const opened = placeOf(campaign, leaves, 'story') ?? placeOf(campaign, leaves, 'page') ?? first;
  return {
    campaign,
    look: lookOf(campaign),
    leaves,
    pages: new Map(),
    drafts: new Map(),
    ui: {
      tab: openTab(campaign),
      index: isStory(leaves[opened]) ? opened : first,
      sub: 0,
      placed: false,
      item: null,
      tool: null,
      dice: false,
      side: 'l',
      sheet: null,
      draft: null,
      asked: null,
      person: null,
      passer: null,
      place: null,
      near: null,
      rumour: null,
      spare: 0,
      find: null,
      hero: openHero(campaign),
      gift: null,
      brawl: null,
      ownWar: false,
      fight: activeFight(campaign, null)?.encounter ?? null,
      evening: null,
      around: false,
      before: null,
      pen: penReady(campaign),
    },
  };
}
