import { keepAwake } from '../../awake.ts';
import type { Campaign } from '../../data.ts';
import { h, icon, must, raw, store } from '../../html.ts';
import {
  current,
  onRoll,
  onState,
  startTvBeacon,
  type FightState,
  type PublicRoll,
  type TvState,
} from '../../link.ts';
import { openBook } from '../../packs/library.ts';
import { seatedAt } from './company.ts';
import { playImpacts } from '@ltw/sound';
import { pageSound } from '../sounds.ts';
import { soundOn } from '../../sound.ts';
import { onOwnBook } from '../../story/keep.ts';
import { freshBlows } from '../../remote/struck.ts';
import { onTold } from '../../story/told.ts';
import { isStoryId } from '../../story/types.ts';
import { diceOf } from '../dress.ts';
import { lookOf, type Look } from '../look.ts';
import { patch } from '../view.ts';
import { DiceGlass, glassDice } from '../world/dice.ts';
import { World, type Stroke } from '../world/world.ts';
import { landing } from './board.ts';
import { deedsOf } from './deeds.ts';
import { flatBoard } from './flat.ts';
import { MAP_Z, mapSize, NOTHING, remember, settingOf, type Memory } from './setting.ts';
import { nativeApp } from '../../native.ts';
import { WARM_MS, warmFights } from './warm.ts';
import { tableWords, type Thrown } from './words.ts';

/**
 * The TV as the table everybody sits at (step 1 of `docs/GRIMOIRE_PLAN.md`). It hears the
 * book (`link.ts`) and lays what it hears on the wood: the painting in the altarpiece, the
 * figures before it, the board of a fight, real throws of the dice.
 */
export interface TableOptions {
  /** Inside the master's book: no words about full screen, and no answer to the book's call. */
  readonly embedded?: boolean;
}
export interface TableHandle {
  readonly destroy: () => void;
  /** The heroes, their names or their number were changed in this very window. */
  readonly refresh: () => void;
  /** Every picture of the first view stands on the table. */
  readonly whole: Promise<void>;
}
/** The longest a small table is hidden behind its flat picture. */
const WHOLE_MS = 1_500;

const CALL_MS = 15_000;
/** A new place fills the glass so long; then the eye steps back to the table. */
const NAMED_MS = 6_400;
const SHOWN_MS = 4_400;
/** So long the eye stays with the one whose turn begins, and with a blow. */
const TURN_MS = 3_600;
const BLOW_MS = 4_200;
const calm = matchMedia('(prefers-reduced-motion: reduce)');

/**
 * Who came to the table, kept with the number of the picture: the small table in the book, or a screen
 * opened anew, shows what the large one does (a tester saw a face on the TV the book said was not there).
 */
const seenKey = (group: string): string => `meta:table:${group}`;
function seenBy(group: string, seq: number): Memory | null {
  const kept = store.get<{ seq?: unknown; memory?: Memory } | null>(seenKey(group), null);
  return kept?.seq === seq && kept.memory ? { ...NOTHING, ...kept.memory } : null;
}
/** What was taken off the table leaves it wholly, though it may have come there earlier too. */
function without(memory: Memory, view: TvState['view'] | null): Memory {
  if (view?.kind === 'portrait') {
    const { person } = view;
    return {
      ...memory,
      face: memory.face === person ? null : memory.face,
      guests: memory.guests.filter((key) => key !== person),
    };
  }
  return view?.kind === 'item' ? { ...memory, found: null, near: null } : memory;
}

export function mountTable(
  host: HTMLElement,
  campaignId: string,
  options: TableOptions = {},
): TableHandle {
  host.innerHTML =
    h`<div class="tv" tabindex="-1"><div class="world" data-own></div><div class="tv-flat" data-own></div><div class="tv-die" data-own></div><div class="tv-words" aria-live="polite"></div>
    ${options.embedded || nativeApp() === 'tv' ? '' : raw(h`<button type="button" class="tv-full">${icon('full')}<span>На весь экран<small>или клавиша F</small></span></button>`.text)}</div>`.text;
  const tv = must<HTMLElement>(host, '.tv');
  const words = must<HTMLElement>(tv, '.tv-words');
  const dieHost = must<HTMLElement>(tv, '.tv-die');
  // In the book the table lies there already: it comes through its own painting, not out of the dark.
  const world = new World(must<HTMLElement>(tv, '.world'), { lit: options.embedded === true });
  const whole = new Promise<void>((done) => {
    world.whole(done);
    window.setTimeout(done, WHOLE_MS);
  });
  if (options.embedded) {
    tv.classList.add('is-coming');
    void whole.then(() => {
      tv.classList.remove('is-coming');
    });
  }
  const dice = new DiceGlass(dieHost);
  const cleanups: (() => void)[] = [];
  let book: Campaign | null = null;
  let campaign: Campaign | null = null;
  let look: Look | null = null;
  let state: TvState | null = null;
  let memory: Memory = NOTHING;
  /** The table before the last picture: a slip that is taken back leaves nobody standing. */
  let earlier: Memory = NOTHING;
  let mapShape = 1.5;
  let shot: readonly string[] = [];
  let named = false;
  let who: string | null = null;
  let thrown: Thrown | null = null;
  let called = true;
  let mounted = true;
  const timers = new Map<string, number>();
  const later = (name: string, ms: number, run: () => void) => {
    window.clearTimeout(timers.get(name));
    timers.set(
      name,
      window.setTimeout(() => {
        if (mounted) run();
      }, ms),
    );
  };

  const paint = () => {
    if (!campaign || !look || !state) return;
    const { view } = state;
    const fromCall = state.call && called ? state.call : null;
    world.set(settingOf(campaign, look, view, memory, { who, close: named, shot }, mapShape));
    patch(
      words,
      tableWords(campaign, look, view, { call: fromCall, thrown, named, seq: state.seq }),
    );
    tv.dataset['view'] = view.kind;
    tv.classList.toggle('is-flat', !world.works);
    if (!world.works || tv.classList.contains('is-coming'))
      tv.style.backgroundImage = `url("${memory.painting ?? look.cover() ?? ''}")`;
    if (!world.works) {
      patch(must<HTMLElement>(tv, '.tv-flat'), flatBoard(campaign, look, view));
    }
    fit();
    pins();
  };

  /** A letter that runs past its paper is set a little smaller. */
  const fit = () => {
    const paper = words.querySelector<HTMLElement>('.t-letter, .t-leaf');
    if (!paper) return;
    const inside = paper.querySelector<HTMLElement>('.t-leaf-in') ?? paper;
    for (let k = 1; k > 0.6; k -= 0.06) {
      paper.style.setProperty('--fit', k.toFixed(2));
      if (inside.scrollHeight <= inside.clientHeight + 1) break;
    }
  };

  /** The places' names over the map that lies on the wood follow the moving eye. */
  let following = 0;
  const pins = () => {
    window.cancelAnimationFrame(following);
    const old = tv.querySelector<HTMLElement>('.t-pins');
    const map = campaign?.worldMap;
    if (!campaign || state?.view.kind !== 'map' || !map) {
      old?.remove();
      return;
    }
    const here = state.view.here;
    const names = campaign.places;
    const layer = document.createElement('div');
    // The names wait for the map to lie down; on a map that lies there they only move on.
    layer.className = old ? 't-pins' : 't-pins is-coming';
    old?.remove();
    layer.innerHTML = map.pins
      .map(
        (pin) =>
          h`<span class="pin ${pin.place === here ? 'is-here' : ''}"><i></i>${pin.place === here ? h`<b>${names[pin.place]?.name ?? ''}</b>` : ''}</span>`
            .text,
      )
      .join('');
    tv.append(layer);
    const [w, d] = mapSize(mapShape);
    const follow = () => {
      map.pins.forEach((pin, i) => {
        const [x, y] = world.spot([(pin.x - 0.5) * w, 0.05, MAP_Z + (pin.y - 0.5) * d]);
        const at = layer.children[i];
        if (at instanceof HTMLElement) {
          at.style.left = `${(x * 100).toFixed(2)}%`;
          at.style.top = `${(y * 100).toFixed(2)}%`;
        }
      });
      following = requestAnimationFrame(follow);
    };
    follow();
  };

  /** The heroes who sit at the table now: the master may have changed them since. */
  const gather = (anew = false) => {
    if (!book) return;
    const next = seatedAt(book, state?.company ?? null, () => {
      if (!mounted) return;
      gather();
      paint();
    });
    const same = (a: Campaign) =>
      a.heroes.map((x) => `${x.key}:${x.name}:${x.img?.src ?? ''}`).join();
    if (!anew && campaign && same(campaign) === same(next)) return;
    if (!campaign) dice.wear(diceOf(next));
    campaign = next;
    look = lookOf(next);
  };

  /** The story was written on, or the book told what this screen has not seen of it (ADR 0124). */
  const reread = () => {
    void openBook(campaignId).then((opened) => {
      if (!mounted || !state) return;
      book = opened;
      gather(true);
      if (campaign && look) memory = remember(campaign, look, memory, state.view);
      paint();
    });
  };

  /** Whom the eye comes down to: the one whose turn it is now, and those the last word names. */
  const newShot = (before: TvState | null, fight: FightState): readonly string[] => {
    const was = before?.view.kind === 'fight' ? before.view.fight : null;
    const now = fight.fighters[fight.turn];
    if (!now) return [];
    const told = fight.event && fight.event !== was?.event ? fight.event : null;
    // A blow on a foe is seen, though no word of it is laid on the table.
    const struck = was ? freshBlows(was.struck, fight.struck).map((blow) => blow.at) : [];
    if (!told && !struck.length && was?.turn === fight.turn && was.round === fight.round)
      return shot;
    const named = fight.fighters
      .filter((f) => f.id !== now.id && (struck.includes(f.id) || told?.includes(f.name)))
      .map((f) => f.id);
    return [now.id, ...named.slice(0, 2)];
  };

  const apply = (next: TvState) => {
    const before = state;
    state = next;
    gather();
    if (!campaign || !look || !mounted) return;
    const { view } = next;
    const place = memory.place;
    // Another window of this table, or this one before it was opened anew, saw who came here.
    const kept = before ? null : seenBy(campaignId, next.seq);
    // The same picture sent once more (a far screen hears it again and again, a call to roll) is no step.
    const step = JSON.stringify(before?.view) !== JSON.stringify(view);
    const known =
      next.fresh && before?.seq !== next.seq
        ? NOTHING
        : next.undone && before
          ? without(earlier, step ? before.view : null)
          : memory;
    if (step) earlier = known;
    memory = kept ?? remember(campaign, look, known, view);
    if (!options.embedded) store.set(seenKey(campaignId), { seq: next.seq, memory });
    if (view.kind === 'scene' && view.place !== place) {
      named = true;
      const leaveName = (ms: number) => {
        later('named', ms, () => {
          named = false;
          paint();
        });
      };
      // On a table just laid the time runs from when it is seen: a slow screen would show no name.
      if (before) leaveName(NAMED_MS);
      else
        void whole.then(() => {
          leaveName(NAMED_MS - 1200);
        });
    } else if (view.kind !== 'scene') named = false;
    shot = view.kind === 'fight' ? newShot(before, view.fight) : [];
    if (shot.length)
      later('shot', shot.length > 1 ? BLOW_MS : TURN_MS, () => {
        shot = [];
        paint();
      });
    if (next.call) {
      called = true;
      later('call', CALL_MS, () => {
        called = false;
        paint();
      });
    }
    // A sheet laid on the wood is heard, on the table itself and not in its small picture.
    if (!options.embedded && before && (view.kind === 'told' || view.kind === 'handout'))
      pageSound();
    // Another view takes the place of a throw still lying there; a turn of the same fight does not.
    if (before && before.view.kind !== view.kind) stopThrow();
    paint();
    if (view.kind === 'fight')
      strike(deedsOf(before?.view.kind === 'fight' ? before.view.fight : null, view.fight));
  };

  /** Several blows of one stroke land one after another, once the eye is on them. */
  let struck = 0;
  const strike = (deeds: readonly Stroke[]) => {
    deeds.forEach((deed, i) => {
      struck = (struck + 1) % 32;
      later(`deed-${String(struck)}`, (deed.kind === 'turn' ? 120 : 420) + i * 110, () => {
        world.strike(deed);
      });
    });
  };

  const stopThrow = () => {
    window.clearTimeout(timers.get('thrown'));
    thrown = null;
    who = null;
    dieHost.removeAttribute('data-live');
    dice.clear();
  };

  const heroOf = (roll: PublicRoll): string | null => {
    const found = campaign?.heroes.find(
      (x) => x.key === roll.hero || (roll.who ?? '').split(' · ')[0] === x.name,
    );
    return found?.key ?? null;
  };

  const throwRoll = (roll: PublicRoll) => {
    if (!campaign || !state) return;
    const { view } = state;
    const atFight = view.kind === 'fight';
    stopThrow();
    who = atFight || view.kind === 'map' || view.kind === 'handout' ? null : heroOf(roll);
    named = false;
    called = false;
    paint();
    const fallenDice = roll.told ? [] : glassDice(roll.result, !roll.who && atFight);
    const spots = landing(fallenDice.length, atFight);
    const saidBy = roll.who ? (roll.who.split(' · ')[0] ?? roll.who) : 'Мастер';
    // Let the eye come down to the figure first.
    later('throw', who && !calm.matches ? 380 : 0, () => {
      dieHost.setAttribute('data-live', '');
      if (soundOn())
        playImpacts(
          fallenDice.flatMap((_, i) =>
            [0.32, 0.66, 0.98].map((time, n) => ({
              time: time + i * 0.05,
              speed: 11 - n * 3.5,
              pan: 0.5,
              withDie: i > 0 && n === 2,
              size: 0.7,
            })),
          ),
          0.8,
        );
      void dice
        .throw(fallenDice, spots, {
          from: roll.who ? [1.12, 1.25] : [0.4, -0.2],
          ...(roll.told ? { ms: 1 } : {}),
        })
        .then((still) => {
          if (!still || !mounted) return;
          thrown = { result: roll.result, who: saidBy, title: roll.title ?? roll.result.label };
          paint();
          later('thrown', SHOWN_MS, () => {
            stopThrow();
            paint();
          });
        });
    });
  };

  let warm = 0;
  cleanups.push(() => {
    window.clearTimeout(warm);
  });
  void openBook(campaignId).then((opened) => {
    if (!mounted) return;
    book = opened;
    const map = opened.worldMap;
    if (map) {
      const image = new Image();
      image.onload = () => {
        mapShape = image.naturalWidth / image.naturalHeight;
      };
      image.src = map.src;
    }
    if (!options.embedded)
      warm = window.setTimeout(() => {
        cleanups.push(warmFights(opened));
      }, WARM_MS);
    const last = current(campaignId);
    apply(
      last?.campaign === campaignId
        ? last
        : { campaign: campaignId, view: { kind: 'cover' }, call: null, seq: 0 },
    );
  });
  cleanups.push(onState(campaignId, apply), onRoll(campaignId, throwRoll));
  if (isStoryId(campaignId))
    cleanups.push(onOwnBook(campaignId, reread), onTold(campaignId, reread));
  // A name, a face or a seat changed in the master's window: the table calls everyone anew.
  const onKept = (event: StorageEvent) => {
    const [, part, id] = (event.key ?? '').split(':');
    if (id !== campaignId || !['heroname', 'heroclass', 'ownheroes', 'who'].includes(part ?? ''))
      return;
    gather();
    paint();
  };
  window.addEventListener('storage', onKept);
  cleanups.push(() => {
    window.removeEventListener('storage', onKept);
  });
  if (!options.embedded) {
    cleanups.push(startTvBeacon(campaignId), keepAwake());
    const full = () => {
      store.set('grimoire:tv-full', true);
      wake();
      void (
        document.fullscreenElement
          ? document.exitFullscreen()
          : (tv.requestFullscreen as (() => Promise<void>) | undefined)?.call(tv)
      )?.catch(() => undefined);
    };
    function wake(): void {
      tv.classList.remove('is-idle');
      // Until the table was once laid over the whole glass, the way to do it stays in view.
      const known = store.get<boolean>('grimoire:tv-full', false);
      later('idle', known ? 2500 : 60_000, () => {
        tv.classList.add('is-idle');
      });
    }
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'f' || event.key === 'а') full();
    };
    tv.querySelector('.tv-full')?.addEventListener('click', full);
    tv.addEventListener('dblclick', full);
    tv.addEventListener('pointermove', wake);
    window.addEventListener('keydown', onKey);
    cleanups.push(() => {
      window.removeEventListener('keydown', onKey);
    });
    wake();
  }
  return {
    whole,
    refresh: () => {
      gather(true);
      paint();
    },
    destroy: () => {
      mounted = false;
      window.cancelAnimationFrame(following);
      for (const timer of timers.values()) window.clearTimeout(timer);
      for (const cleanup of cleanups) cleanup();
      dice.destroy();
      world.destroy();
      host.innerHTML = '';
    },
  };
}
