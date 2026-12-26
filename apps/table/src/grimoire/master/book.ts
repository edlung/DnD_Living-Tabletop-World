import { keepAwake } from '../../awake.ts';
import type { Campaign } from '../../data.ts';
import { showBigCode } from '../../dm/big-code.ts';
import { noteOrigin, bindRolls } from '../../dm/book-rolls.ts';
import { callOnTv } from '../../dm/call.ts';
import { fightAction, useRoller } from '../../dm/fight.ts';
import { openFind } from '../../dm/find-ui.ts';
import { bindJournal } from '../../dm/journal-ui.ts';
import { bindRoom } from '../../dm/room.ts';
import { bindPhones } from '../../dm/phones.ts';
import { keepPlace, placeOf } from '../../dm/place.ts';
import { togglePlayedStep } from '../../dm/played.ts';
import { toaster } from '../../dm/toast.ts';
import { Tray } from '../../dm/tray.ts';
import { DiceStage } from '../../dice-stage.ts';
import { must } from '../../html.ts';
import { current, onRoll, onState, show, type TvView } from '../../link.ts';
import { sealSound } from '../sounds.ts';
import { keepOpen, markMore, patch, unfold, watchPictures, watchScroll } from '../view.ts';
import { bindBoard } from './board-hand.ts';
import { answer, askTable, draftPress, rollFor, unasked } from './check.ts';
import {
  deskOf,
  isStory,
  keepTab,
  leafAt,
  openAt,
  placeAt,
  placeLeft,
  spreadOf,
  type Found,
  type Tab,
} from './desk.ts';
import { pressDeed } from './deeds.ts';
import { layOnTable, takeBack } from './casting.ts';
import { closedToday, toClosing } from './closing.ts';
import { burstWaits, slipAbout } from './fight-leaf.ts';
import { flip } from './flip.ts';
import { bindScreens } from './screens.ts';
import { beginEvening, layTonight, seatsView, watchSeats } from './gather.ts';
import { learnBy } from './hints.ts';
import { bindKeys } from './keys.ts';
import { layBefore } from './laid.ts';
import { seenOf } from './glance.ts';
import { watchMade } from './made.ts';
import { bindMirror } from './mirror.ts';
import { bindNotes, growNote } from './notes.ts';
import { markPlayed, nextPage, pageWith, stepSaying, wayOn } from './onward.ts';
import { pressLeaf, pressShared, pressTable } from './press.ts';
import { pages, shell } from './frame.ts';
import { bindPaths } from './paths.ts';
import { measure, openItem } from './story.ts';
import { bindSheets } from './sheets.ts';
import { bindPen } from '../pen/press.ts';
import { ahead, picturesOf } from '../ready.ts';
import { TABS } from './leaves.ts';

/**
 * The master's grimoire: the evening step by step on the left page, the plate and the way to play it on
 * the right, bookmarks, seals. All it does is the table's own: the state, the rules, the phones.
 */
export function mountGrimoire(
  host: HTMLElement,
  campaign: Campaign,
  /** The pages of this very book as they lay a moment ago: what has not changed on them stays. */
  before: HTMLElement | null = null,
): () => void {
  const desk = deskOf(campaign);
  const { leaves, ui } = desk;
  host.innerHTML = shell(campaign).text;
  const root = must<HTMLElement>(host, '.dm');
  const book = must<HTMLElement>(root, '.bk-host');
  layBefore(book, before);
  const drawer = must<HTMLElement>(root, '.bk-dice');
  const toast = toaster(must<HTMLElement>(root, '.toasts'));
  const cleanups: (() => void)[] = [ahead(picturesOf(campaign, desk.look))];
  keepOpen(book);
  watchScroll(book);
  watchPictures(book);

  // ---- Drawing ----
  const mirror = bindMirror(
    book,
    campaign.id,
    () => seenOf(desk, current(campaign.id)?.view ?? { kind: 'cover' }).src ?? desk.look.cover(),
  );
  let touched = false;
  let shown = slipAbout(desk);
  const draw = () => {
    patch(book, pages(desk, draw));
    const story = book.querySelector<HTMLElement>('.leaf.l .story');
    if (story && measure(desk, story)) {
      // Until the first press the book stays at its place while the letters come and shift the pages.
      ui.sub = touched ? Math.min(ui.sub, spreadOf(desk, ui.index).length - 1) : nextPage(desk);
      patch(book, pages(desk, draw));
    }
    const about = slipAbout(desk);
    if (about !== shown) book.querySelector('.leaf.l > .body')?.scrollTo(0, 0);
    shown = about;
    mirror.place();
    const note = book.querySelector<HTMLTextAreaElement>(
      '[data-note], [data-guest="about"], [data-grow]',
    );
    if (note) growNote(note);
    pen.drawn();
    sheets.drawn();
    markMore(book);
    drawer.hidden = ui.tool !== 'dice';
    keepTab(campaign.id, ui.tab, ui.hero);
  };
  const toNextStep = () => {
    if (nextPage(desk) === ui.sub) return;
    ui.sub = nextPage(desk);
    draw();
  };

  const open = (index: number, sub = 0, forward = true) => {
    if (!isStory(leaves[index])) return;
    flip(book, forward, () => {
      Object.assign(ui, {
        tab: 'story',
        index,
        sub: Math.max(0, sub),
        item: null,
        tool: null,
        side: 'l',
        draft: null,
        // A fight that goes on waits on its field; the seal «Бой» leads back to it.
        fight: null,
      } satisfies Partial<typeof ui>);
      keepPlace(campaign, leaves, 'page', index);
      keepPlace(campaign, leaves, 'story', index);
      draw();
      if (sub < 0) {
        ui.sub = spreadOf(desk, index).length - 1;
        draw();
      }
    });
    journal.visit(leafAt(desk));
  };
  const turn = (step: number) => {
    const count = spreadOf(desk, ui.index).length;
    const next = ui.sub + step;
    if (next >= 0 && next < count) {
      flip(book, step > 0, () => {
        Object.assign(ui, { sub: next, item: null, tool: null, side: 'l', draft: null });
        draw();
      });
    } else if (step > 0) open(ui.index + 1);
    else open(ui.index - 1, -1, false);
  };
  const pen = bindPen(root, desk, { draw, open, say: toast });
  const sheets = bindSheets(book, desk, draw, before !== null);
  cleanups.push(sheets.stop, pen.stop, watchMade(desk, { draw, say: toast }));
  /** The ribbon lies where the table is: where something was shown, played or thrown. */
  const ribbonHere = () => {
    if (ui.tab === 'story') keepPlace(campaign, leaves, 'ribbon', ui.index);
  };

  // ---- What the table's own modules do for the book ----
  const dice = new DiceStage(root, { campaign: () => campaign.id, who: 'Только вам' });
  const tray = new Tray(must<HTMLElement>(root, '.tray'), campaign, dice);
  useRoller((spec) => tray.throw(spec, 'self', 1200));
  const phones = bindPhones(root, campaign, toast);
  /** An evening begun or closed by its own seal needs no notice of it. */
  let quiet = false;
  const journal = bindJournal(
    root,
    campaign,
    leaves,
    (text, action) => {
      if (!quiet) toast(text, action);
    },
    draw,
    { lastBegins: false, remind: false },
  );
  const screens = bindScreens(root, desk, toast);
  const growth = bindPaths(root, desk, toast, draw, (n) => {
    goTo(n);
  });
  /** A roll that answered the open check stands on its page: no notice says it again, but over a sheet. */
  let answered = false;
  const said = (text: string) => {
    // A save that a burst waits for stands beside its hero already.
    if ((!answered || ui.sheet !== null) && !(burstWaits() && /спасбросок/.test(text))) toast(text);
    answered = false;
  };
  const redrawFight = () => {
    if (ui.fight ?? ui.asked) draw();
  };
  cleanups.push(
    keepAwake(),
    phones.stop,
    journal.stop,
    bindRolls(
      root,
      campaign,
      phones,
      tray,
      said,
      redrawFight,
      () => ({ index: ui.index, leaf: leafAt(desk) }),
      (heard) => growth.heard(heard),
    ),
    bindBoard(campaign, root, (part) => {
      if (part === 'slip') ui.side = 'l';
      draw();
    }),
    bindRoom(root, campaign),
    onRoll(campaign.id, (roll) => {
      answered = answer(desk, roll) || unasked(desk, roll);
      if (answered) draw();
    }),
    onState(campaign.id, () => {
      draw();
    }),
  );

  const cast = (view: TvView) => {
    ribbonHere();
    layOnTable(desk, view, toast);
  };
  /** A step whose picture was put on the table is played: the pen marks it. */
  const markShown = () => {
    if (ui.tool || ui.tab !== 'story') return;
    const at = openItem(desk);
    markPlayed(desk);
    // What was shown stays open: its words are said now.
    ui.item = at;
  };
  const toTab = (to: Tab) => {
    if (to === ui.tab) return;
    const at = (tab: Tab) => TABS.findIndex(([x]) => x === tab);
    flip(book, at(to) > at(ui.tab), () => {
      Object.assign(ui, { tab: to, tool: null, side: 'l' });
      draw();
    });
  };
  /** «Дальше»: the open step is played, and the book goes on to the next one. */
  const onward = () => {
    const way = wayOn(desk);
    if (!way) return;
    if (way.to === 'page') {
      turn(1);
      return;
    }
    markPlayed(desk);
    ribbonHere();
    if (way.to === 'leaf') {
      open(way.index);
      ribbonHere();
      draw();
      return;
    }
    const page = pageWith(desk, way.item);
    const go = () => {
      Object.assign(ui, { sub: page, item: way.item, tool: null, side: 'l', draft: null });
      draw();
    };
    if (page === ui.sub) go();
    else flip(book, page > ui.sub, go);
  };

  const silently = (act: string) => {
    quiet = true;
    journal.press(act, leafAt(desk), ui.index);
    quiet = false;
  };
  const press = (act: string, target: HTMLElement): boolean => {
    const data = target.dataset;
    if (draftPress(desk, act, data)) return true;
    const leafPress = pressLeaf(desk, act, data, toast);
    if (leafPress !== null) return leafPress;
    // A fight laid out begins the evening: no notice over its first turn, but for a table just closed.
    quiet = act === 'g-war' && !closedToday(campaign);
    const deed = pressDeed(
      desk,
      act,
      data,
      { cast, say: toast, ribbon: ribbonHere },
      placeAt(desk),
    );
    quiet = false;
    if (deed !== null) return deed;
    switch (act) {
      case 'g-tab':
        toTab(data['tab'] as Tab);
        return false;
      case 'g-go':
      case 'go': {
        goTo(Number(data['to'] ?? 0), data);
        return false;
      }
      case 'g-to-close':
        Object.assign(ui, { side: 'r', tool: null });
        draw();
        toClosing(book);
        return false;
      case 'g-turn':
        turn(Number(data['step'] ?? 1));
        return false;
      case 'g-next':
        onward();
        return false;
      case 'g-seats':
        cast(seatsView(desk));
        return true;
      case 'g-begin':
        pen.lay();
        beginEvening(
          desk,
          () => {
            silently('evening-start');
          },
          data['at'] === undefined ? undefined : Number(data['at']),
        );
        toTab('story');
        return false;
      case 'g-back-view':
        takeBack(desk);
        return true;
      case 'g-ribbon': {
        const at = placeOf(campaign, leaves, 'ribbon');
        if (at !== null) open(at, 0, at >= ui.index);
        return false;
      }
      case 'g-tick': {
        const on = togglePlayedStep(campaign, data['page'] ?? '', Number(data['n']));
        if (on) {
          ribbonHere();
          Object.assign(ui, { item: null, tool: null });
          draw();
          toNextStep();
        }
        return true;
      }
      case 'g-ask':
        if (!askTable(desk)) return false;
        ribbonHere();
        return true;
      case 'g-roll-for':
        rollFor(desk, data['key'] ?? '');
        return true;
      case 'g-ask-done': {
        // A check of the table's own leaves the script's step where it was.
        const done = ui.asked?.from && Object.keys(ui.asked.got).length > 0;
        const view = current(campaign.id);
        if (view?.call) show(campaign.id, view.view, null);
        Object.assign(ui, { asked: null, draft: null, tool: null });
        if (done) markShown();
        ui.item = null;
        return true;
      }
      default:
        screens.press(act);
        return false;
    }
  };

  /** Begun or closed: the page the evening closes on says itself what was done. */
  const endHere = (act: string) => {
    const last = ui.tab === 'story' && leafAt(desk).kind === 'ending';
    if (act === 'evening-end') silently(act);
    else journal.press(act, leafAt(desk), ui.index);
    if (act === 'evening-end' && !last) {
      layTonight(desk);
      toTab('gather');
    }
    draw();
  };
  const onClick = (event: MouseEvent) => {
    const target = (event.target as Element).closest<HTMLElement>('[data-act]');
    if (!target || !root.contains(target) || target.hasAttribute('disabled')) return;
    const act = target.dataset['act'] ?? '';
    if (target.matches('.seal, .toTable')) sealSound();
    learnBy(desk, act);
    if (sheets.press(act, target) || pen.press(act, target)) return;
    if (act.startsWith('g-') || act === 'go') {
      if (press(act, target)) draw();
      return;
    }
    if (growth.press(act, target)) return;
    if (act === 'ask-roll') noteOrigin(target, root, ui.index, leafAt(desk));
    if (act.startsWith('fight-') || act === 'start-fight') {
      const done = fightAction(campaign, target);
      if (act === 'fight-close') ui.fight = null;
      // Its answer stands on the left page, wherever the press was.
      if (act !== 'fight-undo') ui.side = 'l';
      if (done) draw();
      return;
    }
    if (pressTable(campaign, act, target.dataset)) return;
    if (pressShared(campaign, act, target)) {
      draw();
      return;
    }
    switch (act) {
      case 'cast': {
        const view = JSON.parse(target.dataset['view'] ?? '{"kind":"cover"}') as TvView;
        if (target.classList.contains('toTable')) markShown();
        cast(view);
        return;
      }
      case 'call':
        callOnTv(campaign.id, target.dataset);
        return;
      case 'roll':
        tray.fromFormula(
          target.dataset['formula'] ?? '1к20',
          target.dataset['label'] ?? 'Бросок',
          'self',
        );
        return;
      case 'ambience':
      case 'night':
        window.setTimeout(draw, 0);
        return;
      case 'search':
        openFind(root, campaign, leaves, goTo, target);
        return;
      case 'journal':
        journal.open(target);
        return;
      case 'pace-reset':
        journal.press(act, leafAt(desk), ui.index);
        draw();
        return;
      case 'evening-start':
      case 'evening-end':
        endHere(act);
        return;
      case 'ribbon':
        keepPlace(campaign, leaves, 'ribbon', ui.index);
        draw();
        return;
      case 'person':
      case 'clue':
        press(act === 'person' ? 'g-person' : 'g-find', target);
        draw();
        return;
      case 'qr-big':
        showBigCode(root, target);
        return;
    }
  };
  /** A spread found by the search, in this book's own places. */
  const goTo = (n: number, found?: Found) => {
    const leaf = leaves[n];
    if (!leaf) return;
    sheets.away();
    if (isStory(leaf)) {
      open(n, 0, n >= ui.index);
      const item = found?.match ? stepSaying(desk, found.words ?? '', found.match) : null;
      if (item === null) {
        unfold(book, found?.match);
        return;
      }
      Object.assign(ui, { item, sub: pageWith(desk, item) });
      draw();
      return;
    }
    flip(book, true, () => {
      openAt(desk, leaf, found);
      draw();
    });
  };
  root.addEventListener('click', onClick);
  for (const press of ['pointerdown', 'keydown'])
    root.addEventListener(press, () => (touched = true), { once: true, capture: true });
  cleanups.push(
    bindKeys(root, desk, {
      next: () => {
        learnBy(desk, 'g-next');
        onward();
      },
      turn,
      show: () => {
        book.querySelector<HTMLElement>('.toTable')?.click();
      },
      back: () => {
        if (sheets.away()) return;
        if (ui.tool) ui.tool = null;
        else if (ui.tab !== 'story') {
          toTab('story');
          return;
        }
        draw();
      },
      find: () => {
        openFind(root, campaign, leaves, goTo, book);
      },
      help: () => {
        sheets.away();
        toTab('help');
      },
    }),
    watchSeats(desk, draw),
    bindNotes(root, desk, draw),
  );
  const sized = new ResizeObserver(() => {
    draw();
  });
  sized.observe(book);
  draw();
  toNextStep();
  placeLeft(book);
  document.fonts.addEventListener('loadingdone', draw);
  dice.warm();
  if (!current(campaign.id)) show(campaign.id, { kind: 'cover' });
  journal.visit(leafAt(desk));
  return () => {
    for (const cleanup of cleanups) cleanup();
    sized.disconnect();
    mirror.stop();
    screens.stop();
    document.fonts.removeEventListener('loadingdone', draw);
    host.innerHTML = '';
  };
}
