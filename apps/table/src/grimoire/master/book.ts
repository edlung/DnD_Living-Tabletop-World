import { keepAwake } from '../../awake.ts';
import type { Campaign } from '../../data.ts';
import { showBigCode } from '../../dm/big-code.ts';
import { noteOrigin, bindRolls } from '../../dm/book-rolls.ts';
import { callOnTv } from '../../dm/call.ts';
import { fightAction, useRoller } from '../../dm/fight.ts';
import { openFind } from '../../dm/find-ui.ts';
import { bindJournal } from '../../dm/journal-ui.ts';
import { bindRoom } from '../../dm/room.ts';
import { bindPhones, seatOf } from '../../dm/phones.ts';
import { keepPlace } from '../../dm/place.ts';
import { togglePlayedStep } from '../../dm/played.ts';
import { toaster } from '../../dm/toast.ts';
import { Tray } from '../../dm/tray.ts';
import { DiceStage } from '../../dice-stage.ts';
import { must, store } from '../../html.ts';
import { current, onRoll, onState, show, type TvView } from '../../link.ts';
import { sealSound } from '../sounds.ts';
import { keepOpen, markMore, patch, unfold, watchPictures, watchScroll } from '../view.ts';
import { bindBackWay } from './back-way.ts';
import { bindBoard } from './board-hand.ts';
import { answer, askTable, draftPress, rollFor, tellThrows, toldSum, unasked } from './check.ts';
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
import { bindEvening } from './evening-press.ts';
import { pressDeed } from './deeds.ts';
import { takeBack } from './casting.ts';
import { toClosing } from './closing.ts';
import { burstWaits, slipAbout } from './fight-leaf.ts';
import { flip } from './flip.ts';
import { bindScreens } from './screens.ts';
import { AROUND } from './card.ts';
import { seatsView, watchSeats } from './gather.ts';
import { learnBy, placeHint } from './hints.ts';
import { bindKeys } from './keys.ts';
import { layBefore } from './laid.ts';
import { bindLeafing } from './leafing.ts';
import { bindLines } from './lines.ts';
import { seenOf } from './glance.ts';
import { watchMade } from './made.ts';
import { bindMirror } from './mirror.ts';
import { bindNotes, growNote } from './notes.ts';
import {
  afterMark,
  markPlayed,
  pageToOpen,
  pageWith,
  stepSaying,
  stepAfter,
  wayOn,
} from './onward.ts';
import { pressLeaf, pressShared, pressTable } from './press.ts';
import { pages, shell } from './frame.ts';
import { bindPaths } from './paths.ts';
import { bindReading } from './reading.ts';
import { itemsOf } from './script.ts';
import { openItem } from './story.ts';
import { bindSheets } from './sheets.ts';
import { ahead as after, elsewhere, keepWords, playing } from './table-at.ts';
import { bindPen } from '../pen/press.ts';
import { ahead, picturesOf, whenLettersCome } from '../ready.ts';

/** Nobody reads ahead in one scene so long while the table waits. */
const STAYS_MS = 3 * 60_000;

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
  const layAnew = bindReading(desk);
  let touched = false;
  let shown = slipAbout(desk);
  const lines = bindLines(book, desk);
  let backWay: ReturnType<typeof bindBackWay> | null = null;
  /** `back`: the master comes back to what lies there, and finds it at the line he left. */
  const draw = (back = false) => {
    lines.keep();
    patch(book, pages(desk, redraw));
    const story = book.querySelector<HTMLElement>('.leaf.l .story');
    if (story && layAnew(story, touched)) patch(book, pages(desk, redraw));
    if (story && !ui.placed) {
      // Only now its pages are laid out: the book opened at another bookmark did not know its page.
      Object.assign(ui, { placed: true, sub: pageToOpen(desk) });
      patch(book, pages(desk, redraw));
      layAnew(book.querySelector<HTMLElement>('.leaf.l .story') ?? story, touched);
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
    lines.settle(back);
    if (placeHint(desk, book)) patch(book, pages(desk, redraw));
    markMore(book);
    drawer.hidden = !ui.dice;
    keepTab(campaign.id, ui.tab, ui.hero);
    backWay?.drawn();
  };
  const redraw = () => {
    draw();
  };

  let staying = 0;
  /**
   * A page read before an evening is the one its chronicle begins with. On an evening it is only read,
   * until it has lain open so long that it can only be played: a master who shows and marks nothing.
   */
  const read = (opening = false) => {
    window.clearTimeout(staying);
    const { index, sub } = ui;
    const [first] = spreadOf(desk, index)[sub] ?? [];
    // A book just opened lies at the words kept before; its letters may still come and shift its pages.
    if (first && !opening) keepWords(desk, 'story', first);
    if (!playing(desk)) journal.visit(leafAt(desk));
    else
      staying = window.setTimeout(() => {
        const lies = ui.tab === 'story' && !ui.fight && ui.index === index && ui.sub === sub;
        if (!lies || !after(desk)) return;
        ribbonHere();
        draw();
      }, STAYS_MS);
  };
  const onFold = ({ target }: Event) => {
    if (target instanceof HTMLDetailsElement && target.dataset['k'] === AROUND)
      ui.around = target.open;
  };
  book.addEventListener('toggle', onFold, true);
  // A slip over the book wrote something down for a hero.
  const onBag = (event: Event) => {
    draw();
    if (event instanceof CustomEvent && typeof event.detail === 'string') toast(event.detail);
  };
  window.addEventListener('ltw-bag', onBag);
  cleanups.push(() => {
    window.clearTimeout(staying);
    book.removeEventListener('toggle', onFold, true);
    window.removeEventListener('ltw-bag', onBag);
  });
  const { open, turn, toStep, toTable, toTab } = bindLeafing(book, desk, { draw, read });
  backWay = bindBackWay(desk, toTab);
  cleanups.push(backWay.stop);
  const pen = bindPen(root, desk, { draw: redraw, open, say: toast });
  const sheets = bindSheets(book, desk, redraw, before !== null);
  cleanups.push(sheets.stop, pen.stop, watchMade(desk, { draw: redraw, say: toast }));
  /**
   * The game is at this step: something of it was shown, played or thrown. The ribbon lies here, and the
   * chronicle goes by it too, never by the pages the master looked at.
   */
  const ribbonHere = (i = openItem(desk)) => {
    if (ui.tab !== 'story') return;
    const part = spreadOf(desk, ui.index)[ui.sub]?.find((x) => x.i === i);
    keepPlace(campaign, leaves, 'ribbon', ui.index);
    keepWords(desk, 'ribbon', { i, a: part?.a ?? 0 });
    journal.visit(leafAt(desk));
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
    redraw,
    { remind: false },
  );
  const screens = bindScreens(root, desk, toast);
  const growth = bindPaths(root, desk, toast, redraw, (n) => {
    goTo(n);
    // He came for the heroes' chances: they lie open.
    unfold(book, 'пути героев');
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
      // The master's own throw for everybody is seen in the book too, not on the table alone.
      else if (!roll.who && !roll.hero && !roll.combat)
        toast(
          `На столе: ${roll.result.label || roll.result.formula}, ${String(roll.result.total)}.`,
        );
    }),
    onState(campaign.id, () => {
      draw();
    }),
  );

  const silently = (act: string, at = ui.index) => {
    quiet = true;
    journal.press(act, leafAt(desk, at), at);
    quiet = false;
  };
  const night = bindEvening(desk, {
    ...{ say: toast, draw: redraw, toTab, ribbon: ribbonHere, silently },
    lay: () => {
      pen.lay();
    },
    press: (act, leaf, at) => {
      journal.press(act, leaf, at);
    },
  });
  const { begins, cast } = night;
  /** «Дальше»: the open step is played, and the book goes on to the next one. */
  const onward = () => {
    // From a page the master only looks at the keys lead back to the game.
    if (elsewhere(desk)) {
      toTable();
      return;
    }
    const way = wayOn(desk);
    if (!way) return;
    // Before an evening the book is read: nothing is marked by going on.
    const game = playing(desk);
    if (way.to === 'page') turn(1);
    else {
      if (game) markPlayed(desk);
      if (way.to === 'leaf') open(way.index);
      else toStep(way.item);
    }
    if (!game) return;
    ribbonHere();
    draw();
  };

  const press = (act: string, target: HTMLElement): boolean => {
    const data = target.dataset;
    if (draftPress(desk, act, data)) {
      // The check is written on the right page: a device turned to one page at a time shows that one.
      ui.side = 'r';
      return true;
    }
    const leafPress = pressLeaf(desk, act, data, toast);
    if (leafPress !== null) return leafPress;
    const deed = pressDeed(
      desk,
      act,
      data,
      { cast, say: toast, ribbon: ribbonHere, redraw },
      placeAt(desk),
    );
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
        begins(data['at'] === undefined ? undefined : Number(data['at']));
        return false;
      case 'g-back-view':
        takeBack(desk);
        return true;
      case 'g-ribbon':
        toTable();
        return false;
      case 'g-reopen':
        night.goOnAgain();
        return false;
      case 'g-drop':
        return night.drop();
      case 'g-play':
        ribbonHere();
        return true;
      case 'g-tick': {
        const n = Number(data['n']);
        const on = togglePlayedStep(campaign, data['page'] ?? '', n);
        // A mark taken back opens its step again.
        const step = itemsOf(campaign, leafAt(desk)).findIndex((item) => item.n === n);
        Object.assign(ui, { item: on ? null : step, tool: null });
        if (!on) return true;
        ribbonHere(step);
        const next = afterMark(desk);
        if (next === null) return true;
        toStep(next);
        return false;
      }
      case 'g-ask':
        if (!askTable(desk)) return false;
        // The table's own check, called over any page, plays none of its steps.
        if (ui.asked?.from) ribbonHere();
        draw();
        if (matchMedia('(pointer: fine)').matches)
          book.querySelector<HTMLElement>('.leaf.r [data-told]')?.focus({ preventScroll: true });
        return false;
      case 'g-told-set': {
        // Leaving the field has written it already; an empty one is shown where to write.
        const field = target.closest('li')?.querySelector<HTMLInputElement>('[data-told]');
        if (!field || toldSum(desk, field)) return true;
        field.focus();
        return false;
      }
      case 'g-told':
        tellThrows(data['way']);
        return true;
      case 'g-roll-for':
        rollFor(desk, data['key'] ?? '');
        return true;
      case 'g-ask-done': {
        // A check of the table's own leaves the script's step where it was.
        const { asked } = ui;
        const done = asked?.from && Object.keys(asked.got).length > 0;
        const good = asked !== null && Object.values(asked.got).some((x) => x.total >= asked.dc);
        const view = current(campaign.id);
        if (view?.call) show(campaign.id, view.view, null);
        Object.assign(ui, { asked: null, draft: null, tool: null });
        const came = done ? stepAfter(desk, good) : null;
        if (came !== null) {
          markPlayed(desk);
          toStep(came);
          ribbonHere(came);
          draw();
          return false;
        }
        // «Рассказано, дальше»: the step is played; the next scene waits for its own press.
        if (done && wayOn(desk)?.to === 'step') {
          onward();
          return false;
        }
        if (done) markPlayed(desk);
        else ui.item = null;
        return true;
      }
      default:
        screens.press(act);
        return false;
    }
  };

  const onClick = (event: MouseEvent) => {
    const target = (event.target as Element).closest<HTMLElement>('[data-act]');
    if (!target || !root.contains(target) || target.hasAttribute('disabled')) return;
    const act = target.dataset['act'] ?? '';
    if (target.matches('.seal, .toTable')) sealSound();
    learnBy(desk, act);
    if (sheets.press(act, target) || pen.press(act, target)) return;
    if (act.startsWith('g-') || act === 'go') {
      const card = ui.tool;
      // Put away, a seal's card leaves the step under it at the line it was read at.
      if (press(act, target)) draw((card !== null && ui.tool === null) || act === 'g-side');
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
        // What was shown stays open: its words are said now, and «Дальше» marks them played.
        if (target.classList.contains('toTable') && ui.tab === 'story' && !ui.tool)
          ui.item = openItem(desk);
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
        window.setTimeout(redraw, 0);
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
        night.end(act);
        return;
      case 'ribbon':
        ribbonHere();
        draw();
        return;
      case 'person':
      case 'clue':
        press(act === 'person' ? 'g-person' : 'g-find', target);
        draw();
        return;
      case 'qr-big':
        showBigCode(root, target, () => {
          const { hero } = target.dataset;
          return hero !== undefined && seatOf(campaign.id, hero) > 0;
        });
        return;
    }
  };
  /** A spread found by the search, in this book's own places. */
  const goTo = (n: number, found?: Found) => {
    const leaf = leaves[n];
    if (!leaf) return;
    sheets.away();
    if (isStory(leaf)) {
      open(n, 0, n >= ui.index, () => {
        const item = found?.match ? stepSaying(desk, found.words ?? '', found.match) : null;
        return item === null ? null : { item, sub: pageWith(desk, item) };
      });
      if (ui.item === null) unfold(book, found?.match);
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
        if (ui.dice) ui.dice = false;
        else if (ui.tool) ui.tool = null;
        else if (ui.tab !== 'story') {
          toTab('story');
          return;
        }
        draw(true);
      },
      find: () => {
        openFind(root, campaign, leaves, goTo, book);
      },
      help: () => {
        sheets.away();
        toTab('help');
      },
    }),
    watchSeats(desk, redraw),
    bindNotes(root, desk, redraw, toast),
  );
  const sized = new ResizeObserver(() => {
    draw();
  });
  sized.observe(book);
  draw();
  placeLeft(book);
  cleanups.push(whenLettersCome(redraw));
  dice.warm();
  if (!current(campaign.id)) show(campaign.id, { kind: 'cover' });
  store.set(`meta:read:${campaign.id}`, Date.now());
  read(true);
  return () => {
    for (const cleanup of cleanups) cleanup();
    sized.disconnect();
    mirror.stop();
    screens.stop();
    host.innerHTML = '';
  };
}
