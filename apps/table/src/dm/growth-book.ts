import type { Campaign } from '../data.ts';
import type { Html } from '../html.ts';
import { focusIn, pressOf, redraw } from '../growth/paint.ts';
import { isEmpty, merge, newer, part, stepsIn, type Step, type Writing } from '../growth/rows.ts';
import { keepRows, rowsOf, step } from '../growth/store.ts';
import { pairOf, type GrowthRows } from '../growth/types.ts';
import { heroState, journalLine, pactState, pairNames, shortName } from '../growth/words.ts';
import { readHeardGrowth, tellGrowth } from '../remote/growth.ts';
import { relayAvailable } from '../remote/relay.ts';
import { tableRoom } from '../remote/room.ts';
import { storyPlace } from './back.ts';
import { pathLine, pathPage, pathSide, sceneOf } from './growth-page.ts';
import { endingPaths, eveningChances, sceneChances } from './growth-scene.ts';
import { keepDrafts, openTakeBack, openWriting } from './growth-slip.ts';
import { write } from './journal.ts';
import type { Leaf } from './leaves.ts';
import type { Toast } from './toast.ts';

/**
 * The heroes' paths at work in the DM's book (ADR 0114): the presses on their pages, the records
 * that come from the players' cards, and what both change — the parts of the open spread, the
 * evening's journal, the other cards. A record from a card is news only while it is fresh: a phone
 * that comes back with last week's path is heard without a word. Nothing of it goes on the TV.
 */
interface Host {
  readonly dm: HTMLElement;
  readonly campaign: Campaign;
  readonly leaves: readonly Leaf[];
  readonly go: (index: number) => void;
  readonly toast: Toast;
  /** A book that draws its own pages does it here; the parts are not laid in place then. */
  readonly drawn?: () => void;
}

export interface GrowthBook {
  /** Whether the press was a path's. */
  readonly press: (act: string, target: HTMLElement) => boolean;
  /** Whether a card's message was its path. */
  readonly heard: (said: unknown) => boolean;
}

const FRESH_MS = 10 * 60 * 1000;

/** A part of a spread by its address: what `redraw` puts in its place. */
function partOf(campaign: Campaign, address: string): Html | null {
  const at = address.indexOf(':');
  const key = address.slice(at + 1);
  const chapter = () => campaign.chapters.find((one) => String(one.number) === key);
  switch (address.slice(0, at)) {
    case 'page':
      return pathPage(campaign, key);
    case 'side':
      return pathSide(campaign, key);
    case 'line':
      return pathLine(campaign, key);
    case 'scene':
      return sceneChances(campaign, key);
    case 'evening': {
      const open = chapter();
      return open ? eveningChances(campaign, open) : null;
    }
    case 'ending':
      return endingPaths(campaign, Number(key));
    default:
      return null;
  }
}

export function bindGrowthBook({ dm, campaign, leaves, go, toast, drawn }: Host): GrowthBook {
  const growth = campaign.growth;
  const keys = campaign.heroes.map((hero) => hero.key);
  const pages = () => [...dm.querySelectorAll<HTMLElement>('[data-growth-part]')];

  const repaint = () => {
    if (drawn) {
      drawn();
      return;
    }
    for (const place of pages()) {
      const html = partOf(campaign, place.dataset['growthPart'] ?? '');
      if (html) redraw(place, html.text);
    }
  };
  const openPath = (hero: string) => {
    const at = leaves.findIndex((leaf) => leaf.kind === 'growth' && leaf.hero === hero);
    if (at >= 0) go(at);
  };
  /** The story's scene the table is in, beside which a record is written. */
  const sceneNow = (): string | undefined => {
    const leaf = leaves[storyPlace(campaign, leaves) ?? -1];
    if (leaf?.kind !== 'scene') return undefined;
    return campaign.chapters.find((one) => one.number === leaf.chapter)?.pages[leaf.page]?.key;
  };
  /** The records to every card they concern. */
  const tellCards = (rows: GrowthRows, but?: string) => {
    if (!relayAvailable()) return;
    for (const hero of keys) {
      const own = part(rows, hero);
      if (hero !== but && !isEmpty(own))
        void tellGrowth(tableRoom(campaign.id), campaign.id, hero, own);
    }
  };
  /** What changed goes into the evening's journal, in the table's words. */
  const log = (rows: GrowthRows, heroes: readonly string[], pacts: readonly string[]) => {
    if (!growth) return;
    for (const what of [...heroes.map((hero) => ({ hero })), ...pacts.map((pair) => ({ pair }))]) {
      const line = journalLine(campaign, growth, rows, what);
      if (line) write(campaign, 'note', line);
    }
  };

  const taken = (what: Step) => {
    const before = rowsOf(campaign);
    const refused = step(campaign, what, sceneNow());
    if (refused) return refused;
    const rows = rowsOf(campaign);
    keepDrafts(campaign, before, rows);
    if (what.kind !== 'back')
      log(rows, 'hero' in what ? [what.hero] : [], 'pair' in what ? [what.pair] : []);
    tellCards(newer(rows, before));
    repaint();
    return null;
  };

  return {
    press: (act, target) => {
      if (act !== 'growth') return false;
      if (!growth) return true;
      const { g = '', hero = '', path = '', pair = '', scene = '' } = target.dataset;
      // After the slip the focus goes back to the part the press was on.
      const place = target.closest<HTMLElement>('[data-growth-part]');
      const address = place?.dataset['growthPart'];
      const pressed = pressOf(target);
      const closed = () => {
        const again = pages().find((one) => one.dataset['growthPart'] === address);
        if (again) focusIn(again, pressed);
      };
      const write = (what: Writing) => {
        openWriting({ dm, campaign, closed }, what, (text) => taken({ ...what, text }));
      };
      switch (g) {
        case 'open':
          openPath(hero);
          break;
        case 'hero': {
          const i = keys.indexOf(hero);
          go(leaves.findIndex((leaf) => leaf.kind === 'heroes' && leaf.index === i - (i % 2)));
          break;
        }
        case 'scene': {
          const at = sceneOf(campaign, scene);
          if (at)
            go(
              leaves.findIndex(
                (leaf) =>
                  leaf.kind === 'scene' && leaf.chapter === at.chapter && leaf.page === at.page,
              ),
            );
          break;
        }
        case 'deed':
          write({ kind: 'deed', hero, path });
          break;
        case 'use':
        case 'gift':
          write({ kind: g, hero });
          break;
        case 'pact':
        case 'strain':
        case 'keep':
        case 'duet':
          write({ kind: g, pair });
          break;
        case 'choose':
          taken({ kind: 'choose', hero, path });
          break;
        case 'back': {
          const what = pair ? { pair } : { hero };
          openTakeBack({ dm, campaign, closed }, what, () => {
            taken({ kind: 'back', ...what });
          });
          break;
        }
      }
      return true;
    },

    heard: (said) => {
      if (!growth) return false;
      const heard = readHeardGrowth(said, campaign.id, growth, keys);
      if (!heard) return false;
      const before = rowsOf(campaign);
      const since = Date.now() - FRESH_MS;
      const { rows, heroes, pacts } = merge(before, heard.rows, sceneNow(), since);
      keepRows(campaign, rows);
      keepDrafts(campaign, before, rows);
      // What the book has newer goes back to the card; a changed word also to the other card.
      const back = newer(part(rows, heard.hero), heard.rows);
      if (!isEmpty(back)) void tellGrowth(tableRoom(campaign.id), campaign.id, heard.hero, back);
      if (heroes.length + pacts.length === 0) return true;
      tellCards(
        {
          heroes: {},
          pacts: Object.fromEntries(
            Object.entries(rows.pacts).filter(([pair]) => pacts.includes(pair)),
          ),
        },
        heard.hero,
      );
      repaint();
      // A step taken back on the phone is drawn, and is not news.
      const isNews = (kind: 'heroes' | 'pacts') => (key: string) =>
        (rows[kind][key]?.at ?? 0) >= since &&
        stepsIn(rows[kind][key]) >= stepsIn(before[kind][key]);
      const newHeroes = heroes.filter(isNews('heroes'));
      const newPacts = pacts.filter(isNews('pacts'));
      log(rows, newHeroes, newPacts);
      const [hero = heard.hero] = newHeroes;
      const [pair] = newPacts;
      if (newHeroes.length)
        toast(
          `${shortName(campaign, hero)}, путь: ${heroState(rows.heroes[hero]).toLowerCase()}.`,
          {
            label: 'Открыть',
            run: () => {
              openPath(hero);
            },
          },
        );
      else if (pair && pairOf(pair).every((key) => keys.includes(key)))
        toast(`${pairNames(campaign, pair)}: ${pactState(rows.pacts[pair]).toLowerCase()}.`, {
          label: 'Открыть',
          run: () => {
            openPath(heard.hero);
          },
        });
      return true;
    },
  };
}
