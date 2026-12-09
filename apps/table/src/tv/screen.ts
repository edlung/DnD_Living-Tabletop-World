import { keepAwake } from '../awake.ts';
import { dress, type Campaign } from '../data.ts';
import { openBook } from '../packs/library.ts';
import { DiceStage } from '../dice-stage.ts';
import { h, icon, must, raw } from '../html.ts';
import { current, onRoll, onState, startTvBeacon, type TvState, type TvView } from '../link.ts';
import type { RollResult } from '../roll.ts';
import { fitPaper, renderView } from './views.ts';

/**
 * The TV (docs/OFFLINE_TABLE_PLAN.md §3): full screen, no controls of its own beyond going full
 * screen. It shows what the DM sends from the book, cross-fading between pictures; a roll for
 * everyone dims the picture and the DM's ivory dice fall across it.
 */
export interface TvOptions {
  /** Inside the DM's tab ("TV here", the corner preview), with a way back to the book. */
  readonly embedded: boolean;
  /** Throws every roll for the table itself (false: the owner hands it rolls with `roll`). */
  readonly listenRolls?: boolean;
  readonly onClose?: () => void;
}

export interface TvHandle {
  readonly roll: (result: RollResult, by?: { who: string; title: string }) => void;
  readonly destroy: () => void;
}

const KEEP_CALL_MS = 15000;

/** The TV's own buttons and hint, for a browser window or the TV in the DM's tab. */
function chrome(embedded: boolean): string {
  return h`<div class="tv-chrome">
      ${embedded ? h`<button type="button" class="tv-button" data-tv="close">${icon('book')}<span>К книге</span></button>` : ''}
      <button type="button" class="tv-button" data-tv="full">${icon('full')}<span>На весь экран</span></button>
    </div>
    <p class="tv-hint">${embedded ? 'Так телевизор видит стол. Esc — обратно к книге.' : 'Это окно — телевизор. Перетащите его на экран телевизора и нажмите «На весь экран».'}</p>`
    .text;
}

/** LTW DM shows this screen on the external screen itself: nobody touches it, nothing to explain. */
const inShell = (window as { ltwNative?: { app: string } }).ltwNative?.app === 'tv';

export function mountTv(host: HTMLElement, campaignId: string, options: TvOptions): TvHandle {
  host.innerHTML = h`<div class="tv ${options.embedded ? 'is-embedded' : ''}" tabindex="-1">
    <div class="tv-stage"></div>
    <div class="tv-call" hidden></div>
    ${inShell ? '' : raw(chrome(options.embedded))}
  </div>`.text;
  const tv = must<HTMLElement>(host, '.tv');
  const stage = must<HTMLElement>(tv, '.tv-stage');
  const callBox = must<HTMLElement>(tv, '.tv-call');
  let campaign: Campaign | null = null;
  const dice = new DiceStage(tv, {
    campaign: () => campaign?.id ?? campaignId,
    who: 'Мастер бросает',
    hold: 4500,
  });
  let shown = '';
  let callTimer = 0;
  const cleanups: (() => void)[] = [];

  const paint = (view: TvView) => {
    if (!campaign) return;
    const key = JSON.stringify(view);
    if (key === shown) return;
    const previous = stage.lastElementChild as HTMLElement | null;
    const sameFight =
      view.kind === 'fight' &&
      previous?.dataset['fight'] === view.fight.encounter &&
      !previous.classList.contains('is-leaving');
    shown = key;
    const holder = document.createElement('div');
    holder.innerHTML = renderView(campaign, view).text;
    const layer = holder.firstElementChild as HTMLElement | null;
    if (!layer) return;
    if (view.kind === 'fight') layer.dataset['fight'] = view.fight.encounter;
    if (sameFight) {
      // A move or a turn in the same fight: redrawn in place, no fade.
      previous.replaceWith(layer);
      return;
    }
    layer.classList.add('is-entering');
    stage.append(layer);
    fitPaper(layer);
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        layer.classList.remove('is-entering');
      });
    });
    for (const old of Array.from(stage.children)) {
      if (old === layer) continue;
      old.classList.add('is-leaving');
      window.setTimeout(() => {
        old.remove();
      }, 1400);
    }
  };

  const call = (state: TvState) => {
    window.clearTimeout(callTimer);
    if (!state.call) {
      callBox.hidden = true;
      return;
    }
    callBox.innerHTML =
      h`<span class="tv-eyebrow">Мастер просит бросок</span><strong>${state.call.title}</strong><span>${state.call.detail}</span>`.text;
    callBox.hidden = false;
    callTimer = window.setTimeout(() => {
      callBox.hidden = true;
    }, KEEP_CALL_MS);
  };

  const apply = async (state: TvState) => {
    if (!campaign || campaign.id !== state.campaign) {
      campaign = await openBook(state.campaign);
      dress(tv, campaign);
      shown = '';
    }
    paint(state.view);
    call(state);
  };

  void (async () => {
    campaign = await openBook(campaignId);
    dress(tv, campaign);
    const last = current();
    if (last && last.campaign === campaignId) await apply(last);
    else paint({ kind: 'cover' });
    dice.warm();
  })();

  cleanups.push(
    onState((state) => {
      void apply(state);
    }),
  );
  const throwRoll = (result: RollResult, by?: { who: string; title: string }) => {
    void dice.show(result, by);
  };
  if (options.listenRolls ?? true) {
    cleanups.push(
      onRoll((roll) => {
        throwRoll(
          roll.result,
          roll.who ? { who: roll.who, title: roll.title ?? roll.result.label } : undefined,
        );
      }),
    );
  }
  if (!options.embedded) cleanups.push(startTvBeacon());

  // The pointer hides when still; the TV stays awake while shown.
  let idle = 0;
  const wake = () => {
    tv.classList.remove('is-idle');
    window.clearTimeout(idle);
    idle = window.setTimeout(() => {
      tv.classList.add('is-idle');
    }, 2500);
  };
  const full = () => {
    void (
      document.fullscreenElement
        ? document.exitFullscreen()
        : (tv.requestFullscreen as (() => Promise<void>) | undefined)?.call(tv)
    )?.catch(() => undefined);
  };
  const onClick = (event: MouseEvent) => {
    const button = (event.target as Element).closest<HTMLElement>('[data-tv]');
    if (button?.dataset['tv'] === 'full') full();
    if (button?.dataset['tv'] === 'close') options.onClose?.();
  };
  const onKey = (event: KeyboardEvent) => {
    // The corner preview never takes the keyboard; the TV in the DM's tab only while it is shown.
    const mine = !options.embedded || (options.onClose !== undefined && host.offsetParent !== null);
    if (mine && (event.key === 'f' || event.key === 'а')) full();
    if (event.key === 'Escape' && options.embedded && !document.fullscreenElement)
      options.onClose?.();
  };
  tv.addEventListener('pointermove', wake);
  tv.addEventListener('click', onClick);
  tv.addEventListener('dblclick', full);
  window.addEventListener('keydown', onKey);
  wake();
  // The TV stays awake, and wakes the lock again after the page was hidden (offline Stage 1360).
  const letSleep = keepAwake();
  if (!options.embedded || options.onClose) tv.focus({ preventScroll: true });

  return {
    roll: throwRoll,
    destroy: () => {
      for (const cleanup of cleanups) cleanup();
      window.removeEventListener('keydown', onKey);
      window.clearTimeout(idle);
      window.clearTimeout(callTimer);
      letSleep();
      dice.hide();
      host.innerHTML = '';
    },
  };
}
